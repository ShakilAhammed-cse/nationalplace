"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { changeStatus, confirmMany, sendToCourier, syncCourier } from "@/app/admin/actions";
import { bn, taka } from "@/lib/shop";
import { StatusTag } from "./bits";
import { ActionButton, dark, plain, primary } from "./forms";

type Row = {
  id: number;
  code: string;
  name: string;
  phone: string;
  place: string;
  status: string;
  due: number;
  time: string;
  courier: string;
  note: string;
  items: { id: number; text: string; qty: number; image: string | null }[];
};

/** New orders show up without reloading by hand */
export function useAutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), 45_000);
    return () => clearInterval(t);
  }, [router]);
}

export function OrderList({ orders, steadfast, showSync }: { orders: Row[]; steadfast: boolean; showSync: boolean }) {
  const [picked, setPicked] = useState<number[]>([]);
  useAutoRefresh();

  const chosen = orders.filter((o) => picked.includes(o.id));
  const pending = chosen.filter((o) => o.status === "pending").map((o) => o.id);
  const ready = chosen.filter((o) => o.status === "confirmed").map((o) => o.id);
  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-2 empty:hidden">
        {pending.length > 0 && <ActionButton className={dark} run={() => confirmMany(pending)}>{bn(pending.length)}টি কনফার্ম করুন</ActionButton>}
        {ready.length > 0 && steadfast && (
          <ActionButton className={primary} confirm={`${bn(ready.length)}টি অর্ডার Steadfast এ বুকিং করবেন?`} run={() => sendToCourier(ready)}>{bn(ready.length)}টি কুরিয়ারে পাঠান</ActionButton>
        )}
        {!chosen.length && showSync && steadfast && orders.some((o) => o.status === "shipped") && (
          <ActionButton className={plain} run={syncCourier}>কুরিয়ারের খবর আনুন</ActionButton>
        )}
      </div>
      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {orders.map((o) => {
          const canPick = o.status === "pending" || o.status === "confirmed";
          return (
            <li key={o.id} className="flex flex-col rounded-xl bg-white p-4">
              <div className="flex items-start gap-3">
                {canPick && (
                  <label className="-m-3 grid size-11 shrink-0 place-items-center">
                    <input type="checkbox" className="size-5 accent-ink" checked={picked.includes(o.id)} onChange={() => toggle(o.id)} aria-label={`${o.code} বাছুন`} />
                  </label>
                )}
                <Link href={`/admin/orders/${o.id}`} className="min-w-0 flex-1">
                  <span className="num flex flex-wrap items-baseline gap-x-2"><b className="font-semibold">{o.code}</b><span className="text-sm text-soft">{o.time}</span></span>
                  <span className="mt-1 block font-medium">{o.name}</span>
                  <span className="line-clamp-2 text-sm text-soft">{o.place}</span>
                </Link>
                <StatusTag status={o.status} />
              </div>
              <Link href={`/admin/orders/${o.id}`} tabIndex={-1} className="mt-3 block space-y-2 border-t border-line pt-3">
                {o.items.map((i) => (
                  <span key={i.id} className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image && <img src={i.image} alt="" width={56} height={42} loading="lazy" className="h-10.5 w-14 rounded-md bg-mist object-cover" />}
                    <span className="num min-w-0 flex-1 text-sm">{i.text} × {bn(i.qty)}</span>
                  </span>
                ))}
              </Link>
              {o.note && <p className="mt-2 text-sm text-warn">নোট: {o.note}</p>}
              {o.courier && <p className="mt-2 text-sm text-soft">{o.courier}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                <span className="num mr-auto text-lg font-semibold">{taka(o.due)}</span>
                <a href={`tel:${o.phone}`} className="num inline-flex h-11 items-center gap-2 rounded-lg border border-[#b9bdc4] px-3 font-medium hover:border-ink"><Phone size={18} strokeWidth={1.75} aria-hidden />{o.phone}</a>
                {o.status === "pending" && <ActionButton className={`${dark} px-4! max-sm:w-full`} run={() => changeStatus(o.id, "confirmed")}>কনফার্ম</ActionButton>}
                {o.status === "confirmed" && steadfast && <ActionButton className={`${primary} px-4! max-sm:w-full`} confirm={`${o.code} Steadfast এ বুকিং করবেন?`} run={() => sendToCourier([o.id])}>কুরিয়ারে দিন</ActionButton>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
