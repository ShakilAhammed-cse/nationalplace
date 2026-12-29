"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Phone } from "lucide-react";
import { closeRequest, makeOrder } from "@/app/admin/actions";
import { chargeFor, DISTRICTS, waLink } from "@/lib/shop";
import { submitTo } from "../submit";
import { WhatsAppIcon } from "../ui";
import { ActionButton, Label, Note, plain, primary } from "./forms";
import { useAutoRefresh } from "./order-list";

type Row = {
  id: number;
  bike: string;
  details: string;
  name: string;
  phone: string;
  status: "new" | "ordered" | "closed";
  time: string;
  orderId: number | null;
  code: string | null;
};
type Rates = { homeDistrict: string; insideCharge: number; outsideCharge: number };

export function RequestList({ rows, rates }: { rows: Row[]; rates: Rates }) {
  useAutoRefresh();
  const btn = "inline-flex h-11 items-center gap-2 rounded-lg border border-[#b9bdc4] px-3 font-medium hover:border-ink";
  return (
    <ul className="mt-3 grid items-start gap-3 lg:grid-cols-2">
      {rows.map((r) => (
        <li key={r.id} className="rounded-xl bg-white p-4">
          <p className="num text-sm text-soft">{r.time}</p>
          <h2 className="text-lg leading-snug font-semibold break-words">{r.bike}</h2>
          {r.details && <p className="mt-1 break-words whitespace-pre-line">{r.details}</p>}
          <p className="mt-2 text-soft">{r.name}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`tel:${r.phone}`} className={`${btn} num`}><Phone size={18} strokeWidth={1.75} aria-hidden />{r.phone}</a>
            <a href={waLink(r.phone, `আসসালামু আলাইকুম, National Palace থেকে বলছি। আপনি ${r.bike} এর ট্যাঙ্ক খুঁজছিলেন।`)} target="_blank" className={btn}><WhatsAppIcon size={18} />WhatsApp</a>
          </div>
          {r.status === "new" && (
            <div className="mt-4 border-t border-line pt-3">
              <details>
                <summary className="flex h-11 cursor-pointer items-center font-semibold text-red-deep">দাম ঠিক হয়েছে, অর্ডার বানান</summary>
                <MakeOrderForm r={r} rates={rates} />
              </details>
              <ActionButton className={`${plain} mt-2`} confirm="এই কাস্টম অর্ডার বন্ধ করবেন? পরে আবার খুলতে পারবেন।" run={() => closeRequest(r.id, true)}>হচ্ছে না, বন্ধ করুন</ActionButton>
            </div>
          )}
          {r.status === "ordered" && (
            <p className="mt-4 border-t border-line pt-3">
              {r.orderId ? <Link href={`/admin/orders/${r.orderId}`} className="num inline-flex min-h-11 items-center font-semibold text-red-deep">অর্ডার {r.code} দেখুন</Link> : "অর্ডার হয়েছিল"}
            </p>
          )}
          {r.status === "closed" && (
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-soft">
              বন্ধ করা হয়েছে<ActionButton className={plain} run={() => closeRequest(r.id, false)}>আবার খুলুন</ActionButton>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function MakeOrderForm({ r, rates }: { r: Row; rates: Rates }) {
  const [state, action, busy] = useActionState(makeOrder.bind(null, r.id), {});
  const [charge, setCharge] = useState("");
  const num = { type: "number", inputMode: "numeric" as const, min: 0, className: "field num" };
  return (
    <form onSubmit={submitTo(action)} className="mt-2 grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Label text="ট্যাঙ্কের নাম"><input name="name" maxLength={120} defaultValue={`${r.bike} ফুয়েল ট্যাঙ্ক`.slice(0, 120)} className="field" /></Label></div>
      <Label text="রং"><input name="color" maxLength={40} className="field" /></Label>
      <div className="grid grid-cols-2 gap-4">
        <Label text="একটির দাম"><input name="price" {...num} min={1} /></Label>
        <Label text="কয়টি"><input name="qty" {...num} min={1} defaultValue={1} /></Label>
      </div>
      <Label text="নাম"><input name="customerName" maxLength={80} defaultValue={r.name} className="field" /></Label>
      <Label text="মোবাইল"><input name="phone" type="tel" defaultValue={r.phone} className="field num" /></Label>
      <Label text="জেলা">
        <select name="district" defaultValue="" onChange={(e) => setCharge(e.target.value && String(chargeFor(rates, e.target.value)))} className="field select-arrow">
          <option value="">জেলা বেছে নিন</option>
          {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </Label>
      <Label text="ডেলিভারি চার্জ"><input name="deliveryCharge" {...num} value={charge} onChange={(e) => setCharge(e.target.value)} /></Label>
      <div className="sm:col-span-2"><Label text="ঠিকানা"><textarea name="address" rows={2} maxLength={200} className="field" /></Label></div>
      <Label text="আগাম পেয়েছি"><input name="advance" {...num} defaultValue={0} /></Label>
      <div className="sm:col-span-2"><button disabled={busy} className={primary}>{busy ? "বানাচ্ছি…" : "অর্ডার বানান"}</button><Note r={state} /></div>
    </form>
  );
}
