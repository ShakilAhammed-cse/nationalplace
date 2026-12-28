import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { taka } from "@/lib/shop";

export const metadata: Metadata = { title: "ডেলিভারি, ফেরত ও গোপনীয়তা" };

export default async function PolicyPage() {
  const s = await getSettings();
  const h = "mt-10 text-2xl font-semibold";
  return (
    <div className="wrap max-w-[720px] pt-8 pb-20 md:pt-16">
      <h1 className="display text-3xl md:text-5xl">ডেলিভারি, ফেরত ও গোপনীয়তা</h1>
      <h2 className={h}>ডেলিভারি</h2>
      <p className="num mt-2 text-soft">সারা বাংলাদেশে কুরিয়ারে পাঠাই। চার্জ {s.homeDistrict} জেলায় {taka(s.insideCharge)}, অন্য জেলায় {taka(s.outsideCharge)}। অর্ডারের পর আমরা ফোন করে মডেল ও ঠিকানা মিলিয়ে নিই, তারপর পাঠাই। টাকা দেবেন ট্যাঙ্ক হাতে পেয়ে।</p>
      <h2 className={h}>ফেরত ও বদল</h2>
      <p className="mt-2 whitespace-pre-line text-soft">{s.returnPolicy}</p>
      <h2 className={h}>আপনার তথ্য</h2>
      <p className="mt-2 text-soft">অর্ডারের সময় দেওয়া নাম, মোবাইল নম্বর আর ঠিকানা শুধু অর্ডার পৌঁছানোর কাজে লাগে। পৌঁছে দেওয়ার জন্য কুরিয়ার কোম্পানিকে এই তথ্য দিতে হয়, আর কাউকে দেওয়া হয় না। পরের বার যেন আবার লিখতে না হয়, তাই ঠিকানাটা আপনার ফোনের ব্রাউজারেও জমা থাকে।</p>
    </div>
  );
}
