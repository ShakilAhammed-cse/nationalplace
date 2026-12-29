import type { Metadata } from "next";
import { CustomForm } from "@/components/custom-form";

export const metadata: Metadata = {
  title: "কাস্টম অর্ডার",
  description: "আপনার বাইকের ফুয়েল ট্যাঙ্ক সাইটে না পেলে লিখে দিন। আমরা খুঁজে দাম জানাব।",
};

export default async function CustomPage({ searchParams }: PageProps<"/custom">) {
  const { bike } = await searchParams;
  return (
    <div className="wrap max-w-[560px] pt-8 pb-20 md:pt-16">
      <h1 className="display text-3xl md:text-5xl">যে ট্যাঙ্ক খুঁজছেন, লিখে দিন</h1>
      <p className="mt-2 text-soft">আমরা খুঁজে দেখে দাম জানিয়ে ফোন করব। পছন্দ হলে তবেই অর্ডার হবে।</p>
      <CustomForm bike={typeof bike === "string" ? bike.slice(0, 120) : ""} />
    </div>
  );
}
