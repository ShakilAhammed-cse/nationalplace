import { redirect } from "next/navigation";
import { z } from "zod";
import { rememberOrder } from "@/lib/order-cookie";

/** Links saved before the token moved out of the address still work */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!z.uuid().safeParse(token).success) redirect("/track");
  await rememberOrder(token);
  redirect("/order");
}
