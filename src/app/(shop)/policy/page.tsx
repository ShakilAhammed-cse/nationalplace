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
      <h2 className={h}>Google Analytics</h2>
      <p className="mt-2 text-soft">কোন পেজ আর কোন ট্যাঙ্ক বেশি দেখা হয়, কয়টি অর্ডার হয়, এসব বুঝতে আমরা Google Analytics ব্যবহার করি। এর জন্য Google আপনার ব্রাউজারে কুকি রাখে, আর কোন পেজ দেখলেন ও কী ধরনের ফোন ব্যবহার করছেন তা জানতে পারে। আপনার নাম, মোবাইল নম্বর বা ঠিকানা আমরা Google কে পাঠাই না। কুকি না চাইলে ব্রাউজারের সেটিং থেকে বন্ধ করতে পারেন, অর্ডার করতে কোনো সমস্যা হবে না।</p>
    </div>
  );
}
