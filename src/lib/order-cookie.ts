import "server-only";
import { cookies, headers } from "next/headers";

const NAME = "np-order";

/**
 * Which order this browser may see. The token opens a page with the customer's name, phone and
 * address, so it stays in a cookie: analytics tools read page addresses.
 */
export async function rememberOrder(token: string) {
  (await cookies()).set(NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (await headers()).get("x-forwarded-proto")?.split(",")[0] === "https",
    path: "/order",
    maxAge: 60 * 60 * 24 * 60,
  });
}

export const rememberedOrder = async () => (await cookies()).get(NAME)?.value;
