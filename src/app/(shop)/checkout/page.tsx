import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "অর্ডার করুন", robots: { index: false } };

export default async function CheckoutPage() {
  const { homeDistrict, insideCharge, outsideCharge } = await getSettings();
  return (
    <div className="wrap pt-6 pb-12 md:pt-12 md:pb-24">
      <h1 className="display text-3xl md:text-5xl">আপনার অর্ডার</h1>
      <CheckoutForm rates={{ homeDistrict, insideCharge, outsideCharge }} />
    </div>
  );
}
