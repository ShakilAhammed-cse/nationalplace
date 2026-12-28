import "server-only";

/** Steadfast Courier merchant API */
const base = () => process.env.STEADFAST_BASE_URL || "https://portal.packzy.com/api/v1";

export const steadfastReady = () =>
  !!process.env.STEADFAST_API_KEY && !!process.env.STEADFAST_SECRET_KEY;

export class CourierError extends Error {
  /** `unsure`: the request may have reached the courier even though no answer came back */
  constructor(message: string, readonly unsure = false) {
    super(message);
  }
}

async function call(path: string, body?: unknown): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(base() + path, {
      method: body ? "POST" : "GET",
      headers: {
        "Api-Key": process.env.STEADFAST_API_KEY!,
        "Secret-Key": process.env.STEADFAST_SECRET_KEY!,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new CourierError("Steadfast থেকে উত্তর আসেনি।", true);
  }
  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = JSON.parse(text);
  } catch {}
  if (res.status === 401 || res.status === 403)
    throw new CourierError("Steadfast API key বা secret key ঠিক নেই, অথবা অ্যাকাউন্টটি চালু নয়।");
  if (!res.ok || !data || (data.status !== undefined && Number(data.status) !== 200)) {
    const errors = data?.errors
      ? Object.values(data.errors as Record<string, unknown>).flat().join(" ")
      : "";
    const msg = errors || (typeof data?.message === "string" ? data.message : "") || `HTTP ${res.status}`;
    throw new CourierError(`Steadfast: ${msg}`, res.status >= 500 || (res.ok && !data));
  }
  return data;
}

export async function bookSteadfast(o: {
  invoice: string;
  name: string;
  phone: string;
  address: string;
  cod: number;
  note: string;
  items: string;
}) {
  const r = await call("/create_order", {
    invoice: o.invoice,
    recipient_name: o.name.slice(0, 100),
    recipient_phone: o.phone,
    recipient_address: o.address.slice(0, 250),
    cod_amount: o.cod,
    note: o.note.slice(0, 400),
    item_description: o.items.slice(0, 250),
  });
  const c = r.consignment as { consignment_id?: number; tracking_code?: string; status?: string } | undefined;
  if (!c?.consignment_id) throw new CourierError("Steadfast বুকিং নম্বর দেয়নি।", true);
  return {
    consignmentId: String(c.consignment_id),
    trackingCode: c.tracking_code ?? "",
    status: c.status ?? "in_review",
  };
}

export async function steadfastStatus(consignmentId: string) {
  const r = await call(`/status_by_cid/${encodeURIComponent(consignmentId)}`);
  return String(r.delivery_status ?? "unknown");
}

export const COURIER_STATUS: Record<string, string> = {
  in_review: "যাচাই চলছে",
  pending: "পথে আছে",
  hold: "আটকে আছে",
  delivered: "ডেলিভারি হয়েছে",
  partial_delivered: "আংশিক ডেলিভারি",
  cancelled: "বাতিল",
  delivered_approval_pending: "ডেলিভারি, অনুমোদন বাকি",
  partial_delivered_approval_pending: "আংশিক ডেলিভারি, অনুমোদন বাকি",
  cancelled_approval_pending: "বাতিল, অনুমোদন বাকি",
  unknown: "জানা যায়নি",
  unknown_approval_pending: "অনুমোদন বাকি",
};
