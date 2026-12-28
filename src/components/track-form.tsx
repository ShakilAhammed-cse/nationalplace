"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { submitTo } from "./submit";
import { findOrder } from "@/app/(shop)/actions";

export function TrackForm() {
  const router = useRouter();
  const [state, action, busy] = useActionState(findOrder, {});
  useEffect(() => {
    if (state.token) router.push(`/order/${state.token}`);
  }, [state, router]);
  return (
    <form onSubmit={submitTo(action)} className="mt-6 space-y-4">
      <label className="block">
        <span className="mb-1 block font-medium">অর্ডার নম্বর</span>
        <input name="code" className="field num" placeholder="NP1024" autoComplete="off" required />
      </label>
      <label className="block">
        <span className="mb-1 block font-medium">মোবাইল নম্বর</span>
        <input name="phone" className="field num" type="tel" autoComplete="tel-national" placeholder="01XXXXXXXXX" required />
      </label>
      <div aria-live="polite">{state.error && <p className="rounded-lg border border-red bg-[#fdf0f0] px-4 py-3 text-red-deep">{state.error}</p>}</div>
      <button disabled={busy} className="plate mx-1 h-13 w-[calc(100%-8px)] text-lg font-semibold hover:[--plate:var(--color-red-deep)] disabled:[--plate:#8b8f96]">{busy ? "খুঁজছি…" : "অর্ডার দেখুন"}</button>
    </form>
  );
}
