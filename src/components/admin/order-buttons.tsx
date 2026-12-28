"use client";

import { changeStatus, sendToCourier } from "@/app/admin/actions";
import { taka, type Status } from "@/lib/shop";
import { ActionButton, dark, plain, primary } from "./forms";

const LABEL: Partial<Record<Status, [string, string | undefined, string]>> = {
  confirmed: ["কনফার্ম করুন", undefined, dark],
  delivered: ["ডেলিভারি হয়েছে", undefined, dark],
  pending: ["আবার নতুন করুন", undefined, plain],
  returned: ["ফেরত এসেছে", "অর্ডারটি ফেরত এসেছে? ট্যাঙ্ক আবার স্টকে যোগ হবে।", plain],
  cancelled: ["বাতিল করুন", "অর্ডারটি বাতিল করবেন? ট্যাঙ্ক আবার স্টকে যোগ হবে।", plain],
};

export function StatusButtons({ id, next }: { id: number; next: Status[] }) {
  if (!next.length) return <p className="text-soft">এই অর্ডারে আর কোনো কাজ বাকি নেই।</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {next.map((s) => {
        const [label, question, cls] = LABEL[s]!;
        return <ActionButton key={s} className={cls} confirm={question} run={() => changeStatus(id, s)}>{label}</ActionButton>;
      })}
    </div>
  );
}

export const SendButton = ({ id, code, cod }: { id: number; code: string; cod: number }) => (
  <ActionButton className={`${primary} w-full`} confirm={`${code} Steadfast এ বুকিং করবেন? কুরিয়ার ${taka(cod)} আদায় করবে।`} run={() => sendToCourier([id])}>
    Steadfast এ পাঠান
  </ActionButton>
);

export const PrintButton = () => <button className={dark} onClick={() => window.print()}>প্রিন্ট করুন</button>;
