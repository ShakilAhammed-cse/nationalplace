import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { LoginForm } from "@/components/admin/forms";

export const metadata: Metadata = { title: "লগইন" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="on-dark grid min-h-dvh place-items-center bg-ink px-5 text-white">
      <div className="w-full max-w-sm pb-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo.webp" alt="National Palace" width={640} height={438} className="mx-auto h-36 w-auto" />
        <h1 className="sr-only">অ্যাডমিন লগইন</h1>
        <LoginForm />
      </div>
    </main>
  );
}
