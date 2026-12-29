import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { Gauge } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { rememberedOrder } from "@/lib/order-cookie";
import { bn, STATUSES, dateTime, taka, type Status } from "@/lib/shop";

export const metadata: Metadata = { title: "আপনার অর্ডার", robots: { index: false } };

const VIEW: Record<Status, { level: number; title: string; text: string }> = {
  pending: { level: 0.15, title: "অর্ডার পেয়েছি", text: "মডেল আর ঠিকানা মিলিয়ে নিতে আমরা ফোন করব। ফোনটা কাছে রাখুন।" },
  confirmed: { level: 0.45, title: "অর্ডার কনফার্ম হয়েছে", text: "ট্যাঙ্ক প্যাক করে কুরিয়ারে দেওয়ার প্রস্তুতি চলছে।" },
  shipped: { level: 0.75, title: "ট্যাঙ্ক রওনা হয়েছে", text: "ডেলিভারি ম্যান ফোন করবে। টাকাটা হাতের কাছে রাখুন।" },
  delivered: { level: 1, title: "ডেলিভারি হয়ে গেছে", text: "National Palace থেকে কেনার জন্য ধন্যবাদ।" },
  returned: { level: 0, title: "অর্ডারটি ফেরত এসেছে", text: "আবার নিতে চাইলে আমাদের ফোন করুন।" },
  cancelled: { level: 0, title: "অর্ডারটি বাতিল হয়েছে", text: "ভুল হয়ে থাকলে আমাদের ফোন করুন।" },
};

export default async function OrderPage({ searchParams }: PageProps<"/order">) {
  const token = await rememberedOrder();
  if (!token || !z.uuid().safeParse(token).success) redirect("/track");
  const db = await getDb();
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.token, token) });
  if (!o) redirect("/track");
  const [items, s, sp] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)),
    getSettings(),
    searchParams,
  ]);
  const v = VIEW[o.status as Status];
  const steady = o.courier === "Steadfast" && o.trackingCode;

  return (
    <div className="wrap max-w-[680px] pt-6 pb-14 md:pt-12">
      <div className="rounded-2xl bg-ink px-5 pt-8 pb-7 text-center text-white">
        <Gauge value={v.level} label={`অর্ডারের অবস্থা: ${STATUSES[o.status as Status]}`} className="mx-auto w-52" />
        <h1 className="display mt-4 text-3xl">{v.title}</h1>
        <p className="mx-auto mt-2 max-w-[40ch] text-white/80">{v.text}</p>
      </div>
      <p className="mt-6 text-center text-lg">অর্ডার নম্বর <b className="num font-semibold select-all">{o.code}</b></p>
      {sp.new && <p className="text-center text-soft">নম্বরটা লিখে রাখুন বা এই পেজের স্ক্রিনশট নিন। পরে ট্র্যাক করতে লাগবে।</p>}

      {o.trackingCode && (
        <div className="mt-6 rounded-xl bg-mist px-4 py-3">
          <p className="text-sm text-soft">{o.courier} ট্র্যাকিং কোড</p>
          <p className="num font-semibold select-all">{o.trackingCode}</p>
          {steady && <a className="inline-flex min-h-11 items-center font-medium text-red-deep underline underline-offset-4" href={`https://steadfast.com.bd/t/${encodeURIComponent(o.trackingCode)}`}>কুরিয়ারের সাইটে দেখুন</a>}
        </div>
      )}

      <ul className="mt-6 border-t border-line">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 border-b border-line py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i.image && <img src={i.image} alt="" width={80} height={60} className="h-15 w-20 rounded-lg bg-mist object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="leading-snug font-semibold">{i.name}</p>
              <p className="num text-sm text-soft">{i.color}, {bn(i.qty)}টি</p>
            </div>
            <span className="num">{taka(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="num mt-4 space-y-2">
        <Row k="ডেলিভারি চার্জ" v={taka(o.deliveryCharge)} />
        {o.discount > 0 && <Row k="ছাড়" v={`-${taka(o.discount)}`} />}
        {o.advance > 0 && <Row k="আগে দিয়েছেন" v={`-${taka(o.advance)}`} />}
        <div className="flex justify-between text-xl font-semibold"><dt>{["pending", "confirmed", "shipped"].includes(o.status) ? "হাতে পেয়ে দেবেন" : "মোট"}</dt><dd>{taka(o.total - o.advance)}</dd></div>
      </dl>
      <div className="mt-6 border-t border-line pt-4">
        <p className="font-semibold">{o.customerName}, <span className="num">{o.phone}</span></p>
        <p className="text-soft">{o.address}, {o.district}</p>
        <p className="num mt-2 text-sm text-soft">অর্ডারের সময় {dateTime(o.createdAt)}</p>
      </div>
      {s.phone && <a href={`tel:${s.phone}`} className="mt-6 flex h-13 items-center justify-center rounded-lg border border-ink text-lg font-semibold">কিছু বদলাতে ফোন করুন</a>}
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between text-soft"><dt>{k}</dt><dd>{v}</dd></div>
);
