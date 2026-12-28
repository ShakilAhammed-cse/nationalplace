import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { getDb, schema } from "@/db";
import { ProductEditor } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "পণ্য" };

export default async function ProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  let p = null;
  if (id !== "new") {
    if (!/^\d{1,9}$/.test(id)) notFound();
    const db = await getDb();
    [p] = await db.select().from(schema.products).where(eq(schema.products.id, Number(id)));
    if (!p) notFound();
  }
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/products" className="inline-flex h-11 items-center gap-2 text-soft hover:text-text"><ArrowLeft size={18} strokeWidth={1.75} aria-hidden />সব পণ্য</Link>
      <h1 className="mb-4 text-2xl font-semibold">{p ? p.name : "নতুন ট্যাঙ্ক"}</h1>
      <ProductEditor p={p} />
    </div>
  );
}
