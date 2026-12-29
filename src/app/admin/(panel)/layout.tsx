import Link from "next/link";
import { eq } from "drizzle-orm";
import { ExternalLink, LogOut } from "lucide-react";
import { AdminNav } from "@/components/admin/nav";
import { getDb, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const requests = await (await getDb()).$count(schema.customRequests, eq(schema.customRequests.status, "new"));
  return (
    <div className="min-h-dvh bg-mist pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0 print:bg-white print:pb-0">
      <header className="on-dark no-print bg-ink text-white">
        <div className="wrap flex h-14 items-center gap-2">
          <Link href="/admin" className="mr-4 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-sm.webp" alt="National Palace অ্যাডমিন" width={300} height={205} className="h-11 w-auto" />
          </Link>
          <AdminNav requests={requests} />
          <a href="/" target="_blank" className="ml-auto inline-flex h-11 items-center gap-2 px-2 text-white/80 hover:text-white"><ExternalLink size={18} strokeWidth={1.75} aria-hidden />সাইট</a>
          <form action={logout}><button aria-label="লগআউট" className="grid size-11 place-items-center text-white/80 hover:text-white"><LogOut size={18} strokeWidth={1.75} aria-hidden /></button></form>
        </div>
      </header>
      <main className="wrap pt-5 pb-10 md:pt-8 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
