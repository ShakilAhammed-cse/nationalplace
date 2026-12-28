import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "অ্যাডমিন", template: "%s | অ্যাডমিন" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
