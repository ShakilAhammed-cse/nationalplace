import { Catalog, Finder, type CardProduct } from "@/components/catalog";
import { HeroVideo } from "@/components/hero-video";
import { WhatsAppIcon } from "@/components/ui";
import { getSettings, getShopProducts } from "@/lib/data";
import { bn, taka, waLink } from "@/lib/shop";

const STEPS = [
  ["ট্যাঙ্ক বেছে নিন", "ব্র্যান্ড আর মডেল মিলিয়ে নিন। রং আর দাম পেজেই লেখা আছে।"],
  ["ঠিকানা দিন", "নাম, মোবাইল নম্বর আর ঠিকানা, ব্যস। আগে টাকা লাগবে না।"],
  ["আমরা ফোন করব", "মডেল আর ঠিকানা আরেকবার মিলিয়ে তারপর কুরিয়ারে দেব।"],
  ["হাতে পেয়ে টাকা দিন", "ট্যাঙ্ক দেখে নিয়ে ডেলিভারি ম্যানকে টাকা দিন।"],
];

export default async function Home() {
  const [all, s] = await Promise.all([getShopProducts(), getSettings()]);
  const products: CardProduct[] = all.map(({ images, description: _d, ...p }) => ({
    ...p,
    image: images[0] ?? null,
    hoverImage: images[1] ?? null,
  }));

  return (
    <>
      <h1 className="sr-only">National Palace, বাইকের ফুয়েল ট্যাঙ্ক</h1>
      {/* Phones and tablets: video, then finder. Desktop: side by side, so the tanks below show at once. */}
      <div className="bg-sky lg:py-8">
        <div className="lg:wrap lg:grid lg:grid-cols-[1.8fr_1fr] lg:items-center lg:gap-12">
          <HeroVideo label="সুরক্ষিত ভ্রমণ, স্টাইলিশ জীবন। হেলমেট পরা একজন রাইডার বাইকে বসে আছেন" />
          <section aria-label="আপনার বাইকের ট্যাঙ্ক খুঁজুন">
            <div className="wrap pt-5 pb-7 md:py-10 lg:p-0!">
              <h2 className="display hidden text-4xl lg:block">আপনার বাইক কোনটা?</h2>
              <p className="mt-2 mb-6 hidden text-soft lg:block">ব্র্যান্ড আর মডেল বাছুন, যে ট্যাঙ্ক লাগবে সেটাই দেখাব।</p>
              <Finder products={products.map(({ brand, models }) => ({ brand, models }))} />
            </div>
          </section>
        </div>
      </div>

      <Catalog products={products} />

      <section className="pt-6 pb-14 md:pt-12 md:pb-24">
        <div className="wrap md:grid md:grid-cols-[1fr_1.6fr] md:gap-16">
          <div>
            <h2 className="display text-3xl md:text-5xl">অর্ডার করলে যা হয়</h2>
            <p className="mt-3 text-soft">
              ডেলিভারি চার্জ {s.homeDistrict} জেলায় <b className="num font-semibold text-text">{taka(s.insideCharge)}</b>, অন্য জেলায় <b className="num font-semibold text-text">{taka(s.outsideCharge)}</b>
            </p>
          </div>
          <div className="relative mt-8 pl-7 md:mt-0 md:pl-10">
            <div className="absolute inset-y-0 left-0 w-1 rounded-full bg-[#efe5d3]" aria-hidden>
              <div className="step-fill size-full rounded-full bg-red" />
            </div>
            <ol className="space-y-8 md:space-y-10">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="flex gap-5">
                  <span className="num display w-8 shrink-0 text-3xl text-red" aria-hidden>{bn(i + 1)}</span>
                  <div>
                    <h3 className="text-lg font-semibold">{t}</h3>
                    <p className="text-soft">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {s.whatsapp && (
        <section className="wrap py-14 md:py-24">
          <div className="md:flex md:items-center md:justify-between md:gap-12">
            <div>
              <h2 className="display text-3xl md:text-5xl">কোনটা লাগবে বুঝতে পারছেন না?</h2>
              <p className="mt-3 max-w-[52ch] text-soft">
                বাইকের মডেল, সাল আর এখনকার ট্যাঙ্কের একটা ছবি WhatsApp এ পাঠান। কোন ট্যাঙ্ক বসবে, আমরা দেখে বলে দেব।
              </p>
            </div>
            <a href={waLink(s.whatsapp, "আমার বাইকের জন্য ট্যাঙ্ক লাগবে। মডেল: ")} className="mt-6 inline-flex h-13 shrink-0 items-center gap-2 rounded-lg bg-ink px-6 text-lg font-semibold text-white transition-colors hover:bg-coal md:mt-0">
              <WhatsAppIcon size={22} />ছবি পাঠান
            </a>
          </div>
        </section>
      )}
    </>
  );
}
