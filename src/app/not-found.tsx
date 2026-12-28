import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-6 text-center text-white">
      <div>
        <h1 className="display text-4xl">পেজটি খুঁজে পাইনি</h1>
        <p className="mt-2 text-white/75">লিংকটি ভুল, অথবা ট্যাঙ্কটি আর বিক্রিতে নেই।</p>
        <Link href="/" className="plate mt-6 inline-flex h-13 items-center px-8 text-lg font-semibold">হোম পেজে যান</Link>
      </div>
    </main>
  );
}
