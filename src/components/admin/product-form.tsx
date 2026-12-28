"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, X } from "lucide-react";
import { addDemo, deleteProduct, removeDemo, saveProduct, type Result } from "@/app/admin/actions";
import type { Product, ProductImage } from "@/db/schema";
import { bn, BRANDS } from "@/lib/shop";
import { ActionButton, Label, Note, plain, primary } from "./forms";

export function DemoButtons({ demo, empty }: { demo: number; empty: boolean }) {
  if (!demo && !empty) return null;
  return (
    <div className="mt-4 rounded-xl bg-white p-4">
      <p>{demo ? `${bn(demo)}টি নমুনা পণ্য আছে। এদের ছবি আর দাম আসল নয়, বিক্রি শুরুর আগে মুছে দিন।` : "এখনো কোনো পণ্য নেই। নিজের ট্যাঙ্ক যোগ করুন, অথবা সাইট কেমন দেখায় বুঝতে নমুনা বসান।"}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {demo ? <ActionButton className={plain} confirm="সব নমুনা পণ্য মুছবেন?" run={removeDemo}>নমুনা মুছুন</ActionButton> : <ActionButton className={plain} run={addDemo}>নমুনা বসান</ActionButton>}
      </div>
    </div>
  );
}

/** Shrinks a phone photo to `max` px before upload, so pages stay light on mobile data */
async function shrink(file: File, max: number, quality: number): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const x = c.getContext("2d")!;
    const out = (type: string) => new Promise<Blob | null>((r) => c.toBlob(r, type, quality));
    x.drawImage(img, 0, 0, c.width, c.height);
    const webp = await out("image/webp");
    if (webp?.type === "image/webp") return webp;
    // Older iPhones cannot write WebP: use JPEG on a white ground
    x.globalCompositeOperation = "destination-over";
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    const jpg = await out("image/jpeg");
    if (!jpg) throw new Error("encode");
    return jpg;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function upload(file: File): Promise<ProductImage> {
  let form: FormData;
  try {
    form = new FormData();
    form.set("lg", await shrink(file, 1400, 0.82), "lg");
    form.set("sm", await shrink(file, 600, 0.78), "sm");
  } catch {
    throw new Error(`${file.name}: এই ছবিটি খোলা যাচ্ছে না। JPG বা PNG দিন।`);
  }
  const res = await fetch("/admin/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.lg) throw new Error(data?.error ?? "ছবি আপলোড হয়নি। আবার চেষ্টা করুন।");
  return data;
}

export function ProductEditor({ p }: { p: Product | null }) {
  const [images, setImages] = useState<ProductImage[]>(p?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [r, setR] = useState<Result>({});
  const [busy, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  async function addFiles(files: File[]) {
    setR({});
    const list = files.slice(0, 8 - images.length);
    setUploading(list.length);
    for (const f of list) {
      try {
        const im = await upload(f);
        setImages((x) => [...x, im]);
      } catch (e) {
        setR({ error: (e as Error).message });
      }
      setUploading((n) => n - 1);
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "");
    const n = (k: string) => (s(k).trim() ? Number(s(k)) : null);
    start(async () => {
      setR({});
      const res = await saveProduct({
        id: p?.id ?? null,
        name: s("name"),
        brand: s("brand"),
        models: s("models").split(/[,\n]/).map((m) => m.trim()).filter(Boolean),
        color: s("color"),
        price: n("price") ?? 0,
        comparePrice: n("comparePrice"),
        stock: n("stock") ?? 0,
        description: s("description"),
        images,
        isActive: f.get("isActive") === "on",
      });
      if (res) setR(res);
    });
  }

  const num = { type: "number", inputMode: "numeric" as const, min: 0, className: "field num" };
  return (
    <form onSubmit={submit} className="space-y-4">
      <section className="rounded-xl bg-white p-4 md:p-6">
        <h2 className="text-lg font-semibold">ছবি</h2>
        <p className="text-sm text-soft">প্রথমটা দোকানের পাতায় দেখাবে। আড়াআড়ি ছবি সবচেয়ে ভালো বসে।</p>
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((im, i) => (
            <li key={im.sm} className="relative">
              <button type="button" className="block w-full" aria-label={i ? `ছবি ${i + 1} প্রথমে আনুন` : "প্রথম ছবি"} onClick={() => setImages((x) => [x[i], ...x.filter((_, j) => j !== i)])}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.sm} alt="" className={`aspect-4/3 w-full rounded-lg bg-mist object-cover ${i ? "" : "outline-2 outline-offset-2 outline-ink"}`} />
              </button>
              <button type="button" aria-label={`ছবি ${i + 1} সরান`} onClick={() => setImages((x) => x.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 grid size-9 place-items-center rounded-full bg-ink text-white"><X size={16} aria-hidden /></button>
            </li>
          ))}
          {images.length < 8 && (
            <li>
              <button type="button" disabled={uploading > 0} onClick={() => file.current?.click()} className="grid aspect-4/3 w-full place-items-center rounded-lg border border-dashed border-[#8b8f96] text-sm text-soft hover:border-ink hover:text-text">
                <span className="grid justify-items-center gap-1"><ImagePlus size={22} strokeWidth={1.75} aria-hidden />{uploading ? "উঠছে…" : "ছবি দিন"}</span>
              </button>
              <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
            </li>
          )}
        </ul>
        {images.length > 1 && <p className="mt-3 text-sm text-soft">কোনো ছবিতে চাপ দিলে সেটা প্রথমে চলে আসবে।</p>}
      </section>

      <section className="grid gap-4 rounded-xl bg-white p-4 sm:grid-cols-2 md:p-6">
        <div className="sm:col-span-2"><Label text="পণ্যের নাম"><input name="name" required defaultValue={p?.name} className="field" placeholder="Bajaj Pulsar 150 ফুয়েল ট্যাঙ্ক" /></Label></div>
        <Label text="ব্র্যান্ড">
          <input name="brand" required list="brands" defaultValue={p?.brand} className="field" />
          <datalist id="brands">{BRANDS.map((b) => <option key={b} value={b} />)}</datalist>
        </Label>
        <Label text="রং"><input name="color" defaultValue={p?.color} className="field" placeholder="কালো" /></Label>
        <div className="sm:col-span-2"><Label text="যেসব মডেলে লাগে" hint="একাধিক হলে কমা দিয়ে লিখুন। কাস্টমার এটা দিয়েই নিজের বাইক খোঁজে।"><input name="models" required defaultValue={p?.models.join(", ")} className="field" placeholder="Pulsar 150, Pulsar 180" /></Label></div>
        <Label text="দাম (৳)"><input name="price" required {...num} defaultValue={p?.price} /></Label>
        <Label text="আগের দাম (৳)" hint="দিলে কাটা দাম দেখাবে"><input name="comparePrice" {...num} defaultValue={p?.comparePrice ?? ""} /></Label>
        <Label text="স্টকে কয়টা"><input name="stock" required {...num} defaultValue={p?.stock} /></Label>
        <label className="flex min-h-13 items-center gap-3 self-start sm:mt-7"><input type="checkbox" name="isActive" defaultChecked={p?.isActive ?? true} className="size-5 accent-ink" /><span className="font-medium">সাইটে দেখাও</span></label>
        <div className="sm:col-span-2"><Label text="বিবরণ"><textarea name="description" rows={5} defaultValue={p?.description} className="field" placeholder="ঢাকনা, চাবি বা স্টিকার সঙ্গে আছে কি না লিখুন" /></Label></div>
      </section>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy || uploading > 0} className={`${primary} max-sm:flex-1`}>{busy ? "সেভ হচ্ছে…" : "সেভ করুন"}</button>
        {p && <ActionButton className={plain} confirm={`${p.name} মুছে ফেলবেন? আগের অর্ডারে নামটা থাকবে।`} run={() => deleteProduct(p.id)}>মুছুন</ActionButton>}
      </div>
      <Note r={r} />
    </form>
  );
}
