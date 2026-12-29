import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

/*
 * Anek Bangla (SIL Open Font License), cut to the three styles the site uses.
 * The full variable font is over 500 KB; these are 55 KB (Bangla) and 18 KB (Latin) each.
 */
const latin = localFont({
  variable: "--font-latin",
  src: [
    { path: "./fonts/anek-latin-400.woff2", weight: "400" },
    { path: "./fonts/anek-latin-600.woff2", weight: "600" },
  ],
  adjustFontFallback: false,
  preload: false,
});
const bangla = localFont({
  variable: "--font-bangla",
  src: [
    { path: "./fonts/anek-bn-400.woff2", weight: "400" },
    { path: "./fonts/anek-bn-600.woff2", weight: "600" },
  ],
  adjustFontFallback: false,
});
const displayLatin = localFont({
  variable: "--font-display-latin",
  src: "./fonts/anek-latin-display.woff2",
  weight: "700",
  adjustFontFallback: false,
  preload: false,
});
const displayBangla = localFont({
  variable: "--font-display-bangla",
  src: "./fonts/anek-bn-display.woff2",
  weight: "700",
  adjustFontFallback: false,
});
const fonts = [latin, bangla, displayLatin, displayBangla].map((f) => f.variable).join(" ");

const site =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

const title = "National Palace | বাইকের ফুয়েল ট্যাঙ্ক";
const description =
  "Bajaj, TVS, Hero, Honda, Suzuki, Yamaha বাইকের ফুয়েল ট্যাঙ্ক। মডেল মিলিয়ে অর্ডার করুন, হাতে পেয়ে টাকা দিন।";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: title, template: "%s | National Palace" },
  description,
  // Proves to Google Search Console that the site is ours
  verification: { google: "taAub3MGXf8huWlgEoYcBaXsnj-SRBAEEfuqsvH0ivU" },
  openGraph: {
    title,
    description,
    siteName: "National Palace",
    locale: "bn_BD",
    type: "website",
    images: ["/brand/share.jpg"],
  },
};

export const viewport: Viewport = { themeColor: "#141414" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
