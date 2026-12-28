"use server";

import { updateTag } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getShopProducts, readSettings } from "@/lib/data";
import { createOrder, OrderError } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { DISTRICTS, normalizePhone, toLatinDigits } from "@/lib/shop";

const OrderInput = z.object({
  requestId: z.uuid(),
  name: z.string().trim().min(2, "আপনার নাম লিখুন").max(80, "নাম ৮০ অক্ষরের মধ্যে লিখুন"),
  phone: z.string().transform((s, ctx) => {
    const p = normalizePhone(s);
    if (!p) ctx.addIssue({ code: "custom", message: "১১ সংখ্যার সঠিক মোবাইল নম্বর দিন, যেমন 01712345678" });
    return p ?? "";
  }),
  district: z.string().refine((d) => DISTRICTS.includes(d), "জেলা বেছে নিন"),
  address: z
    .string()
    .trim()
    .min(8, "থানা, এলাকা আর বাসা বা দোকানের ঠিকানা লিখুন")
    .max(200, "ঠিকানা ২০০ অক্ষরের মধ্যে লিখুন"),
  note: z.string().trim().max(300, "নোট ৩০০ অক্ষরের মধ্যে লিখুন"),
  items: z
    .array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(10) }))
    .min(1, "কার্ট খালি")
    .max(20)
    .refine((a) => new Set(a.map((i) => i.id)).size === a.length),
});

export type PlaceOrderResult =
  | { ok: true; token: string }
  | { ok: false; error?: string; fields?: Record<string, string> };

export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const r = OrderInput.safeParse(raw);
  if (!r.success) {
    const fields: Record<string, string> = {};
    for (const i of r.error.issues) fields[String(i.path[0])] ??= i.message;
    return { ok: false, fields };
  }
  const d = r.data;
  // Many phones share one IP on mobile networks, so the IP limit is loose and the phone limit is tight.
  if (!(await allow(`order-ip:${await clientIp()}`, 40, 60)) || !(await allow(`order-phone:${d.phone}`, 6, 60 * 24)))
    return { ok: false, error: "অল্প সময়ে অনেকগুলো অর্ডার হয়েছে। একটু পরে চেষ্টা করুন বা আমাদের ফোন করুন।" };
  try {
    const token = await createOrder(
      { ...d, customerName: d.name },
      await readSettings(),
    );
    updateTag("products");
    return { ok: true, token };
  } catch (e) {
    if (e instanceof OrderError) {
      updateTag("products");
      return { ok: false, error: e.message };
    }
    console.error("placeOrder", e);
    return { ok: false, error: "অর্ডারটি নেওয়া যায়নি। ইন্টারনেট দেখে আবার চাপ দিন।" };
  }
}

/** Fresh price and stock for what is in the cart */
export async function getCartProducts(ids: number[]) {
  const want = new Set(z.array(z.number().int()).max(50).parse(ids));
  return (await getShopProducts())
    .filter((p) => want.has(p.id))
    .map(({ id, slug, name, color, price, stock, images }) => ({
      id, slug, name, color, price, stock, image: images[0]?.sm ?? null,
    }));
}

export async function findOrder(_: unknown, form: FormData): Promise<{ error?: string; token?: string }> {
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const digits = toLatinDigits(String(form.get("code") ?? "")).replace(/\D/g, "").slice(0, 10);
  if (!digits) return { error: "অর্ডার নম্বর লিখুন, যেমন NP1024" };
  if (!phone) return { error: "যে নম্বর দিয়ে অর্ডার করেছেন সেটি দিন" };
  if (!(await allow(`track:${await clientIp()}`, 40, 15)))
    return { error: "অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার দেখুন।" };
  const db = await getDb();
  const o = await db.query.orders.findFirst({
    where: and(eq(schema.orders.code, `NP${digits}`), eq(schema.orders.phone, phone)),
    columns: { token: true },
  });
  return o ? { token: o.token } : { error: "এই নম্বরে কোনো অর্ডার মেলেনি। অর্ডার নম্বর আর মোবাইল নম্বর মিলিয়ে দেখুন।" };
}
