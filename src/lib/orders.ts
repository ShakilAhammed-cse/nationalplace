import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { getDb, schema, type Db } from "@/db";
import { bn, NEXT_STATUS, STATUSES, chargeFor, releasesStock, type Settings, type Status } from "./shop";

export class OrderError extends Error {}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
const { orders, orderItems, orderEvents, products } = schema;

export type NewOrder = {
  requestId: string;
  customerName: string;
  phone: string;
  district: string;
  address: string;
  note: string;
  items: { id: number; qty: number }[];
};

/** Prices, stock and delivery charge always come from the database, never from the browser. */
export async function createOrder(input: NewOrder, settings: Settings) {
  const db = await getDb();
  const sameRequest = () =>
    db.query.orders.findFirst({
      where: eq(orders.requestId, input.requestId),
      columns: { token: true },
    });
  const existing = await sameRequest();
  if (existing) return existing.token;
  try {
    return await insertOrder(db, input, settings);
  } catch (e) {
    // Two taps at once: the first one won, so show that order
    const done = await sameRequest();
    if (done) return done.token;
    throw e;
  }
}

function insertOrder(db: Db, input: NewOrder, settings: Settings) {
  return db.transaction(async (tx) => {
    // A fixed order of locking keeps two carts with the same tanks from blocking each other
    const wanted = [...input.items].sort((a, b) => a.id - b.id);
    const lines = [];
    for (const { id, qty } of wanted) {
      const [p] = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - ${qty}` })
        .where(and(eq(products.id, id), eq(products.isActive, true), gte(products.stock, qty)))
        .returning();
      if (!p) {
        const [now] = await tx.select().from(products).where(eq(products.id, id));
        throw new OrderError(
          !now || !now.isActive || now.stock < 1
            ? `${now?.name ?? "একটি পণ্য"} এখন স্টকে নেই। কার্ট থেকে সরিয়ে আবার চেষ্টা করুন।`
            : `${now.name} আর মাত্র ${bn(now.stock)}টি আছে। পরিমাণ কমিয়ে আবার চেষ্টা করুন।`,
        );
      }
      lines.push({ p, qty });
    }
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const deliveryCharge = chargeFor(settings, input.district);
    const [o] = await tx
      .insert(orders)
      .values({
        requestId: input.requestId,
        customerName: input.customerName,
        phone: input.phone,
        district: input.district,
        address: input.address,
        note: input.note,
        subtotal,
        deliveryCharge,
        total: subtotal + deliveryCharge,
      })
      .returning({ id: orders.id, token: orders.token });
    await tx.update(orders).set({ code: `NP${1000 + o.id}` }).where(eq(orders.id, o.id));
    await tx.insert(orderItems).values(
      lines.map(({ p, qty }) => ({
        orderId: o.id,
        productId: p.id,
        name: p.name,
        color: p.color,
        image: p.images[0]?.sm,
        price: p.price,
        qty,
      })),
    );
    await tx.insert(orderEvents).values({ orderId: o.id, text: "ওয়েবসাইট থেকে অর্ডার এসেছে" });
    return o.token;
  });
}

async function moveStock(tx: Tx, orderId: number, sign: 1 | -1) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const i of items.sort((a, b) => (a.productId ?? 0) - (b.productId ?? 0))) {
    if (!i.productId) continue;
    const moved = await tx
      .update(products)
      .set({ stock: sql`${products.stock} + ${sign * i.qty}` })
      .where(
        and(eq(products.id, i.productId), sign < 0 ? gte(products.stock, i.qty) : undefined),
      )
      .returning({ id: products.id });
    if (!moved.length && sign < 0) throw new OrderError(`${i.name} স্টকে নেই, তাই অর্ডার ফেরানো গেল না।`);
  }
}

/** Moves an order along and keeps the stock count right. */
export async function setStatus(
  id: number,
  to: Status,
  opts: { by?: string; force?: boolean } = {},
) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, id)).for("update");
    if (!o) throw new OrderError("অর্ডারটি পাওয়া যায়নি।");
    const from = o.status as Status;
    if (from === to) return;
    if (!opts.force && !NEXT_STATUS[from].includes(to))
      throw new OrderError(`"${STATUSES[from]}" থেকে "${STATUSES[to]}" করা যায় না।`);
    if (to !== "shipped" && o.courierLockAt && Date.now() - o.courierLockAt.getTime() < 120_000)
      throw new OrderError("কুরিয়ার বুকিং চলছে। এক মিনিট পরে চেষ্টা করুন।");
    if (to === "pending" && o.consignmentId)
      throw new OrderError("কুরিয়ারে বুকিং হয়ে গেছে, তাই আবার নতুন করা যাবে না।");
    if (releasesStock(to) && !releasesStock(from)) await moveStock(tx, id, 1);
    if (!releasesStock(to) && releasesStock(from)) await moveStock(tx, id, -1);
    await tx
      .update(orders)
      .set({
        status: to,
        updatedAt: new Date(),
        ...(to === "shipped" && !o.shippedAt ? { shippedAt: new Date() } : {}),
      })
      .where(eq(orders.id, id));
    await tx.insert(orderEvents).values({
      orderId: id,
      text: `${STATUSES[from]} → ${STATUSES[to]}${opts.by ? ` (${opts.by})` : ""}`,
    });
  });
}
