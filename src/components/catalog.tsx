"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useRef } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import type { ProductImage } from "@/db/schema";
import { bn, BRANDS, taka } from "@/lib/shop";
import { useListMotion, usePlateSlide } from "./list-motion";
import { Photo } from "./ui";

export type CardProduct = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  models: string[];
  color: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  image: ProductImage | null;
  hoverImage?: ProductImage | null;
  isDemo: boolean;
};

/** Filters live in the address, so Back and shared links keep them. */
function useFilters() {
  const sp = useSearchParams();
  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const q = next.toString();
    window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
  };
  return {
    brand: sp.get("brand") ?? "",
    model: sp.get("model") ?? "",
    q: sp.get("q") ?? "",
    sort: sp.get("sort") ?? "",
    set,
  };
}

const brandsOf = (products: { brand: string }[]) => {
  const have = new Set(products.map((p) => p.brand));
  const known: string[] = BRANDS.filter((b) => have.has(b));
  return [...known, ...[...have].filter((b) => !known.includes(b)).sort()];
};

export function Finder({ products }: { products: Pick<CardProduct, "brand" | "models">[] }) {
  const f = useFilters();
  const ofBrand = products.filter((p) => !f.brand || p.brand === f.brand);
  const models = [...new Set(ofBrand.flatMap((p) => p.models))].sort();
  const count = ofBrand.filter((p) => !f.model || p.models.includes(f.model)).length;
  return (
    <form
      className="grid gap-3 md:grid-cols-[1fr_1fr_auto] lg:grid-cols-1 lg:gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        document.getElementById("tanks")?.scrollIntoView();
      }}
    >
      <div className="grid grid-cols-2 gap-3 md:contents">
        <label className="min-w-0">
          <span className="mb-1 block text-sm text-soft">বাইকের ব্র্যান্ড</span>
          <select className="field select-arrow" value={f.brand} onChange={(e) => f.set({ brand: e.target.value, model: "", q: "" })}>
            <option value="">সব ব্র্যান্ড</option>
            {brandsOf(products).map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-sm text-soft">মডেল</span>
          <select className="field select-arrow" value={f.model} onChange={(e) => f.set({ model: e.target.value, q: "" })}>
            <option value="">সব মডেল</option>
            {models.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>
      <button className="plate mx-1 h-13 px-8 text-lg font-semibold hover:[--plate:var(--color-red-deep)] md:self-end lg:mt-2 lg:self-auto">
        <span className="num">{bn(count)}</span>টি ট্যাঙ্ক দেখুন
      </button>
    </form>
  );
}

export function ProductCard({ p, eager }: { p: CardProduct; eager?: boolean }) {
  const out = p.stock < 1;
  const sizes = "(min-width: 1024px) 380px, 50vw";
  const zoom = "aspect-4/3 w-full transition-[scale,opacity] duration-500 ease-out group-hover:scale-105";
  return (
    <Link
      href={`/product/${p.slug}`}
      className="group flex h-full flex-col overflow-clip rounded-2xl border border-[#ebe4d8] bg-white transition-[translate,scale,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1.5 hover:border-sky hover:shadow-[0_22px_40px_-22px_rgb(70_50_20/0.45)] active:scale-[0.98]"
    >
      <div className="relative overflow-clip">
        <Photo image={p.image} alt={`${p.name}, ${p.color}`} sizes={sizes} eager={eager} className={`${zoom} ${out ? "opacity-55" : ""}`} />
        {/* Second photo on mouse hover. Phones never download it. */}
        {p.hoverImage && !out && (
          <div className="absolute inset-0 hidden opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 [@media(hover:hover)]:block">
            <Photo image={p.hoverImage} alt="" sizes={sizes} className={zoom} />
          </div>
        )}
        {(out || p.isDemo) && (
          <span className={`absolute top-2 left-2 rounded-md px-2 py-0.5 text-xs font-medium ${out ? "bg-ink text-white" : "bg-white text-soft"}`}>
            {out ? "স্টক শেষ" : "নমুনা"}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3 md:p-5">
        <h3 className="leading-snug font-semibold md:text-lg">{p.brand} {p.models[0]}</h3>
        <p className="text-sm text-soft">
          {p.color}
          {p.models.length > 1 && `, আরও ${bn(p.models.length - 1)}টি মডেলে লাগে`}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span className="num text-lg font-semibold text-red md:text-2xl">{taka(p.price)}</span>
            {p.comparePrice && p.comparePrice > p.price && (
              <s className="num text-sm text-faint">{taka(p.comparePrice)}</s>
            )}
          </p>
          <span className="plate grid h-9 w-10 shrink-0 place-items-center text-ink! [--plate:#efe5d3] group-hover:text-white! group-hover:[--plate:var(--color-red)] md:h-11 md:w-13" aria-hidden>
            <ArrowRight size={18} strokeWidth={2} className="transition-transform duration-300 ease-out group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function Catalog({ products }: { products: CardProduct[] }) {
  const f = useFilters();
  const q = useDeferredValue(f.q.trim().toLowerCase());
  const shown = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    const list = products.filter((p) => {
      if (f.brand && p.brand !== f.brand) return false;
      if (f.model && !p.models.includes(f.model)) return false;
      const hay = `${p.name} ${p.brand} ${p.models.join(" ")} ${p.color}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    if (f.sort === "low") list.sort((a, b) => a.price - b.price);
    if (f.sort === "high") list.sort((a, b) => b.price - a.price);
    return list;
  }, [products, f.brand, f.model, f.sort, q]);

  // What they searched for goes into the custom order form
  const wanted = [f.brand, f.model || f.q.trim()].filter(Boolean).join(" ").slice(0, 120);
  const list = useRef<HTMLUListElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  useListMotion(list, shown.map((p) => p.id).join());
  usePlateSlide(tray, f.brand);

  const chip = (brand: string, label: string) => {
    const on = f.brand === brand;
    return (
      <button
        key={brand}
        aria-pressed={on}
        onClick={() => f.set({ brand, model: "" })}
        className={`relative h-11 shrink-0 px-4 font-medium transition-colors duration-200 focus-visible:-outline-offset-3 focus-visible:outline-red md:px-5 ${on ? "text-white" : "text-soft hover:text-ink"}`}
      >
        {on && (
          <span data-plate className="absolute inset-x-1 inset-y-0 -z-10 origin-left" aria-hidden>
            <span className="plate block size-full [--plate:var(--color-ink)]" />
          </span>
        )}
        {label}
      </button>
    );
  };

  return (
    <section id="tanks" aria-labelledby="tanks-title" className="bg-shell">
      <div className="wrap pt-10 pb-4 md:pt-16 md:pb-6 lg:pt-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
            <h2 id="tanks-title" className="display text-3xl md:text-5xl">
              {f.model || f.brand ? `${f.model || f.brand} এর ট্যাঙ্ক` : "সব ট্যাঙ্ক"}
            </h2>
            <span className="num hidden text-lg text-soft md:inline" aria-hidden>{bn(shown.length)}টি</span>
          </div>
          <label className="shrink-0">
            <span className="sr-only">সাজান</span>
            <select className="select-arrow h-11 rounded-xl border border-[#e3dac9] bg-white pl-3 text-base text-text transition-colors hover:border-ink" value={f.sort} onChange={(e) => f.set({ sort: e.target.value })}>
              <option value="">নতুন আগে</option>
              <option value="low">কম দাম আগে</option>
              <option value="high">বেশি দাম আগে</option>
            </select>
          </label>
        </div>

        <div className="mt-5 lg:flex lg:items-center lg:gap-4">
          <label className="relative block lg:w-80 lg:shrink-0">
            <span className="sr-only">ট্যাঙ্ক খুঁজুন</span>
            <Search size={20} strokeWidth={1.75} className="absolute top-4 left-4 text-soft" aria-hidden />
            <input type="search" enterKeyHint="search" placeholder="মডেল লিখুন, যেমন Pulsar 150" className="field rounded-xl! pl-12 [&::-webkit-search-cancel-button]:hidden" value={f.q} onChange={(e) => f.set({ q: e.target.value })} />
            {f.q && (
              <button type="button" aria-label="লেখা মুছুন" onClick={() => f.set({ q: "" })} className="absolute top-1 right-1 grid size-11 place-items-center text-soft">
                <X size={20} strokeWidth={1.75} aria-hidden />
              </button>
            )}
          </label>
          <div ref={tray} className="no-bar relative isolate mt-3 flex min-w-0 overflow-x-auto rounded-xl border border-[#e3dac9] bg-white p-1 md:w-fit md:max-w-full lg:mt-0" role="group" aria-label="ব্র্যান্ড">
            {chip("", "সব")}
            {brandsOf(products).map((b) => chip(b, b))}
          </div>
        </div>

        <p className="sr-only" role="status">{bn(shown.length)}টি ট্যাঙ্ক পাওয়া গেছে</p>
        {shown.length ? (
          <ul ref={list} className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:gap-6 lg:grid-cols-3">
            {shown.map((p, i) => <li key={p.id}><ProductCard p={p} eager={i < 2} /></li>)}
          </ul>
        ) : (
          <div className="mt-6 rounded-2xl border border-[#ebe4d8] bg-white px-5 py-6 text-center">
            <p className="text-lg font-semibold">{products.length ? "এই খোঁজে কোনো ট্যাঙ্ক মেলেনি" : "ট্যাঙ্ক শিগগিরই যোগ হচ্ছে"}</p>
            {products.length > 0 && (
              <button className="mt-4 h-11 rounded-lg border border-ink px-5 font-medium" onClick={() => f.set({ brand: "", model: "", q: "" })}>সব ট্যাঙ্ক দেখুন</button>
            )}
          </div>
        )}
        <div className="mt-3 rounded-2xl bg-sky p-5 md:mt-6 md:flex md:items-center md:justify-between md:gap-8 md:p-8">
          <div>
            <h3 className="text-xl font-semibold md:text-2xl">আপনার বাইকের ট্যাঙ্ক পাননি?</h3>
            <p className="mt-1">কোন বাইকের ট্যাঙ্ক লাগবে লিখে দিন। আমরা খুঁজে দাম জানিয়ে ফোন করব।</p>
          </div>
          <Link href={wanted ? `/custom?bike=${encodeURIComponent(wanted)}` : "/custom"} className="plate mx-1 mt-4 flex h-13 shrink-0 items-center justify-center px-8 text-lg font-semibold hover:[--plate:var(--color-red-deep)] md:mt-0">কাস্টম অর্ডার দিন</Link>
        </div>
      </div>
    </section>
  );
}
