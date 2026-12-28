"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fuel, House, PackageSearch, ShoppingCart } from "lucide-react";
import { WhatsAppIcon } from "./ui";
import { useCart } from "./cart";
import { bn, waLink } from "@/lib/shop";

function Count({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="num absolute -top-2 -right-2.5 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-xs leading-none font-semibold text-white">
      {bn(n)}
    </span>
  );
}

export function CartButton() {
  const n = useCart().reduce((s, l) => s + l.qty, 0);
  return (
    <Link href="/checkout" aria-label={`কার্ট, ${bn(n)}টি পণ্য`} className="grid size-11 place-items-center">
      <span className="relative">
        <ShoppingCart size={24} strokeWidth={1.75} aria-hidden />
        <Count n={n} />
      </span>
    </Link>
  );
}

/** Thumb-reach navigation on phones. Pages with their own bottom action hide it. */
export function TabBar({ whatsapp }: { whatsapp: string }) {
  const path = usePathname();
  const n = useCart().reduce((s, l) => s + l.qty, 0);
  if (path.startsWith("/product/") || path.startsWith("/checkout")) return null;
  const item = "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium";
  const tone = (on: boolean) => (on ? "text-red" : "text-soft");
  return (
    <>
      <div className="h-[calc(64px+env(safe-area-inset-bottom))] bg-ink md:hidden" />
      <nav
        aria-label="নিচের মেনু"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Link href="/" aria-current={path === "/" ? "page" : undefined} className={`${item} ${tone(path === "/")}`}>
          <House size={22} strokeWidth={1.75} aria-hidden />হোম
        </Link>
        <Link href="/#tanks" className={`${item} text-soft`}>
          <Fuel size={22} strokeWidth={1.75} aria-hidden />ট্যাঙ্ক
        </Link>
        {whatsapp && (
          <a href={waLink(whatsapp)} className={`${item} text-soft`}>
            <WhatsAppIcon size={22} />WhatsApp
          </a>
        )}
        <Link href="/track" aria-current={path === "/track" ? "page" : undefined} className={`${item} ${tone(path === "/track")}`}>
          <PackageSearch size={22} strokeWidth={1.75} aria-hidden />ট্র্যাক
        </Link>
        <Link href="/checkout" className={`${item} text-soft`}>
          <span className="relative">
            <ShoppingCart size={22} strokeWidth={1.75} aria-hidden />
            <Count n={n} />
          </span>
          কার্ট
        </Link>
      </nav>
    </>
  );
}
