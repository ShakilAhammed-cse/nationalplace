"use client";

import { useActionState, useState, useTransition } from "react";
import { editOrder, login, saveSettings, sendManually, type Result } from "@/app/admin/actions";
import type { Order } from "@/db/schema";
import { DISTRICTS, type Settings } from "@/lib/shop";
import { submitTo } from "../submit";

export function Note({ r }: { r: Result }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {r.ok && <p className="mt-3 rounded-lg bg-[#e0f2e7] px-4 py-3 text-ok">{r.ok}</p>}
      {r.error && <p className="mt-3 rounded-lg border border-red bg-[#fdf0f0] px-4 py-3 whitespace-pre-line text-red-deep">{r.error}</p>}
    </div>
  );
}

const btn = "h-12 rounded-lg px-5 font-semibold transition-colors disabled:opacity-60";
export const primary = `${btn} bg-red text-white hover:bg-red-deep`;
export const dark = `${btn} bg-ink text-white hover:bg-coal`;
export const plain = `${btn} border border-[#b9bdc4] bg-white hover:border-ink`;

export const Label = ({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) => (
  <label className="block min-w-0">
    <span className="mb-1 block font-medium">{text}</span>
    {children}
    {hint && <span className="mt-1 block text-sm text-soft">{hint}</span>}
  </label>
);

export function LoginForm() {
  const [r, action, busy] = useActionState(login, {});
  return (
    <form action={action} className="mt-8">
      <Label text="পাসওয়ার্ড">
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </Label>
      <Note r={r} />
      <button disabled={busy} className={`${primary} mt-4 w-full`}>{busy ? "ঢুকছি…" : "লগইন"}</button>
    </form>
  );
}

/** A button that runs one server action, with an optional question first */
export function ActionButton({
  run,
  confirm: question,
  className,
  children,
}: {
  run: () => Promise<Result>;
  confirm?: string;
  className: string;
  children: React.ReactNode;
}) {
  const [busy, start] = useTransition();
  const [r, setR] = useState<Result>({});
  return (
    <div className="contents">
      <button
        type="button"
        disabled={busy}
        className={className}
        onClick={() => {
          if (question && !window.confirm(question)) return;
          setR({});
          start(async () => {
            try {
              setR((await run()) ?? {});
            } catch (e) {
              if (String((e as { digest?: string })?.digest).startsWith("NEXT_")) throw e;
              setR({ error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।" });
            }
          });
        }}
      >
        {busy ? "একটু দাঁড়ান…" : children}
      </button>
      {(r.ok || r.error) && <div className="w-full basis-full"><Note r={r} /></div>}
    </div>
  );
}

const District = ({ value }: { value: string }) => (
  <select name="district" defaultValue={value} className="field select-arrow">
    {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
  </select>
);

export function EditOrderForm({ o, locked }: { o: Order; locked: boolean }) {
  const [r, action, busy] = useActionState(editOrder.bind(null, o.id), {});
  const num = { type: "number", inputMode: "numeric" as const, min: 0, className: "field num" };
  return (
    <form onSubmit={submitTo(action)} className="grid gap-4 sm:grid-cols-2" key={o.updatedAt.toString()}>
      {locked && <p className="text-soft sm:col-span-2">কুরিয়ারে বুকিং হয়ে গেছে, তাই এখন শুধু নিজের নোট বদলানো যাবে।</p>}
      <Label text="নাম"><input name="customerName" defaultValue={o.customerName} readOnly={locked} className="field" /></Label>
      <Label text="মোবাইল"><input name="phone" type="tel" defaultValue={o.phone} readOnly={locked} className="field num" /></Label>
      <Label text="জেলা">{locked ? <input name="district" readOnly defaultValue={o.district} className="field" /> : <District value={o.district} />}</Label>
      <Label text="ডেলিভারি চার্জ"><input name="deliveryCharge" {...num} defaultValue={o.deliveryCharge} readOnly={locked} /></Label>
      <div className="sm:col-span-2"><Label text="ঠিকানা"><textarea name="address" rows={2} defaultValue={o.address} readOnly={locked} className="field" /></Label></div>
      <Label text="ছাড়"><input name="discount" {...num} defaultValue={o.discount} readOnly={locked} /></Label>
      <Label text="আগাম পেয়েছি"><input name="advance" {...num} defaultValue={o.advance} readOnly={locked} /></Label>
      <div className="sm:col-span-2"><Label text="নিজের নোট" hint="কাস্টমার এটা দেখবে না"><textarea name="adminNote" rows={2} defaultValue={o.adminNote} className="field" /></Label></div>
      <div className="sm:col-span-2"><button disabled={busy} className={plain}>{busy ? "সেভ হচ্ছে…" : "সেভ করুন"}</button><Note r={r} /></div>
    </form>
  );
}

export function ManualCourierForm({ id }: { id: number }) {
  const [r, action, busy] = useActionState(sendManually.bind(null, id), {});
  return (
    <form onSubmit={submitTo(action)} className="mt-3 grid gap-3 sm:grid-cols-2">
      <Label text="কুরিয়ারের নাম">
        <input name="courier" list="couriers" required className="field" />
        <datalist id="couriers">{["Pathao", "RedX", "Sundarban", "SA Paribahan", "Steadfast", "নিজে পৌঁছে দেব"].map((c) => <option key={c} value={c} />)}</datalist>
      </Label>
      <Label text="ট্র্যাকিং কোড"><input name="trackingCode" className="field" placeholder="না থাকলে খালি রাখুন" /></Label>
      <div className="sm:col-span-2"><button disabled={busy} className={dark}>{busy ? "সেভ হচ্ছে…" : "কুরিয়ারে দেওয়া হয়েছে"}</button><Note r={r} /></div>
    </form>
  );
}

export function SettingsForm({ s }: { s: Settings }) {
  const [r, action, busy] = useActionState(saveSettings, {});
  const num = { type: "number", inputMode: "numeric" as const, min: 0, className: "field num", required: true };
  return (
    <form onSubmit={submitTo(action)} key={JSON.stringify(s)} className="space-y-5">
      <fieldset className="grid gap-4 rounded-xl bg-white p-4 sm:grid-cols-2 md:p-6">
        <legend className="float-left mb-1 text-lg font-semibold sm:col-span-2">যোগাযোগ</legend>
        <Label text="ফোন নম্বর" hint="খালি রাখলে সাইটে ফোন বাটন থাকবে না"><input name="phone" type="tel" defaultValue={s.phone} className="field num" placeholder="01XXXXXXXXX" /></Label>
        <Label text="WhatsApp নম্বর" hint="খালি রাখলে WhatsApp বাটন থাকবে না"><input name="whatsapp" type="tel" defaultValue={s.whatsapp} className="field num" placeholder="01XXXXXXXXX" /></Label>
        <Label text="Facebook পেজের লিংক"><input name="facebook" type="url" defaultValue={s.facebook} className="field" placeholder="https://facebook.com/…" /></Label>
        <Label text="দোকানের ঠিকানা"><input name="address" defaultValue={s.address} className="field" /></Label>
      </fieldset>
      <fieldset className="grid gap-4 rounded-xl bg-white p-4 sm:grid-cols-3 md:p-6">
        <legend className="float-left mb-1 text-lg font-semibold sm:col-span-3">ডেলিভারি চার্জ</legend>
        <Label text="নিজের জেলা"><select name="homeDistrict" defaultValue={s.homeDistrict} className="field select-arrow">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></Label>
        <Label text="নিজের জেলায় (৳)"><input name="insideCharge" {...num} defaultValue={s.insideCharge} /></Label>
        <Label text="অন্য জেলায় (৳)"><input name="outsideCharge" {...num} defaultValue={s.outsideCharge} /></Label>
      </fieldset>
      <fieldset className="grid gap-4 rounded-xl bg-white p-4 md:p-6">
        <legend className="float-left mb-1 text-lg font-semibold">সাইটের লেখা</legend>
        <Label text="ওপরের নোটিশ" hint="যেমন ঈদের ছুটি বা অফার। খালি রাখলে দেখাবে না"><input name="notice" maxLength={160} defaultValue={s.notice} className="field" /></Label>
        <Label text="ফেরত ও বদলের নিয়ম"><textarea name="returnPolicy" rows={4} defaultValue={s.returnPolicy} className="field" /></Label>
      </fieldset>
      <button disabled={busy} className={primary}>{busy ? "সেভ হচ্ছে…" : "সেভ করুন"}</button>
      <Note r={r} />
    </form>
  );
}
