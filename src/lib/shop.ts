export const SHOP = "National Palace";

export const BRANDS = ["Bajaj", "TVS", "Hero", "Honda", "Suzuki", "Yamaha"] as const;

export const STATUSES = {
  pending: "নতুন",
  confirmed: "কনফার্ম",
  shipped: "কুরিয়ারে",
  delivered: "ডেলিভারড",
  returned: "ফেরত",
  cancelled: "বাতিল",
} as const;
export type Status = keyof typeof STATUSES;
export const isStatus = (s: unknown): s is Status =>
  typeof s === "string" && Object.hasOwn(STATUSES, s);

/** Stock goes back on the shelf in these states. */
export const releasesStock = (s: string) => s === "cancelled" || s === "returned";

export const NEXT_STATUS: Record<Status, Status[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "pending", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  returned: [],
  cancelled: ["pending"],
};

/**
 * Amounts and counts use Bangla digits: a Latin 8 next to Bangla text reads as ৪ (four).
 * Phone numbers, order codes and bike models stay Latin.
 */
export const bn = (n: number) => n.toLocaleString("bn-BD");
export const taka = (n: number) => "৳" + bn(n);

export const toLatinDigits = (s: string) =>
  s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

/** 01XXXXXXXXX from whatever the customer typed, or null */
export function normalizePhone(raw: string): string | null {
  const d = toLatinDigits(raw).replace(/\D/g, "").replace(/^(00)?88(?=01)/, "");
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
}

export const waLink = (phone: string, text?: string) =>
  `https://wa.me/88${phone}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const dateTime = (d: Date | string) =>
  new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(d));

export type Settings = {
  phone: string;
  whatsapp: string;
  facebook: string;
  address: string;
  notice: string;
  homeDistrict: string;
  insideCharge: number;
  outsideCharge: number;
  returnPolicy: string;
};

export const DEFAULT_SETTINGS: Settings = {
  phone: "",
  whatsapp: "",
  facebook: "",
  address: "",
  notice: "",
  homeDistrict: "ঢাকা",
  insideCharge: 100,
  outsideCharge: 180,
  returnPolicy:
    "ডেলিভারি ম্যান সামনে থাকতেই ট্যাঙ্ক খুলে দেখে নিন। মডেল, রং বা কোনো দাগ নিয়ে সমস্যা থাকলে তখনই আমাদের জানান।",
};

export const chargeFor = (
  s: Pick<Settings, "homeDistrict" | "insideCharge" | "outsideCharge">,
  district: string,
) => (district === s.homeDistrict ? s.insideCharge : s.outsideCharge);

export const DISTRICTS =
  "ঢাকা,গাজীপুর,নারায়ণগঞ্জ,নরসিংদী,মানিকগঞ্জ,মুন্সীগঞ্জ,টাঙ্গাইল,কিশোরগঞ্জ,ফরিদপুর,গোপালগঞ্জ,মাদারীপুর,শরীয়তপুর,রাজবাড়ী,চট্টগ্রাম,কক্সবাজার,কুমিল্লা,ব্রাহ্মণবাড়িয়া,চাঁদপুর,ফেনী,নোয়াখালী,লক্ষ্মীপুর,খাগড়াছড়ি,রাঙ্গামাটি,বান্দরবান,খুলনা,যশোর,সাতক্ষীরা,বাগেরহাট,ঝিনাইদহ,মাগুরা,নড়াইল,কুষ্টিয়া,চুয়াডাঙ্গা,মেহেরপুর,রাজশাহী,বগুড়া,পাবনা,সিরাজগঞ্জ,নাটোর,নওগাঁ,চাঁপাইনবাবগঞ্জ,জয়পুরহাট,রংপুর,দিনাজপুর,গাইবান্ধা,কুড়িগ্রাম,লালমনিরহাট,নীলফামারী,ঠাকুরগাঁও,পঞ্চগড়,বরিশাল,পটুয়াখালী,ভোলা,পিরোজপুর,ঝালকাঠি,বরগুনা,সিলেট,মৌলভীবাজার,হবিগঞ্জ,সুনামগঞ্জ,ময়মনসিংহ,জামালপুর,নেত্রকোনা,শেরপুর".split(
    ",",
  );
