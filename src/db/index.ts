import "server-only";
import path from "node:path";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const store = globalThis as unknown as { __npDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const pool = new Pool({
      connectionString: url,
      max: 5,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
    });
    // An idle Neon connection may be closed by the server; the pool opens a new one.
    pool.on("error", (e) => console.error("Database pool:", e.message));
    return drizzle({ client: pool, schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is missing. Add the Neon connection string in Vercel.");
  }
  // On your own computer the site runs without Neon: Postgres lives in .data/db
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = path.join(process.cwd(), ".data", "db");
  mkdirSync(dir, { recursive: true });
  const db = drizzlePglite({ client: new PGlite(dir), schema });
  await migratePglite(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  const { demoProducts } = await import("@/lib/demo");
  if ((await db.$count(schema.products)) === 0 && (await db.$count(schema.orders)) === 0) {
    await db.insert(schema.products).values(demoProducts);
  }
  return db as unknown as Db;
}

export function getDb(): Promise<Db> {
  store.__npDb ??= connect().catch((e) => {
    store.__npDb = undefined;
    throw e;
  });
  return store.__npDb;
}

export { schema };
