"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Fuel, MessageSquareText, Settings } from "lucide-react";
import { bn } from "@/lib/shop";

const LINKS = [
  ["/admin", "অর্ডার", ClipboardList],
  ["/admin/requests", "কাস্টম", MessageSquareText],
  ["/admin/products", "পণ্য", Fuel],
  ["/admin/settings", "সেটিং", Settings],
] as const;

export function AdminNav({ requests }: { requests: number }) {
  const path = usePathname();
  const on = (href: string) =>
    href === "/admin" ? path === "/admin" || path.startsWith("/admin/orders") : path.startsWith(href);
  return (
    <nav
      aria-label="অ্যাডমিন মেনু"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] text-text md:static md:gap-1 md:border-0 md:bg-transparent md:pb-0 md:text-white"
    >
      {LINKS.map(([href, label, Icon]) => (
        <Link
          key={href}
          href={href}
          aria-current={on(href) ? "page" : undefined}
          className={`flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium md:h-11 md:flex-none md:flex-row md:gap-2 md:rounded-lg md:px-4 md:text-base ${on(href) ? "text-red md:bg-white/12 md:text-white" : "text-soft md:text-white/75 md:hover:text-white"}`}
        >
          <Icon size={20} strokeWidth={1.75} aria-hidden />
          <span>
            {label}
            {href === "/admin/requests" && requests > 0 && (
              <span className="num ml-1 rounded-md bg-red px-1.5 text-white">{bn(requests)}<span className="sr-only">টি নতুন</span></span>
            )}
          </span>
        </Link>
      ))}
    </nav>
  );
}
