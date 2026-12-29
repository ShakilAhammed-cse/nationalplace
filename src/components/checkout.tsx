"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { getCartProducts, placeOrder } from "@/app/(shop)/actions";
import { bn, DISTRICTS, chargeFor, taka } from "@/lib/shop";
import { cart, useCart, useReady } from "./cart";
import { Stepper } from "./buy-box";
import { track } from "./gtm";
import { newId } from "./submit";

type Item = Awaited<ReturnType<typeof getCartProducts>>[number];
type Rates = { homeDistrict: string; insideCharge: number; outsideCharge: number };

const CONTACT = "np-contact";
const FIELDS = ["name", "phone", "district", "address", "note"] as const;

export function CheckoutForm({ rates }: { rates: Rates }) {
  const router = useRouter();
  const ready = useReady();
  const lines = useCart();
  const [items, setItems] = useState<Item[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [district, setDistrict] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const requestId = useRef("");
  const ids = lines.map((l) => l.id).sort().join();

  const load = (list: string) =>
    getCartProducts(list ? list.split(",").map(Number) : []).then(
      (r) => {
        setItems(r);
        setLoadFailed(false);
      },
      () => setLoadFailed(true),
    );
  useEffect(() => {
    if (ready) load(ids);
  }, [ready, ids]);

  // Returning customers do not type their address again
  const hasForm = ready && lines.length > 0 && items !== null;
  useEffect(() => {
    if (!hasForm || !form.current) return;
    try {
      const saved = JSON.parse(localStorage.getItem(CONTACT) ?? "{}");
      for (const k of ["name", "phone", "address"]) {
        const el = form.current.elements.namedItem(k) as HTMLInputElement | null;
        if (el && !el.value && typeof saved[k] === "string") el.value = saved[k];
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (DISTRICTS.includes(saved.district)) setDistrict((d) => d || saved.district);
    } catch {}
  }, [hasForm]);

  const begun = useRef(false);
  const counted = useRef(false);
  useEffect(() => {
    if (!hasForm || begun.current) return;
    const inCart = lines.flatMap((l) => {
      const p = items?.find((i) => i.id === l.id);
      return p ? [{ item_id: String(p.id), item_name: p.name, price: p.price, quantity: l.qty }] : [];
    });
    if (!inCart.length) return;
    begun.current = true;
    track("begin_checkout", inCart);
  }, [hasForm, lines, items]);

  if (done) return <p className="mt-6 text-lg">অর্ডার হয়ে গেছে, পেজ খুলছে…</p>;

  if (loadFailed && !items)
    return (
      <div className="mt-6 rounded-xl bg-mist p-6">
        <p>পেজটি লোড হয়নি। ইন্টারনেট সংযোগ দেখুন।</p>
        <button className="mt-4 h-11 rounded-lg border border-ink px-5 font-medium" onClick={() => load(ids)}>আবার চেষ্টা করুন</button>
      </div>
    );

  if (!ready || (lines.length > 0 && !items)) return <div className="mt-6 h-72 rounded-xl bg-mist" aria-busy aria-label="লোড হচ্ছে" />;

  const rows = lines.flatMap((l) => {
    const p = items?.find((i) => i.id === l.id);
    return p ? [{ ...p, qty: l.qty }] : [];
  });

  if (!rows.length)
    return (
      <div className="mt-6 rounded-xl bg-mist px-5 py-12 text-center">
        <p className="text-lg font-semibold">কার্টে এখনো কিছু নেই</p>
        <Link href="/#tanks" className="mt-4 inline-flex h-13 items-center rounded-lg bg-ink px-6 text-lg font-semibold text-white">ট্যাঙ্ক বেছে নিন</Link>
      </div>
    );

  const subtotal = rows.reduce((s, r) => s + r.price * r.qty, 0);
  const charge = district ? chargeFor(rates, district) : null;
  const blocked = rows.some((r) => r.stock < r.qty);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const v = Object.fromEntries(FIELDS.map((k) => [k, String(f.get(k) ?? "")]));
    requestId.current ||= newId();
    setError("");
    start(async () => {
      try {
        const r = await placeOrder({
          ...v,
          requestId: requestId.current,
          items: rows.map(({ id, qty }) => ({ id, qty })),
        });
        if (r.ok) {
          // A fast double tap gets two answers for the same order
          if (counted.current) return;
          counted.current = true;
          try {
            localStorage.setItem(CONTACT, JSON.stringify(v));
          } catch {}
          setDone(true);
          cart.clear();
          // Here and not on the order page, so a refresh there never counts the sale again
          track(
            "purchase",
            r.sale.items.map((i) => ({ item_id: String(i.id), item_name: i.name, price: i.price, quantity: i.qty })),
            { transaction_id: r.sale.code, value: r.sale.total, shipping: r.sale.shipping },
          );
          router.replace("/order?new=1");
          return;
        }
        setErrors(r.fields ?? {});
        setError(r.error ?? "");
        const first = FIELDS.find((k) => r.fields?.[k]);
        if (first) (form.current?.elements.namedItem(first) as HTMLElement | null)?.focus();
        if (r.error) load(ids);
      } catch {
        // Same requestId on the next try, so a lost reply never becomes a second order
        setError("ইন্টারনেট সংযোগে সমস্যা হয়েছে। আবার চাপ দিন, দুইবার অর্ডার হবে না।");
      }
    });
  }

  const err = (k: string) =>
    errors[k] && <span id={`${k}-err`} className="mt-1 block text-sm font-medium text-red-deep">{errors[k]}</span>;
  const attrs = (k: string) => ({
    name: k,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${k}-err` : undefined,
    onInput: () => errors[k] && setErrors(({ [k]: _, ...rest }) => rest),
  });

  return (
    <form ref={form} onSubmit={submit} noValidate className="mt-5 md:mt-8 md:grid md:grid-cols-[1.2fr_1fr] md:items-start md:gap-12">
      <section aria-label="কার্ট" className="md:order-2 md:rounded-2xl md:bg-mist md:p-6">
        <ul>
          {rows.map((r) => (
            <li key={r.id} className="flex gap-3 border-b border-line py-4 first:pt-0">
              <Link href={`/product/${r.slug}`} className="shrink-0">
                {r.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.image} alt="" width={96} height={72} className="h-18 w-24 rounded-lg bg-mist object-cover" />
                ) : <span className="block h-18 w-24 rounded-lg bg-mist" />}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-semibold">{r.name}</p>
                <p className="num text-sm text-soft">{r.color}, {taka(r.price)}</p>
                {r.stock < r.qty && (
                  <p className="text-sm font-medium text-red-deep">{r.stock < 1 ? "স্টক শেষ, সরিয়ে দিন" : `আর মাত্র ${bn(r.stock)}টি আছে`}</p>
                )}
                <div className="mt-2 flex items-center justify-between">
                  <Stepper qty={r.qty} max={Math.min(r.stock, 10)} onChange={(n) => cart.set(r.id, n)} name={r.name} />
                  <button type="button" aria-label={`${r.name} সরান`} onClick={() => cart.set(r.id, 0)} className="grid size-11 place-items-center text-soft hover:text-red"><Trash2 size={20} strokeWidth={1.75} aria-hidden /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <dl className="num mt-4 hidden space-y-2 md:block">
          <Totals subtotal={subtotal} charge={charge} />
        </dl>
      </section>

      <section className="mt-8 md:mt-0" aria-labelledby="ship">
        <h2 id="ship" className="text-xl font-semibold">কোথায় পাঠাব</h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1 block font-medium">আপনার নাম</span>
            <input className="field" autoComplete="name" maxLength={80} {...attrs("name")} />
            {err("name")}
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">মোবাইল নম্বর</span>
            <input className="field num" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="01XXXXXXXXX" maxLength={20} {...attrs("phone")} />
            {err("phone")}
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">জেলা</span>
            <select className="field select-arrow" value={district} onChange={(e) => setDistrict(e.target.value)} {...attrs("district")}>
              <option value="">জেলা বেছে নিন</option>
              {[rates.homeDistrict, ...DISTRICTS.filter((d) => d !== rates.homeDistrict)].map((d) => <option key={d}>{d}</option>)}
            </select>
            {err("district")}
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">পুরো ঠিকানা</span>
            <textarea className="field" rows={3} autoComplete="street-address" placeholder="থানা, এলাকা, রাস্তা, বাসা বা দোকান" maxLength={200} {...attrs("address")} />
            {err("address")}
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">নোট <span className="font-normal text-soft">(না দিলেও হবে)</span></span>
            <input className="field" placeholder="বাইকের সাল বা অন্য কিছু জানাতে চাইলে" maxLength={300} {...attrs("note")} />
            {err("note")}
          </label>
        </div>

        <dl className="num mt-8 space-y-2 border-t border-line pt-5 md:hidden">
          <Totals subtotal={subtotal} charge={charge} />
        </dl>
        <div aria-live="polite">
          {error && <p className="mt-5 rounded-lg border border-red bg-[#fdf0f0] px-4 py-3 text-red-deep">{error}</p>}
        </div>
        <button disabled={busy || blocked} className="plate mx-1 mt-5 h-14 w-[calc(100%-8px)] text-xl font-semibold hover:[--plate:var(--color-red-deep)] disabled:[--plate:#8b8f96]">
          {busy ? "অর্ডার যাচ্ছে…" : "অর্ডার কনফার্ম করুন"}
        </button>
        <p className="mt-3 text-center text-soft">এখন কোনো টাকা লাগবে না, ট্যাঙ্ক হাতে পেয়ে দেবেন</p>
      </section>
    </form>
  );
}

function Totals({ subtotal, charge }: { subtotal: number; charge: number | null }) {
  return (
    <>
      <div className="flex justify-between text-soft"><dt>ট্যাঙ্কের দাম</dt><dd>{taka(subtotal)}</dd></div>
      <div className="flex justify-between text-soft"><dt>ডেলিভারি চার্জ</dt><dd>{charge === null ? "জেলা বাছলে দেখাবে" : taka(charge)}</dd></div>
      <div className="flex justify-between text-xl font-semibold"><dt>মোট</dt><dd>{taka(subtotal + (charge ?? 0))}</dd></div>
    </>
  );
}
