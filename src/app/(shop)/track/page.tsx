import type { Metadata } from "next";
import { TrackForm } from "@/components/track-form";

export const metadata: Metadata = { title: "অর্ডার ট্র্যাক" };

export default function TrackPage() {
  return (
    <div className="wrap max-w-[560px] pt-8 pb-20 md:pt-16">
      <h1 className="display text-3xl md:text-5xl">ট্যাঙ্ক কতদূর এলো</h1>
      <p className="mt-2 text-soft">অর্ডার নম্বর আর যে মোবাইল নম্বর দিয়ে অর্ডার করেছেন, দুটোই দিন।</p>
      <TrackForm />
    </div>
  );
}
