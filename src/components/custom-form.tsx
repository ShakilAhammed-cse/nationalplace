"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { requestTank } from "@/app/(shop)/actions";
import { newId } from "./submit";

const FIELDS = ["bike", "details", "name", "phone"] as const;

export function CustomForm({ bike }: { bike: string }) {
  const form = useRef<HTMLFormElement>(null);
  const requestId = useRef("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, start] = useTransition();

  // Someone who ordered before does not type their name and number again
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("np-contact") ?? "{}");
      for (const k of ["name", "phone"]) {
        const el = form.current?.elements.namedItem(k) as HTMLInputElement | null;
        if (el && !el.value && typeof saved[k] === "string") el.value = saved[k];
      }
    } catch {}
  }, []);

  if (sentTo)
    return (
      <div role="status" className="on-dark mt-6 rounded-2xl bg-ink px-5 py-10 text-center text-white">
        <p className="display text-3xl">পেয়েছি</p>
        <p className="mt-2 text-white/80">ট্যাঙ্কটা খুঁজে দাম জানাতে <span className="num text-white">{sentTo}</span> নম্বরে ফোন করব।</p>
        <Link href="/#tanks" className="mt-6 inline-flex h-12 items-center rounded-lg bg-white px-6 font-semibold text-ink">সব ট্যাঙ্ক দেখুন</Link>
      </div>
    );

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const v = Object.fromEntries(FIELDS.map((k) => [k, String(f.get(k) ?? "")]));
    requestId.current ||= newId();
    setError("");
    start(async () => {
      try {
        const r = await requestTank({ ...v, requestId: requestId.current });
        if (r.ok) {
          setSentTo(v.phone);
          window.scrollTo({ top: 0 });
          return;
        }
        setErrors(r.fields ?? {});
        setError(r.error ?? "");
        const first = FIELDS.find((k) => r.fields?.[k]);
        if (first) (form.current?.elements.namedItem(first) as HTMLElement | null)?.focus();
      } catch {
        setError("ইন্টারনেট সংযোগে সমস্যা হয়েছে। আবার চাপ দিন, দুইবার যাবে না।");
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
    <form ref={form} onSubmit={submit} noValidate className="mt-6 space-y-4">
      <label className="block">
        <span className="mb-1 block font-medium">কোন বাইকের ট্যাঙ্ক</span>
        <input className="field" placeholder="যেমন Yamaha R15 V3" defaultValue={bike} maxLength={120} {...attrs("bike")} />
        {err("bike")}
      </label>
      <label className="block">
        <span className="mb-1 block font-medium">কেমন চান <span className="font-normal text-soft">(না দিলেও হবে)</span></span>
        <textarea className="field" rows={3} placeholder="রং, বাইকের সাল, কয়টি লাগবে বা অন্য কিছু" maxLength={500} {...attrs("details")} />
        {err("details")}
      </label>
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
      <div aria-live="polite">{error && <p className="rounded-lg border border-red bg-[#fdf0f0] px-4 py-3 text-red-deep">{error}</p>}</div>
      <button disabled={busy} className="plate mx-1 h-14 w-[calc(100%-8px)] text-xl font-semibold hover:[--plate:var(--color-red-deep)] disabled:[--plate:#8b8f96]">{busy ? "পাঠাচ্ছি…" : "কাস্টম অর্ডার পাঠান"}</button>
      <p className="text-center text-soft">এখন কোনো টাকা লাগবে না</p>
    </form>
  );
}
