import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { RequestList } from "@/components/admin/request-list";
import { requireAdmin } from "@/lib/auth";
import { readSettings } from "@/lib/data";
import { bn, dateTime } from "@/lib/shop";

export const metadata: Metadata = { title: "কাস্টম অর্ডার" };

export default async function RequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  await requireAdmin();
  const old = (await searchParams).tab === "old";
  const r = schema.customRequests;
  const isNew = eq(r.status, "new");
  const db = await getDb();
  const [fresh, done, rows, s] = await Promise.all([
    db.$count(r, isNew),
    db.$count(r, ne(r.status, "new")),
    db
      .select({
        id: r.id, bike: r.bike, details: r.details, name: r.customerName, phone: r.phone,
        status: r.status, createdAt: r.createdAt, orderId: r.orderId, code: schema.orders.code,
      })
      .from(r)
      .leftJoin(schema.orders, eq(schema.orders.id, r.orderId))
      .where(old ? ne(r.status, "new") : isNew)
      .orderBy(desc(r.id))
      .limit(100),
    readSettings(),
  ]);
  const tab = (on: boolean, href: string, label: string, n: number) => (
    <Link href={href} aria-current={on ? "page" : undefined} className={`flex h-11 items-center gap-2 rounded-lg border px-4 font-medium ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>
      {label}<span className="num opacity-65">{bn(n)}</span>
    </Link>
  );

  return (
    <>
      <h1 className="text-2xl font-semibold">কাস্টম অর্ডার</h1>
      <p className="mt-1 text-soft">যারা সাইটে নিজের ট্যাঙ্ক পাননি, তারা কী চান। ফোন করে দাম ঠিক হলে এখান থেকেই অর্ডার বানান।</p>
      <nav aria-label="অবস্থা দিয়ে বাছুন" className="mt-4 flex gap-2">
        {tab(!old, "/admin/requests", "নতুন", fresh)}
        {tab(old, "/admin/requests?tab=old", "শেষ হয়েছে", done)}
      </nav>
      <RequestList
        key={String(old)}
        rates={{ homeDistrict: s.homeDistrict, insideCharge: s.insideCharge, outsideCharge: s.outsideCharge }}
        rows={rows.map(({ createdAt, ...x }) => ({ ...x, time: dateTime(createdAt) }))}
      />
      {!rows.length && (
        <p className="mt-4 rounded-xl bg-white px-5 py-12 text-center text-soft">{old ? "এখানে এখনো কিছু নেই" : "নতুন কোনো কাস্টম অর্ডার নেই। এলে এখানেই দেখা যাবে।"}</p>
      )}
    </>
  );
}
