"use client";

import { useEffect, useRef } from "react";
import { sendGTMEvent } from "@next/third-parties/google";

export type GtmItem = { item_id: string; item_name: string; price: number; quantity: number };

/** Shop events for Google Tag Manager. Never pass a customer's name, phone or address here. */
export function track(
  event: "view_item" | "add_to_cart" | "begin_checkout" | "purchase",
  items: GtmItem[],
  extra: { transaction_id?: string; value?: number; shipping?: number } = {},
) {
  // Clears the last event's items, or GTM would merge them into this one
  sendGTMEvent({ ecommerce: null });
  sendGTMEvent({
    event,
    ecommerce: { currency: "BDT", value: items.reduce((s, i) => s + i.price * i.quantity, 0), ...extra, items },
  });
}

export function ViewItem({ item }: { item: GtmItem }) {
  const sent = useRef("");
  useEffect(() => {
    if (sent.current === item.item_id) return;
    sent.current = item.item_id;
    track("view_item", [item]);
  }, [item]);
  return null;
}
