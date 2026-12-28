import "server-only";
import { AwsClient } from "aws4fetch";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const localDir = () => path.join(process.cwd(), ".data", "uploads");

export function r2Config() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } =
    process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET)
    return null;
  return {
    client: new AwsClient({
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
      service: "s3",
      region: "auto",
    }),
    endpoint: `${process.env.R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`}/${R2_BUCKET}`,
    publicUrl: R2_PUBLIC_URL?.replace(/\/$/, ""),
  };
}

/** Saves to Cloudflare R2, or to .data/uploads on your own computer. Returns the public URL. */
export async function putImage(name: string, data: Uint8Array<ArrayBuffer>, type: string) {
  const r2 = r2Config();
  if (r2) {
    const res = await r2.client.fetch(`${r2.endpoint}/products/${name}`, {
      method: "PUT",
      body: data,
      headers: {
        "content-type": type,
        "content-length": String(data.byteLength),
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
    if (!res.ok) throw new Error(`R2 ${res.status}: ${(await res.text()).slice(0, 300)}`);
    // Without a public bucket address the site serves the picture itself, from /uploads
    return r2.publicUrl ? `${r2.publicUrl}/products/${name}` : `/uploads/${name}`;
  }
  if (process.env.VERCEL) throw new Error("Cloudflare R2 is not set up.");
  await mkdir(localDir(), { recursive: true });
  await writeFile(path.join(localDir(), name), data);
  return `/uploads/${name}`;
}

/** The picture's bytes, or null when there is no such picture */
export async function readImage(name: string): Promise<BodyInit | null> {
  const r2 = r2Config();
  if (r2) {
    const res = await r2.client.fetch(`${r2.endpoint}/products/${name}`);
    if (res.ok) return res.body;
    if (res.status !== 404) throw new Error(`R2 ${res.status}`);
  }
  if (process.env.VERCEL) return null;
  return readFile(path.join(localDir(), name)).then((b) => new Uint8Array(b), () => null);
}
