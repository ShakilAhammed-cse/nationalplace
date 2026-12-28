import "server-only";
import { unstable_cache } from "next/cache";
import { desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { Product } from "@/db/schema";
import { DEFAULT_SETTINGS, type Settings } from "./shop";

/** What the public site is allowed to see about a product */
export type ShopProduct = Pick<
  Product,
  | "id" | "slug" | "name" | "brand" | "models" | "color" | "price"
  | "comparePrice" | "stock" | "description" | "images" | "isDemo"
>;

export const getShopProducts = unstable_cache(
  async (): Promise<ShopProduct[]> => {
    const db = await getDb();
    const p = schema.products;
    return db
      .select({
        id: p.id, slug: p.slug, name: p.name, brand: p.brand, models: p.models,
        color: p.color, price: p.price, comparePrice: p.comparePrice, stock: p.stock,
        description: p.description, images: p.images, isDemo: p.isDemo,
      })
      .from(p)
      .where(eq(p.isActive, true))
      .orderBy(sql`(${p.stock} > 0) desc`, desc(p.id));
  },
  ["shop-products"],
  { tags: ["products"], revalidate: 300 },
);

export async function readSettings(): Promise<Settings> {
  const db = await getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "shop"));
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

export const getSettings = unstable_cache(readSettings, ["shop-settings"], {
  tags: ["settings"],
  revalidate: 300,
});
