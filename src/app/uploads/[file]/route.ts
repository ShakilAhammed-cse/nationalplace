import { readImage } from "@/lib/storage";

/**
 * Product photos, read from Cloudflare R2 (or from this computer without R2).
 * Names are random and never reused, so the CDN and the phone keep each one for a year.
 */
export async function GET(_: Request, { params }: RouteContext<"/uploads/[file]">) {
  const { file } = await params;
  const m = /^[a-z0-9-]+\.(webp|jpg)$/.exec(file);
  if (!m) return new Response(null, { status: 404 });
  try {
    const image = await readImage(file);
    if (!image) return new Response(null, { status: 404 });
    return new Response(image, {
      headers: {
        "content-type": m[1] === "webp" ? "image/webp" : "image/jpeg",
        "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
      },
    });
  } catch (e) {
    console.error("image", e);
    return new Response(null, { status: 502, headers: { "cache-control": "no-store" } });
  }
}
