import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb, schema } from "@/db";
import { DemoButtons } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { bn, taka } from "@/lib/shop";

export const metadata: Metadata = { title: "পণ্য" };

export default async function ProductsPage() {
  await requireAdmin();
  const db = await getDb();
  const list = await db.select().from(schema.products).orderBy(desc(schema.products.id));
  const demo = list.filter((p) => p.isDemo).length;
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">পণ্য <span className="num font-normal text-soft">{bn(list.length)}</span></h1>
        <Link href="/admin/products/new" className="inline-flex h-12 items-center gap-2 rounded-lg bg-red px-5 font-semibold text-white hover:bg-red-deep"><Plus size={20} aria-hidden />নতুন ট্যাঙ্ক</Link>
      </div>
      <DemoButtons demo={demo} empty={!list.length} />
      <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/products/${p.id}`} className="flex gap-3 rounded-xl bg-white p-3">
              {p.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.images[0].sm} alt="" width={112} height={84} loading="lazy" className="h-21 w-28 shrink-0 rounded-lg bg-mist object-cover" />
              ) : <span className="grid h-21 w-28 shrink-0 place-items-center rounded-lg bg-mist text-sm text-soft">ছবি নেই</span>}
              <span className="min-w-0">
                <span className="block leading-snug font-semibold">{p.name}</span>
                <span className="num block text-sm text-soft">{p.color}, {taka(p.price)}</span>
                <span className={`num block text-sm font-medium ${p.stock < 1 ? "text-red-deep" : p.stock <= 3 ? "text-warn" : "text-ok"}`}>
                  {p.stock < 1 ? "স্টক শেষ" : `স্টক ${bn(p.stock)}`}
                  {!p.isActive && <span className="text-soft">, লুকানো</span>}{p.isDemo && <span className="text-soft">, নমুনা</span>}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
