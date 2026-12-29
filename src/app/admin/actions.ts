"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath, updateTag } from "next/cache";
import { and, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { authConfigured, checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { bookSteadfast, CourierError, steadfastReady, steadfastStatus } from "@/lib/courier";
import { demoProducts } from "@/lib/demo";
import { OrderError, orderFromRequest, setStatus } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { bn, DISTRICTS, isStatus, normalizePhone, type Settings } from "@/lib/shop";

const { orders, orderItems, orderEvents, products, settings, customRequests } = schema;
export type Result = { ok?: string; error?: string };

const Id = z.number().int().positive();

export async function login(_: Result, form: FormData): Promise<Result> {
  if (!authConfigured())
    return { error: "ADMIN_PASSWORD (কমপক্ষে ১০ অক্ষর) আর SESSION_SECRET (কমপক্ষে ৩২ অক্ষর) সেট করা নেই।" };
  if (!(await allow(`login:${await clientIp()}`, 10, 15)))
    return { error: "অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।" };
  if (!checkPassword(String(form.get("password") ?? ""))) return { error: "পাসওয়ার্ড ঠিক নেই" };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

function explain(e: unknown): Result {
  if (e instanceof OrderError || e instanceof CourierError) return { error: e.message };
  console.error(e);
  return { error: "কাজটি হয়নি। আবার চেষ্টা করুন।" };
}

/* Orders */

export async function changeStatus(id: number, to: string): Promise<Result> {
  await requireAdmin();
  if (!isStatus(to)) return { error: "অচেনা অবস্থা" };
  try {
    await setStatus(Id.parse(id), to);
  } catch (e) {
    return explain(e);
  }
  updateTag("products");
  refresh();
  return { ok: "অবস্থা বদলানো হয়েছে" };
}

const money = z.coerce.number({ error: "সংখ্যা লিখুন" }).int().min(0).max(1_000_000);
const OrderEdit = z.object({
  customerName: z.string().trim().min(2, "নাম লিখুন").max(80),
  phone: z.string(),
  district: z.string().refine((d) => DISTRICTS.includes(d), "জেলা বেছে নিন"),
  address: z.string().trim().min(3, "ঠিকানা লিখুন").max(200),
  deliveryCharge: money,
  discount: money,
  advance: money,
  adminNote: z.string().trim().max(500),
});

export async function editOrder(id: number, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const r = OrderEdit.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const phone = normalizePhone(r.data.phone);
  if (!phone) return { error: "মোবাইল নম্বর ঠিক নেই" };
  const db = await getDb();
  try {
    await db.transaction(async (tx) => {
      const [o] = await tx.select().from(orders).where(eq(orders.id, Id.parse(id))).for("update");
      if (!o) throw new OrderError("অর্ডারটি পাওয়া যায়নি।");
      const booked = o.consignmentId || o.courierLockAt;
      const { adminNote, ...rest } = { ...r.data, phone };
      const total = o.subtotal + rest.deliveryCharge - rest.discount;
      if (rest.discount > o.subtotal) throw new OrderError("ছাড় ট্যাঙ্কের দামের চেয়ে বেশি হতে পারে না।");
      if (rest.advance > total) throw new OrderError("আগাম টাকা মোট দামের চেয়ে বেশি হতে পারে না।");
      const changed = (Object.keys(rest) as (keyof typeof rest)[]).some((k) => rest[k] !== o[k]);
      if (booked && changed)
        throw new OrderError("কুরিয়ারে বুকিং হয়ে গেছে। এখন শুধু নিজের নোট বদলানো যাবে।");
      await tx.update(orders).set({ ...rest, adminNote, total, updatedAt: new Date() }).where(eq(orders.id, o.id));
      if (changed) await tx.insert(orderEvents).values({ orderId: o.id, text: "অর্ডারের তথ্য বদলানো হয়েছে" });
    });
  } catch (e) {
    return explain(e);
  }
  refresh();
  return { ok: "সেভ হয়েছে" };
}

/* Custom requests */

const RequestOrderInput = OrderEdit.omit({ discount: true, adminNote: true }).extend({
  name: z.string().trim().min(3, "ট্যাঙ্কের নাম লিখুন").max(120),
  color: z.string().trim().max(40),
  price: z.coerce.number({ error: "দাম লিখুন" }).int().min(1, "দাম লিখুন").max(1_000_000),
  qty: z.coerce.number({ error: "কয়টি লিখুন" }).int().min(1, "কয়টি লিখুন").max(100),
});

export async function makeOrder(id: number, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const r = RequestOrderInput.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const phone = normalizePhone(r.data.phone);
  if (!phone) return { error: "মোবাইল নম্বর ঠিক নেই" };
  let orderId: number;
  try {
    orderId = await orderFromRequest(Id.parse(id), { ...r.data, phone });
  } catch (e) {
    return explain(e);
  }
  // The count in the menu lives in the layout, which a redirect alone does not redraw
  revalidatePath("/admin", "layout");
  redirect(`/admin/orders/${orderId}`);
}

/** Closes a request that goes nowhere, or opens it again */
export async function closeRequest(id: number, close: boolean): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  await db
    .update(customRequests)
    .set({ status: close ? "closed" : "new" })
    .where(and(eq(customRequests.id, Id.parse(id)), eq(customRequests.status, close ? "new" : "closed")));
  refresh();
  return {};
}

/* Courier */

async function sendOne(id: number) {
  const db = await getDb();
  // Claim the order first, so two taps or two devices cannot book it twice
  const [o] = await db
    .update(orders)
    .set({ courierLockAt: new Date() })
    .where(
      and(
        eq(orders.id, id),
        eq(orders.status, "confirmed"),
        isNull(orders.consignmentId),
        or(isNull(orders.courierLockAt), lt(orders.courierLockAt, sql`now() - interval '2 minutes'`)),
      ),
    )
    .returning();
  if (!o) throw new OrderError("অর্ডারটি কনফার্ম অবস্থায় নেই, অথবা এর বুকিং চলছে।");
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  let booking;
  try {
    booking = await bookSteadfast({
      invoice: o.code!,
      name: o.customerName,
      phone: o.phone,
      address: `${o.address}, ${o.district}`,
      cod: o.total - o.advance,
      note: o.note,
      items: items.map((i) => `${i.name} (${i.color}) x${i.qty}`).join(", "),
    });
  } catch (e) {
    const unsure = e instanceof CourierError && e.unsure;
    await db.update(orders).set({ courierLockAt: null }).where(eq(orders.id, id));
    await db.insert(orderEvents).values({ orderId: id, text: `কুরিয়ার বুকিং হয়নি: ${(e as Error).message}` });
    if (unsure)
      throw new CourierError(
        `${o.code}: ${(e as Error).message} বুকিং হয়েও থাকতে পারে। Steadfast প্যানেলে ${o.code} খুঁজে দেখুন, থাকলে ট্র্যাকিং কোডটি নিজে বসান।`,
        true,
      );
    throw e;
  }
  await db
    .update(orders)
    .set({
      courier: "Steadfast",
      consignmentId: booking.consignmentId,
      trackingCode: booking.trackingCode,
      courierStatus: booking.status,
      courierLockAt: null,
    })
    .where(eq(orders.id, id));
  await setStatus(id, "shipped", { by: `Steadfast ${booking.consignmentId}` });
}

export async function sendToCourier(ids: number[]): Promise<Result> {
  await requireAdmin();
  if (!steadfastReady()) return { error: "Steadfast এর API key বসানো নেই।" };
  const list = z.array(Id).min(1).max(30).parse(ids);
  const failed: string[] = [];
  for (const id of list) {
    try {
      await sendOne(id);
    } catch (e) {
      failed.push(explain(e).error!);
    }
  }
  refresh();
  const sent = list.length - failed.length;
  return {
    ok: sent ? `${bn(sent)}টি অর্ডার Steadfast এ বুকিং হয়েছে` : undefined,
    error: failed.length ? failed.join("\n") : undefined,
  };
}

export async function sendManually(id: number, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const courier = String(form.get("courier") ?? "").trim().slice(0, 40);
  const code = String(form.get("trackingCode") ?? "").trim().slice(0, 80);
  if (!courier) return { error: "কুরিয়ারের নাম লিখুন" };
  const db = await getDb();
  try {
    const [o] = await db
      .update(orders)
      .set({ courier, trackingCode: code || null })
      .where(and(eq(orders.id, Id.parse(id)), eq(orders.status, "confirmed"), isNull(orders.consignmentId), isNull(orders.courierLockAt)))
      .returning({ id: orders.id });
    if (!o) return { error: "অর্ডারটি আগে কনফার্ম করুন।" };
    await setStatus(o.id, "shipped", { by: courier });
  } catch (e) {
    return explain(e);
  }
  refresh();
  return { ok: "কুরিয়ারের তথ্য সেভ হয়েছে" };
}

/** Asks Steadfast where the parcels are and closes the ones that arrived */
export async function syncCourier(): Promise<Result> {
  await requireAdmin();
  if (!steadfastReady()) return { error: "Steadfast এর API key বসানো নেই।" };
  const db = await getDb();
  const open = await db
    .select({ id: orders.id, cid: orders.consignmentId, was: orders.courierStatus })
    .from(orders)
    .where(and(eq(orders.status, "shipped"), eq(orders.courier, "Steadfast"), isNotNull(orders.consignmentId)))
    .orderBy(sql`${orders.updatedAt} asc`)
    .limit(50);
  let changed = 0;
  let failed = 0;
  const one = async (o: (typeof open)[number]) => {
    try {
      const now = await steadfastStatus(o.cid!);
      await db.update(orders).set({ courierStatus: now, updatedAt: new Date() }).where(eq(orders.id, o.id));
      if (now !== o.was) changed++;
      if (now === "delivered") await setStatus(o.id, "delivered", { by: "Steadfast" });
    } catch (e) {
      failed++;
      console.error("syncCourier", o.id, (e as Error).message);
    }
  };
  for (let i = 0; i < open.length; i += 5) await Promise.all(open.slice(i, i + 5).map(one));
  refresh();
  return {
    ok: `${bn(open.length - failed)}টি পার্সেল দেখা হয়েছে, ${bn(changed)}টির খবর বদলেছে`,
    error: failed ? `${bn(failed)}টি পার্সেলের খবর আনা যায়নি` : undefined,
  };
}

/* Products */

const Image = z.object({ lg: z.string().max(500), sm: z.string().max(500) });
const ProductInput = z.object({
  id: Id.nullable(),
  name: z.string().trim().min(3, "পণ্যের নাম লিখুন").max(120),
  brand: z.string().trim().min(2, "ব্র্যান্ড বেছে নিন").max(40),
  models: z.array(z.string().trim().min(1).max(60)).min(1, "অন্তত একটি বাইকের মডেল লিখুন").max(20),
  color: z.string().trim().max(40),
  price: z.number({ error: "দাম লিখুন" }).int().min(1, "দাম লিখুন").max(1_000_000),
  comparePrice: z.number().int().min(1).max(1_000_000).nullable(),
  stock: z.number({ error: "স্টক লিখুন" }).int().min(0).max(100_000),
  description: z.string().trim().max(3000),
  images: z.array(Image).max(8),
  isActive: z.boolean(),
});
export type ProductForm = z.input<typeof ProductInput>;

export async function saveProduct(raw: ProductForm): Promise<Result> {
  await requireAdmin();
  const r = ProductInput.safeParse(raw);
  if (!r.success) return { error: r.error.issues[0].message };
  const { id, ...v } = r.data;
  if (v.comparePrice && v.comparePrice <= v.price) return { error: "আগের দাম এখনকার দামের চেয়ে বেশি হতে হবে" };
  const db = await getDb();
  try {
    if (id) {
      await db.update(products).set({ ...v, isDemo: false, updatedAt: new Date() }).where(eq(products.id, id));
    } else {
      const base = `${v.brand} ${v.models[0]} ${v.color}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const slug = `${base || "tank"}-${Date.now().toString(36)}`;
      await db.insert(products).values({ ...v, slug });
    }
  } catch (e) {
    return explain(e);
  }
  updateTag("products");
  redirect("/admin/products");
}

export async function deleteProduct(id: number): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  await db.delete(products).where(eq(products.id, Id.parse(id)));
  updateTag("products");
  redirect("/admin/products");
}

export async function addDemo(): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  await db.insert(products).values(demoProducts).onConflictDoNothing();
  updateTag("products");
  return { ok: "নমুনা পণ্য যোগ হয়েছে" };
}

export async function removeDemo(): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  await db.delete(products).where(eq(products.isDemo, true));
  updateTag("products");
  return { ok: "নমুনা পণ্য মুছে গেছে" };
}

/* Settings */

const optionalPhone = z.string().transform((s, ctx) => {
  if (!s.trim()) return "";
  const p = normalizePhone(s);
  if (!p) ctx.addIssue({ code: "custom", message: "মোবাইল নম্বর ঠিক নেই, যেমন 01712345678" });
  return p ?? "";
});
const SettingsInput = z.object({
  phone: optionalPhone,
  whatsapp: optionalPhone,
  facebook: z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Facebook লিংক https:// দিয়ে শুরু হবে" })]),
  address: z.string().trim().max(200),
  notice: z.string().trim().max(160),
  homeDistrict: z.string().refine((d) => DISTRICTS.includes(d), "জেলা বেছে নিন"),
  insideCharge: money,
  outsideCharge: money,
  returnPolicy: z.string().trim().min(5, "ফেরতের নিয়ম লিখুন").max(2000),
}) satisfies z.ZodType<Settings, unknown>;

export async function saveSettings(_: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const r = SettingsInput.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const db = await getDb();
  await db
    .insert(settings)
    .values({ key: "shop", value: r.data })
    .onConflictDoUpdate({ target: settings.key, set: { value: r.data } });
  updateTag("settings");
  return { ok: "সেভ হয়েছে, সাইটে এখনই দেখা যাবে" };
}

/** Bulk confirm from the order list */
export async function confirmMany(ids: number[]): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  const rows = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(inArray(orders.id, z.array(Id).max(50).parse(ids)), eq(orders.status, "pending")));
  for (const o of rows) await setStatus(o.id, "confirmed");
  refresh();
  return { ok: `${bn(rows.length)}টি অর্ডার কনফার্ম হয়েছে` };
}
