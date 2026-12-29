"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Minus, Phone, Plus, ShoppingCart } from "lucide-react";
import { bn, taka } from "@/lib/shop";
import { cart } from "./cart";
import { track } from "./gtm";

export function Stepper({ qty, max, onChange, name }: { qty: number; max: number; onChange: (n: number) => void; name: string }) {
  const b = "grid size-11 place-items-center disabled:text-faint/50";
  return (
    <div className="flex items-center rounded-lg border border-[#b9bdc4] bg-white" role="group" aria-label={`${name}, পরিমাণ`}>
      <button type="button" className={b} aria-label="একটি কমান" disabled={qty <= 1} onClick={() => onChange(qty - 1)}><Minus size={18} aria-hidden /></button>
      <output className="num w-6 text-center text-lg font-semibold">{bn(qty)}</output>
      <button type="button" className={b} aria-label="একটি বাড়ান" disabled={qty >= max} onClick={() => onChange(qty + 1)}><Plus size={18} aria-hidden /></button>
    </div>
  );
}

export function BuyBox({ id, name, stock, price, phone }: { id: number; name: string; stock: number; price: number; phone: string }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const max = Math.min(stock, 10);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 2200);
    return () => clearTimeout(t);
  }, [added]);

  if (stock < 1)
    return (
      <div className="mt-6">
        <p className="text-soft">এই ট্যাঙ্কটি এখন স্টকে নেই। কবে আসবে জানতে আমাদের সঙ্গে কথা বলুন।</p>
        {phone && (
          <a href={`tel:${phone}`} className="mt-3 inline-flex h-13 items-center gap-2 rounded-lg bg-ink px-6 text-lg font-semibold text-white"><Phone size={20} aria-hidden />ফোন করুন</a>
        )}
      </div>
    );

  const buy = () => {
    cart.ensure(id, qty);
    router.push("/checkout");
  };
  const add = () => {
    cart.add(id, qty, max);
    setAdded(true);
    track("add_to_cart", [{ item_id: String(id), item_name: name, price, quantity: qty }]);
  };
  return (
    <>
      <div className="mt-6 flex items-center justify-between gap-4">
        <span className="font-medium">কয়টা নেবেন</span>
        <Stepper qty={qty} max={max} onChange={setQty} name="ট্যাঙ্ক" />
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-line bg-white px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:static md:mt-4 md:border-0 md:p-0">
        <button onClick={add} aria-label="কার্টে রাখুন" className="grid h-13 w-14 shrink-0 place-items-center rounded-lg border border-ink transition-colors hover:bg-mist">
          {added ? <Check size={22} aria-hidden /> : <ShoppingCart size={22} strokeWidth={1.75} aria-hidden />}
        </button>
        <button onClick={buy} className="plate mr-1 ml-1 h-13 flex-1 text-lg font-semibold hover:[--plate:var(--color-red-deep)] active:[--plate:var(--color-red-deep)]">
          অর্ডার করুন, <span className="num">{taka(price * qty)}</span>
        </button>
      </div>
      <p role="status" className="sr-only">{added ? "কার্টে রাখা হয়েছে" : ""}</p>
    </>
  );
}
