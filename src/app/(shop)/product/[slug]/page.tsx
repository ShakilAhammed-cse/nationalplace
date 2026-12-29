import type { Metadata } from "next";
import { ViewItem } from "@/components/gtm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProductCard } from "@/components/catalog";
import { BuyBox } from "@/components/buy-box";
import { Gallery } from "@/components/gallery";
import { Gauge, WhatsAppIcon } from "@/components/ui";
import { getSettings, getShopProducts } from "@/lib/data";
import { bn, taka, waLink } from "@/lib/shop";

type Props = PageProps<"/product/[slug]">;

async function find(params: Props["params"]) {
  const slug = decodeURIComponent((await params).slug);
  const all = await getShopProducts();
  return { all, p: all.find((x) => x.slug === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { p } = await find(params);
  if (!p) return {};
  const description = `${p.models.join(", ")} এর ফুয়েল ট্যাঙ্ক, ${p.color}। দাম ${taka(p.price)}। হাতে পেয়ে টাকা দিন।`;
  return {
    title: p.name,
    description,
    openGraph: { title: p.name, description, images: p.images[0] ? [p.images[0].lg] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const [{ all, p }, s] = await Promise.all([find(params), getSettings()]);
  if (!p) notFound();
  const related = all
    .filter((x) => x.id !== p.id)
    .sort((a, b) => Number(b.brand === p.brand) - Number(a.brand === p.brand))
    .slice(0, 3);
  const save = p.comparePrice && p.comparePrice > p.price ? p.comparePrice - p.price : 0;
  const stockText = p.stock < 1 ? "স্টক শেষ" : p.stock <= 3 ? `আর মাত্র ${bn(p.stock)}টি আছে` : `${bn(p.stock)}টি স্টকে আছে`;

  return (
    <>
      <ViewItem item={{ item_id: String(p.id), item_name: p.name, price: p.price, quantity: 1 }} />
      <div className="wrap pt-2 pb-14 md:pt-8 md:pb-20">
        <Link href="/#tanks" className="inline-flex h-11 items-center gap-2 text-soft hover:text-text">
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden />সব ট্যাঙ্ক
        </Link>
        <div className="md:mt-4 md:grid md:grid-cols-[1.35fr_1fr] md:gap-12">
          <Gallery images={p.images} alt={`${p.name}, ${p.color}`} />
          <div>
            <h1 className="display mt-5 text-3xl md:mt-0 md:text-4xl">{p.name}</h1>
            <p className="mt-1 text-soft">{p.brand}, {p.color}</p>
            <p className="mt-4 ml-1.5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="plate num px-4 py-1 text-3xl font-semibold">{taka(p.price)}</span>
              {save > 0 && (
                <span className="text-soft"><s className="num">{taka(p.comparePrice!)}</s>, <span className="num">{taka(save)}</span> কম</span>
              )}
            </p>
            <div className="mt-6 flex items-center gap-4 rounded-xl bg-mist px-4 py-3">
              <Gauge value={p.stock / 10} label={`স্টক: ${stockText}`} className="w-24 shrink-0" />
              <div>
                <p className="text-sm text-soft">স্টক</p>
                <p className="num text-lg leading-snug font-semibold">{stockText}</p>
              </div>
            </div>

            <BuyBox id={p.id} name={p.name} stock={p.stock} price={p.price} phone={s.phone} />

            {s.whatsapp && (
              <a href={waLink(s.whatsapp, `${p.name} (${p.color}) নিয়ে জানতে চাই।`)} className="mt-3 inline-flex min-h-11 items-center gap-2 font-medium">
                <WhatsAppIcon size={20} />এই ট্যাঙ্ক নিয়ে WhatsApp এ জানুন
              </a>
            )}

            <dl className="mt-6 border-t border-line">
              <div className="border-b border-line py-4">
                <dt className="font-semibold">যেসব বাইকে লাগে</dt>
                <dd className="text-soft">{p.models.map((m) => `${p.brand} ${m}`).join(", ")}</dd>
              </div>
              <div className="border-b border-line py-4">
                <dt className="font-semibold">ডেলিভারি</dt>
                <dd className="num text-soft">{s.homeDistrict} জেলায় {taka(s.insideCharge)}, অন্য জেলায় {taka(s.outsideCharge)}। টাকা দেবেন হাতে পেয়ে।</dd>
              </div>
              <div className="border-b border-line py-4">
                <dt className="font-semibold">হাতে পাওয়ার সময়</dt>
                <dd className="text-soft">{s.returnPolicy}</dd>
              </div>
              {p.description && (
                <div className="border-b border-line py-4">
                  <dt className="font-semibold">বিবরণ</dt>
                  <dd className="whitespace-pre-line text-soft">{p.description}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="bg-shell py-12 pb-32 md:py-20">
          <div className="wrap">
            <h2 className="display text-2xl md:text-4xl">আরও ট্যাঙ্ক</h2>
            <ul className="mt-5 grid grid-cols-2 gap-3 md:mt-8 md:grid-cols-3 md:gap-6">
              {related.map(({ images, ...r }, i) => (
                <li key={r.id} className={i === 2 ? "hidden md:block" : ""}>
                  <ProductCard p={{ ...r, image: images[0] ?? null, hoverImage: images[1] ?? null }} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
