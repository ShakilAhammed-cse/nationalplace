import type { products } from "@/db/schema";

const pics = (k: string) =>
  [1, 2, 3].map((n) => ({ lg: `/demo/${k}-${n}-lg.webp`, sm: `/demo/${k}-${n}-sm.webp` }));

const row = (
  key: string,
  brand: string,
  models: string[],
  color: string,
  price: number,
  stock: number,
  comparePrice?: number,
): typeof products.$inferInsert => ({
  slug: `demo-${key}`,
  name: `${brand} ${models[0]} ফুয়েল ট্যাঙ্ক`,
  brand,
  models,
  color,
  price,
  comparePrice,
  stock,
  images: pics(key),
  isDemo: true,
  description:
    "এটি একটি নমুনা পণ্য। অ্যাডমিন প্যানেল থেকে আসল ছবি, দাম আর বিবরণ দিয়ে বদলে নিন।",
});

/** Sample catalogue: pictures are 3D renders and prices are placeholders. */
export const demoProducts = [
  row("pulsar-red", "Bajaj", ["Pulsar 150"], "লাল", 6500, 8, 7200),
  row("apache-white", "TVS", ["Apache RTR 160"], "সাদা", 7200, 5),
  row("gixxer-blue", "Suzuki", ["Gixxer 155"], "নীল", 8900, 3),
  row("splendor-black", "Hero", ["Splendor Plus"], "কালো", 5200, 12),
  row("fz-matte", "Yamaha", ["FZ-S V2"], "ম্যাট কালো", 9400, 2),
  row("hornet-orange", "Honda", ["CB Hornet 160R"], "কমলা", 8600, 4),
  row("pulsar-black", "Bajaj", ["Pulsar 150", "Pulsar 180"], "কালো", 6500, 6),
  row("discover-maroon", "Bajaj", ["Discover 125"], "মেরুন", 5400, 7, 5900),
  row("apache-grey", "TVS", ["Apache RTR 160 4V"], "ধূসর", 7800, 0),
];
