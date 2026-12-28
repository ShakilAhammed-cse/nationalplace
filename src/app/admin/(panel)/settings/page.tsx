import type { Metadata } from "next";
import { Card } from "@/components/admin/bits";
import { SettingsForm } from "@/components/admin/forms";
import { requireAdmin } from "@/lib/auth";
import { steadfastReady } from "@/lib/courier";
import { readSettings } from "@/lib/data";
import { r2Config } from "@/lib/storage";

export const metadata: Metadata = { title: "সেটিং" };

export default async function SettingsPage() {
  await requireAdmin();
  const s = await readSettings();
  const links = [
    ["ডাটাবেস (Neon)", !!process.env.DATABASE_URL, "এখন এই কম্পিউটারের লোকাল ডাটাবেস চলছে"],
    ["ছবি (Cloudflare R2)", !!r2Config(), "এখন ছবি এই কম্পিউটারে জমা হচ্ছে"],
    ["কুরিয়ার (Steadfast)", steadfastReady(), "API key বসালে এক চাপে পার্সেল বুকিং হবে"],
  ] as const;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-semibold">সেটিং</h1>
      <SettingsForm s={s} />
      <Card title="সংযোগ" className="mt-5">
        <ul>
          {links.map(([name, on, hint]) => (
            <li key={name} className="flex items-start justify-between gap-4 border-t border-line py-3 first:border-0">
              <span><span className="font-medium">{name}</span>{!on && <span className="block text-sm text-soft">{hint}</span>}</span>
              <span className={`shrink-0 font-medium ${on ? "text-ok" : "text-warn"}`}>{on ? "চালু" : "বসানো নেই"}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
