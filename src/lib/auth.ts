import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "np_admin";
const DAYS = 14;

function config() {
  const password = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  // Refuse to run an open or easily guessed admin panel
  if (password.length < 10 || secret.length < 32) return null;
  return { password, secret };
}
export const authConfigured = () => config() !== null;

const sign = (value: string, key: string) => createHmac("sha256", key).update(value).digest();
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export function checkPassword(input: string) {
  const c = config();
  return !!c && same(sign(input, c.secret), sign(c.password, c.secret));
}

// Signing with the password as well means changing it signs every device out
const mac = (exp: string, c: { password: string; secret: string }) =>
  sign(`admin.${exp}`, `${c.secret}.${c.password}`);

export async function startSession() {
  const c = config();
  if (!c) throw new Error("Admin is not configured");
  const exp = String(Date.now() + DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${exp}.${mac(exp, c).toString("base64url")}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: (await headers()).get("x-forwarded-proto")?.split(",")[0] === "https",
    path: "/",
    maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const c = config();
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!c || !exp || !sig || !(Number(exp) > Date.now())) return false;
  return same(Buffer.from(sig, "base64url"), mac(exp, c));
}

/** First line of every admin page and every admin action */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
