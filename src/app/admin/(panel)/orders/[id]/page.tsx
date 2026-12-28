import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, ne } from "drizzle-orm";
import { ArrowLeft, Phone, Printer } from "lucide-react";
import { getDb, schema } from "@/db";
import { Card, StatusTag } from "@/components/admin/bits";
import { EditOrderForm, ManualCourierForm } from "@/components/admin/forms";
import { SendButton, StatusButtons } from "@/components/admin/order-buttons";
import { WhatsAppIcon } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { COURIER_STATUS, steadfastReady } from "@/lib/courier";
import { bn, NEXT_STATUS, dateTime, taka, waLink, type Status } from "@/lib/shop";

export const metadata: Metadata = { title: "অর্ডার" };

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const db = await getDb();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id));
  if (!o) notFound();
  const [items, events, past] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)),
    db.select().from(schema.orderEvents).where(eq(schema.orderEvents.orderId, id)).orderBy(desc(schema.orderEvents.id)),
    db.select({ status: schema.orders.status }).from(schema.orders).where(and(eq(schema.orders.phone, o.phone), ne(schema.orders.id, id))),
  ]);
  const status = o.status as Status;
  const btn = "inline-flex h-12 items-center gap-2 rounded-lg border border-[#b9bdc4] bg-white px-4 font-medium hover:border-ink";
  const good = past.filter((p) => p.status === "delivered").length;
  const bad = past.filter((p) => p.status === "returned" || p.status === "cancelled").length;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin" className="inline-flex h-11 items-center gap-2 text-soft hover:text-text"><ArrowLeft size={18} strokeWidth={1.75} aria-hidden />সব অর্ডার</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="num text-2xl font-semibold">{o.code}</h1>
        <StatusTag status={status} />
        <span className="num text-soft">{dateTime(o.createdAt)}</span>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid gap-4">
          <Card>
            <p className="text-lg font-semibold">{o.customerName}</p>
            <p className="num">{o.phone}</p>
            <p className="text-soft">{o.address}, {o.district}</p>
            {o.note && <p className="mt-2 text-warn">কাস্টমারের নোট: {o.note}</p>}
            {past.length > 0 && <p className="num mt-2 text-sm text-soft">এই নম্বরে আগে {bn(past.length)}টি অর্ডার: {bn(good)}টি ডেলিভারি, {bn(bad)}টি বাতিল বা ফেরত</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`tel:${o.phone}`} className={btn}><Phone size={18} strokeWidth={1.75} aria-hidden />ফোন</a>
              <a href={waLink(o.phone, `আসসালামু আলাইকুম, National Palace থেকে বলছি। আপনার অর্ডার ${o.code} নিয়ে কথা বলতে চাই।`)} target="_blank" className={btn}><WhatsAppIcon size={18} />WhatsApp</a>
              <Link href={`/admin/orders/${id}/print`} className={btn}><Printer size={18} strokeWidth={1.75} aria-hidden />ইনভয়েস</Link>
            </div>
          </Card>
          <Card title="কী কী নিয়েছে">
            <ul>
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 border-t border-line py-3 first:border-0 first:pt-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.image && <img src={i.image} alt="" width={80} height={60} className="h-15 w-20 rounded-lg bg-mist object-cover" />}
                  <span className="min-w-0 flex-1"><span className="block leading-snug font-medium">{i.name}</span><span className="num text-sm text-soft">{i.color}, {taka(i.price)} × {bn(i.qty)}</span></span>
                  <span className="num font-medium">{taka(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="num space-y-1 border-t border-line pt-3 text-soft">
              <Line k="ডেলিভারি চার্জ" v={taka(o.deliveryCharge)} />
              {o.discount > 0 && <Line k="ছাড়" v={`-${taka(o.discount)}`} />}
              {o.advance > 0 && <Line k="আগাম পেয়েছি" v={`-${taka(o.advance)}`} />}
              <div className="flex justify-between pt-1 text-lg font-semibold text-text"><dt>কুরিয়ার আদায় করবে</dt><dd>{taka(o.total - o.advance)}</dd></div>
            </dl>
          </Card>
          <Card title="তথ্য বদলান"><EditOrderForm o={o} locked={!!o.consignmentId} /></Card>
          <Card title="কখন কী হয়েছে">
            <ol className="space-y-3">
              {events.map((e) => <li key={e.id}><span className="block">{e.text}</span><span className="num text-sm text-soft">{dateTime(e.createdAt)}</span></li>)}
            </ol>
          </Card>
        </div>
        <div className="grid gap-4 max-lg:order-first">
          <Card title="পরের ধাপ">
            {status === "confirmed" && (
              <div className="mb-4 border-b border-line pb-4">
                {steadfastReady() ? <SendButton id={id} code={o.code ?? ""} cod={o.total - o.advance} /> : <p className="text-soft">Steadfast এর API key বসালে এখান থেকে এক চাপে বুকিং হবে।</p>}
                <details className="mt-3" open={!steadfastReady()}>
                  <summary className="py-2 font-medium">অন্য কুরিয়ারে দিয়েছি</summary>
                  <ManualCourierForm id={id} />
                </details>
              </div>
            )}
            <StatusButtons id={id} next={NEXT_STATUS[status].filter((s) => s !== "shipped" && !(s === "pending" && o.consignmentId))} />
          </Card>
          {o.courier && (
            <Card title="কুরিয়ার">
              <p className="font-medium">{o.courier}{o.courierStatus && <span className="font-normal text-soft">, {COURIER_STATUS[o.courierStatus] ?? o.courierStatus}</span>}</p>
              {o.trackingCode && <p className="num text-soft">ট্র্যাকিং <span className="text-text select-all">{o.trackingCode}</span></p>}
              {o.consignmentId && <p className="num text-soft">বুকিং নম্বর <span className="text-text select-all">{o.consignmentId}</span></p>}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

const Line = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between"><dt>{k}</dt><dd>{v}</dd></div>;
