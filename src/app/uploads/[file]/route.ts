import { readLocalImage } from "@/lib/storage";

/** Pictures uploaded while running without Cloudflare R2 (local use only) */
export async function GET(_: Request, { params }: RouteContext<"/uploads/[file]">) {
  const { file } = await params;
  const m = /^[a-z0-9-]+\.(webp|jpg)$/.exec(file);
  if (!m) return new Response(null, { status: 404 });
  try {
    return new Response(new Uint8Array(await readLocalImage(file)), {
      headers: {
        "content-type": m[1] === "webp" ? "image/webp" : "image/jpeg",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
