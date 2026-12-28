"use client";

import { useSyncExternalStore } from "react";

export type CartLine = { id: number; qty: number };

const KEY = "np-cart";
const EMPTY: CartLine[] = [];
let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY };
const listeners = new Set<() => void>();

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw === cache.raw) return cache.lines;
  let lines: CartLine[] = EMPTY;
  try {
    const v = JSON.parse(raw ?? "[]");
    if (Array.isArray(v))
      lines = v.filter((l) => Number.isInteger(l?.id) && Number.isInteger(l?.qty) && l.qty > 0);
  } catch {}
  cache = { raw, lines };
  return lines;
}

function write(lines: CartLine[]) {
  const raw = JSON.stringify(lines);
  try {
    localStorage.setItem(KEY, raw);
  } catch {}
  cache = { raw, lines };
  listeners.forEach((f) => f());
}

function subscribe(f: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && f();
  listeners.add(f);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", onStorage);
  };
}

export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);

const noop = () => () => {};
/** False on the server and during the first paint, when the cart is not known yet */
export const useReady = () => useSyncExternalStore(noop, () => true, () => false);

export const cart = {
  add(id: number, qty: number, max: number) {
    const lines = read();
    const had = lines.find((l) => l.id === id)?.qty ?? 0;
    const line = { id, qty: Math.min(had + qty, max, 10) };
    write(had ? lines.map((l) => (l.id === id ? line : l)) : [...lines, line]);
  },
  /** Makes sure the tank is in the cart, without raising a quantity already chosen there */
  ensure(id: number, qty: number) {
    const lines = read();
    write(lines.some((l) => l.id === id) ? lines.map((l) => (l.id === id ? { id, qty } : l)) : [...lines, { id, qty }]);
  },
  set(id: number, qty: number) {
    write(qty < 1 ? read().filter((l) => l.id !== id) : read().map((l) => (l.id === id ? { id, qty } : l)));
  },
  clear() {
    write([]);
  },
};
