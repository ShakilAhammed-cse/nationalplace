import Link from "next/link";
import { GoogleTagManager } from "@next/third-parties/google";
import { CartButton, TabBar } from "@/components/chrome";
import { WhatsAppIcon } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { SHOP, waLink } from "@/lib/shop";
import { MapPin, Phone } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const s = await getSettings();
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Live shop only: admin pages, previews and local test orders stay out of the statistics */}
      {process.env.VERCEL_ENV === "production" && <GoogleTagManager gtmId="GTM-M7SMTBJ6" />}
      <a href="#main" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:fixed">
        মূল অংশে যান
      </a>
      {s.notice && (
        <p className="on-dark bg-ink px-4 py-2 text-center text-sm text-white">{s.notice}</p>
      )}
      {/* A 1.4px red line. Browsers round a 1.4px border to 1px on most desktops, so it is 1px solid plus 1px at 40%. */}
      <header className="on-dark sticky top-0 z-30 border-b border-red bg-ink text-white shadow-[0_1px_0_rgb(217_21_30/0.4)]">
        <div className="wrap flex h-16 items-center gap-6">
          <Link href="/" aria-label={`${SHOP}, হোম পেজ`} className="mr-auto shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-sm.webp" alt={SHOP} width={300} height={205} className="h-14 w-auto" />
          </Link>
          <nav aria-label="প্রধান মেনু" className="hidden items-center gap-6 text-base md:flex">
            <Link href="/#tanks" className="py-2 text-white/80 transition-colors hover:text-white">সব ট্যাঙ্ক</Link>
            <Link href="/custom" className="py-2 text-white/80 transition-colors hover:text-white">কাস্টম অর্ডার</Link>
            <Link href="/track" className="py-2 text-white/80 transition-colors hover:text-white">অর্ডার ট্র্যাক</Link>
          </nav>
          {s.phone && (
            <a href={`tel:${s.phone}`} className="flex h-11 items-center gap-2 text-white">
              <Phone size={18} strokeWidth={1.75} aria-hidden />
              <span className="num max-[359px]:sr-only">{s.phone}</span>
            </a>
          )}
          <CartButton />
        </div>
      </header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="on-dark bg-ink text-white">
        <div className="wrap grid gap-10 pt-12 pb-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.webp" alt={`${SHOP}, Ride with Safety & Style`} width={640} height={438} loading="lazy" className="h-32 w-auto" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">যোগাযোগ</h2>
            <ul className="mt-2 text-white/75">
              {s.phone && (
                <li><a href={`tel:${s.phone}`} className="num inline-flex min-h-11 items-center gap-2 hover:text-white"><Phone size={18} strokeWidth={1.75} aria-hidden />{s.phone}</a></li>
              )}
              {s.whatsapp && (
                <li><a href={waLink(s.whatsapp)} className="inline-flex min-h-11 items-center gap-2 hover:text-white"><WhatsAppIcon size={18} />WhatsApp</a></li>
              )}
              {s.facebook && (
                <li><a href={s.facebook} className="inline-flex min-h-11 items-center hover:text-white">Facebook পেজ</a></li>
              )}
              {s.address && (
                <li className="flex items-start gap-2 py-2"><MapPin size={18} strokeWidth={1.75} className="mt-1 shrink-0" aria-hidden />{s.address}</li>
              )}
              {!s.phone && !s.whatsapp && !s.facebook && !s.address && <li className="py-2">নম্বর শিগগিরই যোগ হবে</li>}
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-semibold">সাহায্য</h2>
            <ul className="mt-2 text-white/75">
              <li><Link href="/custom" className="inline-flex min-h-11 items-center hover:text-white">কাস্টম অর্ডার</Link></li>
              <li><Link href="/track" className="inline-flex min-h-11 items-center hover:text-white">অর্ডার ট্র্যাক করুন</Link></li>
              <li><Link href="/policy" className="inline-flex min-h-11 items-center hover:text-white">ডেলিভারি, ফেরত ও গোপনীয়তা</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/12">
          <p className="wrap py-5 text-sm text-white/65">© {new Date().getFullYear()} {SHOP}</p>
        </div>
      </footer>
      <TabBar whatsapp={s.whatsapp} />
    </div>
  );
}
