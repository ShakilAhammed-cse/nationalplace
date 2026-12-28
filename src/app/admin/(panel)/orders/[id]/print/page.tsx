import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { PrintButton } from "@/components/admin/order-buttons";
import { requireAdmin } from "@/lib/auth";
import { readSettings } from "@/lib/data";
import { bn, SHOP, dateTime, taka } from "@/lib/shop";

export const metadata: Metadata = { title: "ইনভয়েস" };

export default async function PrintPage({ params }: PageProps<"/admin/orders/[id]/print">) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const db = await getDb();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id));
  if (!o) notFound();
  const [items, s] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)),
    readSettings(),
  ]);
  return (
    <div className="mx-auto max-w-2xl">
      <div className="no-print mb-4 flex items-center justify-between"><Link href={`/admin/orders/${id}`} className="inline-flex h-11 items-center text-soft">অর্ডারে ফিরুন</Link><PrintButton /></div>
      <article className="rounded-xl bg-white p-6 print:rounded-none print:p-0">
        <header className="flex items-start justify-between gap-6 border-b-2 border-ink pb-4">
          <div><p className="text-2xl font-semibold">{SHOP}</p><p className="num text-sm text-soft">{[s.address, s.phone].filter(Boolean).join(", ")}</p></div>
          <div className="num text-right"><p className="text-lg font-semibold">{o.code}</p><p className="text-sm text-soft">{dateTime(o.createdAt)}</p></div>
        </header>
        <div className="flex flex-wrap justify-between gap-4 py-4">
          <div><p className="text-sm text-soft">প্রাপক</p><p className="text-lg font-semibold">{o.customerName}</p><p className="num text-lg">{o.phone}</p><p>{o.address}, {o.district}</p></div>
          {o.courier && <div className="num"><p className="text-sm text-soft">{o.courier}</p><p className="font-semibold">{o.consignmentId || o.trackingCode}</p></div>}
        </div>
        <table className="num w-full text-left">
          <thead className="border-y border-line text-sm text-soft"><tr><th className="py-2 font-medium">পণ্য</th><th className="font-medium">পরিমাণ</th><th className="text-right font-medium">দাম</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id} className="border-b border-line"><td className="py-2 pr-3">{i.name}, {i.color}</td><td>{bn(i.qty)}</td><td className="text-right">{taka(i.price * i.qty)}</td></tr>)}</tbody>
          <tfoot>
            <tr><td colSpan={2} className="pt-2">ডেলিভারি চার্জ</td><td className="pt-2 text-right">{taka(o.deliveryCharge)}</td></tr>
            {o.discount > 0 && <tr><td colSpan={2}>ছাড়</td><td className="text-right">-{taka(o.discount)}</td></tr>}
            {o.advance > 0 && <tr><td colSpan={2}>আগাম</td><td className="text-right">-{taka(o.advance)}</td></tr>}
            <tr className="text-xl font-semibold"><td colSpan={2} className="pt-2">আদায় করতে হবে</td><td className="pt-2 text-right">{taka(o.total - o.advance)}</td></tr>
          </tfoot>
        </table>
      </article>
    </div>
  );
}
