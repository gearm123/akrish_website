"use client";

/** The cart in this browser, kept between visits, languages and tabs. */
import { useEffect, useState, useSyncExternalStore } from "react";
import { postJson } from "./api-client";
import { itemKey, removeItem, toItems, type CartItem } from "./cart";
import type { CartDetails } from "./cart-quote";
import type { Lang } from "./types";

const storageKey = "akrish-cart";
const changed = "akrish:cart";
export const openEvent = "akrish:cart-open";

// Also the whole store when the browser refuses storage.
let raw: string | null = null;
let items: CartItem[] = [];

function read() {
  let next = raw;
  try {
    next = window.localStorage.getItem(storageKey);
  } catch {}
  // The same array for the same text, or React would render forever.
  if (next !== raw) {
    raw = next;
    try {
      items = toItems(JSON.parse(next ?? "[]"));
    } catch {
      items = [];
    }
  }
  return items;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changed, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changed, onChange);
  };
}

export function updateCart(change: (current: CartItem[]) => CartItem[]) {
  items = change(read());
  const next = JSON.stringify(items);
  try {
    window.localStorage.setItem(storageKey, next);
    raw = next;
  } catch {}
  window.dispatchEvent(new Event(changed));
}

export const openCart = () => window.dispatchEvent(new Event(openEvent));

/** `undefined` until the browser has read it: the server cannot know the cart. */
export const useCart = () => useSyncExternalStore<CartItem[] | undefined>(subscribe, read, () => undefined);

/** Names, photos and prices for the items, asked from the server when something new shows up. */
export function useCartDetails(items: CartItem[], lang: Lang) {
  const [details, setDetails] = useState<Record<string, CartDetails>>({});
  const [failed, setFailed] = useState(false);
  const wanted = JSON.stringify(items.filter((item) => !details[itemKey(item)]).map((item) => ({ ...item, quantity: 1 })));

  useEffect(() => {
    const missing = toItems(JSON.parse(wanted));
    if (missing.length === 0 || failed) return;
    let stale = false;
    postJson<{ lines: CartDetails[] }>("/api/quote", { items: missing, language: lang }).then(
      ({ lines: found }) => {
        if (stale) return;
        const known = new Set(found.map((line) => line.key));
        // Gone from the catalog: drop it, so the count matches what is shown.
        const gone = missing.map(itemKey).filter((key) => !known.has(key));
        if (gone.length) updateCart((current) => gone.reduce(removeItem, current));
        setDetails((old) => ({ ...old, ...Object.fromEntries(found.map((line) => [line.key, line])) }));
      },
      () => {
        if (!stale) setFailed(true);
      },
    );
    return () => {
      stale = true;
    };
  }, [wanted, lang, failed]);

  return {
    details,
    ready: items.every((item) => details[itemKey(item)]),
    failed,
    retry: () => setFailed(false),
  };
}
