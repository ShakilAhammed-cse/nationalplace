import "server-only";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/** Counts one hit. False when `key` has gone over `max` within the window. */
export async function allow(key: string, max: number, minutes: number) {
  const db = await getDb();
  const t = schema.rateLimits;
  const reset = sql`now() + make_interval(mins => ${minutes})`;
  const [row] = await db
    .insert(t)
    .values({ key, count: 1, resetAt: reset })
    .onConflictDoUpdate({
      target: t.key,
      set: {
        count: sql`case when ${t.resetAt} < now() then 1 else ${t.count} + 1 end`,
        resetAt: sql`case when ${t.resetAt} < now() then excluded.reset_at else ${t.resetAt} end`,
      },
    })
    .returning({ count: t.count });
  return row.count <= max;
}
