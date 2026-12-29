import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { ArrowRight, Search } from "lucide-react";
import { getDb, schema } from "@/db";
import { OrderList } from "@/components/admin/order-list";
import { requireAdmin } from "@/lib/auth";
import { COURIER_STATUS, steadfastReady } from "@/lib/courier";
import { bn, STATUSES, dateTime, isStatus, taka, toLatinDigits } from "@/lib/shop";

export const metadata: Metadata = { title: "অর্ডার" };
const PER = 30;

export default async function OrdersPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = isStatus(sp.status) ? sp.status : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const o = schema.orders;
  const like = `%${toLatinDigits(q).replace(/[%_\\]/g, "\\$&")}%`;
  const where = and(
    status ? eq(o.status, status) : undefined,
    q ? or(ilike(o.code, like), ilike(o.phone, like), ilike(o.customerName, like), ilike(o.trackingCode, like)) : undefined,
  );
  const today = sql`(date_trunc('day', now() at time zone 'Asia/Dhaka') at time zone 'Asia/Dhaka')`;
  const live = sql`${o.status} not in ('cancelled', 'returned')`;

  const db = await getDb();
  const [counts, [day], rows, [{ n }], requests] = await Promise.all([
    db.select({ status: o.status, n: count() }).from(o).groupBy(o.status),
    db.select({ n: count(), sum: sql<number>`coalesce(sum(${o.total}), 0)::int` }).from(o).where(and(gte(o.createdAt, today), live)),
    db.select().from(o).where(where).orderBy(desc(o.id)).limit(PER).offset((page - 1) * PER),
    db.select({ n: count() }).from(o).where(where),
    db.$count(schema.customRequests, eq(schema.customRequests.status, "new")),
  ]);
  const items = rows.length
    ? await db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, rows.map((r) => r.id)))
    : [];
  const of = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const link = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ status, q: q || undefined, ...p })) if (v) u.set(k, String(v));
    return `/admin${u.size ? `?${u}` : ""}`;
  };
  const tabs: [string | undefined, string, number][] = [
    [undefined, "সব", counts.reduce((s, c) => s + c.n, 0)],
    ...Object.entries(STATUSES).map(([k, v]) => [k, v, of(k)] as [string, string, number]),
  ];

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h1 className="text-2xl font-semibold">অর্ডার</h1>
        <p className="num text-soft">আজ {bn(day.n)}টি অর্ডার, {taka(day.sum)}</p>
      </div>
      {requests > 0 && (
        <Link href="/admin/requests" className="mt-4 flex min-h-12 items-center justify-between gap-3 rounded-xl border border-red bg-white px-4 py-2 font-medium">
          {bn(requests)}টি নতুন কাস্টম অর্ডার এসেছে<ArrowRight size={18} strokeWidth={1.75} className="shrink-0 text-red" aria-hidden />
        </Link>
      )}
      <nav aria-label="অবস্থা দিয়ে বাছুন" className="no-bar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {tabs.map(([k, label, c]) => (
          <Link key={label} href={link({ status: k, page: undefined })} aria-current={status === k ? "page" : undefined} className={`flex h-11 shrink-0 items-center gap-2 rounded-lg border px-4 font-medium ${status === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>
            {label}<span className={`num ${k === "pending" && c && status !== k ? "font-semibold text-red" : "opacity-65"}`}>{bn(c)}</span>
          </Link>
        ))}
      </nav>
      <form className="relative mt-3" action="/admin">
        {status && <input type="hidden" name="status" value={status} />}
        <Search size={20} strokeWidth={1.75} className="absolute top-4 left-4 text-soft" aria-hidden />
        <input type="search" name="q" key={q} defaultValue={q} enterKeyHint="search" aria-label="অর্ডার খুঁজুন" placeholder="নাম, মোবাইল বা অর্ডার নম্বর" className="field pl-12" />
      </form>

      <OrderList
        key={`${status}|${q}|${page}`}
        steadfast={steadfastReady()}
        showSync={!status || status === "shipped"}
        orders={rows.map((r) => ({
          id: r.id,
          code: r.code ?? "",
          name: r.customerName,
          phone: r.phone,
          place: `${r.address}, ${r.district}`,
          status: r.status,
          due: r.total - r.advance,
          time: dateTime(r.createdAt),
          courier: r.courier ? `${r.courier}${r.courierStatus ? `: ${COURIER_STATUS[r.courierStatus] ?? r.courierStatus}` : ""}` : "",
          note: r.note,
          items: items.filter((i) => i.orderId === r.id).map((i) => ({ id: i.id, text: `${i.name} (${i.color})`, qty: i.qty, image: i.image })),
        }))}
      />
      {!rows.length && (
        <p className="mt-4 rounded-xl bg-white px-5 py-12 text-center text-soft">{q || status ? "এখানে কোনো অর্ডার নেই" : "এখনো অর্ডার আসেনি। এলে এখানেই দেখা যাবে।"}</p>
      )}
      {n > PER && (
        <div className="mt-6 flex items-center justify-between">
          {page > 1 ? <Link href={link({ page: page - 1 })} className="inline-flex h-11 items-center rounded-lg border border-line bg-white px-4">আগের পাতা</Link> : <span />}
          <span className="num text-soft">{bn(page)}/{bn(Math.ceil(n / PER))}</span>
          {page * PER < n ? <Link href={link({ page: page + 1 })} className="inline-flex h-11 items-center rounded-lg border border-line bg-white px-4">পরের পাতা</Link> : <span />}
        </div>
      )}
    </>
  );
}
