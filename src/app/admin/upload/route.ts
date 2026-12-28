import { randomUUID } from "node:crypto";
import { isAdmin } from "@/lib/auth";
import { putImage } from "@/lib/storage";

const MAX = 2_000_000;

function kind(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  const s = String.fromCharCode(...b.slice(0, 12));
  if (s.startsWith("RIFF") && s.endsWith("WEBP")) return { ext: "webp", type: "image/webp" };
  return null;
}

/** Takes the two sizes the browser already made from one photo */
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: "আবার লগইন করুন" }, { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX * 2 + 10_000)
    return Response.json({ error: "ছবিটি বেশি বড়" }, { status: 413 });
  const form = await req.formData();
  const id = randomUUID();
  const out: Record<string, string> = {};
  try {
    for (const size of ["lg", "sm"] as const) {
      const f = form.get(size);
      if (!(f instanceof File) || f.size > MAX) return Response.json({ error: "ছবিটি বেশি বড়" }, { status: 413 });
      const data = new Uint8Array(await f.arrayBuffer());
      const k = kind(data);
      if (!k) return Response.json({ error: "শুধু ছবি আপলোড করা যাবে" }, { status: 415 });
      out[size] = await putImage(`${id}-${size}.${k.ext}`, data, k.type);
    }
  } catch (e) {
    console.error("upload", e);
    return Response.json({ error: "ছবি সেভ হয়নি। Cloudflare R2 সেটিং দেখুন।" }, { status: 502 });
  }
  return Response.json(out);
}
