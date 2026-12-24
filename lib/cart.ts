/** The cart's rules. Pure, so the browser and the tests share them. Prices are not stored. */
import { coverages, type Coverage } from "./types";

export type CartItem = {
  slug: string;
  designCode: string;
  /** The product's number in the CRM. */
  catalogId?: number;
  color?: string;
  coverage?: Coverage;
  material?: string;
  finish?: string;
  /** The model year of the customer's vehicle. */
  year?: number;
  /** The vehicle's version, where the product fits only some. */
  version?: string;
  /** Colours to change in the design, in the customer's words. */
  colorChange?: string;
  /** Logo, name or number to add. */
  lettering?: string;
  quantity: number;
};

export const maxQuantity = 99;
export const maxLines = 50;

export const maxColorChange = 200;
export const maxLettering = 100;

/** Two items with the same options are one line. The last three parts appear only when given. */
export const itemKey = (item: Omit<CartItem, "quantity">) => {
  const extra = [item.year, item.colorChange, item.lettering];
  return [item.slug, item.designCode, item.color, item.coverage, item.material, item.finish, ...(extra.some(Boolean) || item.version ? extra : []), ...(item.version ? [item.version] : [])]
    .map((part) => part ?? "")
    .join("|");
};

const clamp = (quantity: number) => Math.min(maxQuantity, Math.max(1, Math.trunc(quantity) || 1));

export function addItem(items: CartItem[], added: CartItem): CartItem[] {
  const key = itemKey(added);
  if (items.some((item) => itemKey(item) === key)) {
    return items.map((item) => (itemKey(item) === key ? { ...item, quantity: clamp(item.quantity + clamp(added.quantity)) } : item));
  }
  return items.length >= maxLines ? items : [...items, { ...added, quantity: clamp(added.quantity) }];
}

export const setQuantity = (items: CartItem[], key: string, quantity: number) =>
  items.map((item) => (itemKey(item) === key ? { ...item, quantity: clamp(quantity) } : item));

export const removeItem = (items: CartItem[], key: string) => items.filter((item) => itemKey(item) !== key);

export const countItems = (items: CartItem[]) => items.reduce((sum, item) => sum + item.quantity, 0);

/** `priceOf` returns undefined for kits sold by quote; those stay out of the subtotal. */
export function totals(items: CartItem[], priceOf: (key: string) => number | undefined) {
  let subtotal = 0;
  let priced = 0;
  let unpriced = 0;
  for (const item of items) {
    const price = priceOf(itemKey(item));
    if (price === undefined) unpriced += item.quantity;
    else {
      subtotal += price * item.quantity;
      priced += item.quantity;
    }
  }
  return { subtotal, priced, unpriced };
}

/** Whatever is in storage, or arrives at the server, may be old or edited by hand. */
export function toItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const text = (v: unknown, max = 100) => (typeof v === "string" && v.length <= max ? v.trim() || undefined : undefined);
  return value.slice(0, maxLines).reduce<CartItem[]>((items, entry) => {
    const slug = text(entry?.slug);
    const designCode = text(entry?.designCode);
    if (!slug || !designCode) return items;
    return addItem(items, {
      slug,
      designCode,
      catalogId: Number.isInteger(entry.catalogId) && entry.catalogId > 0 ? entry.catalogId : undefined,
      color: text(entry.color),
      coverage: coverages.find((c) => c === entry.coverage),
      material: text(entry.material),
      finish: text(entry.finish),
      year: Number.isInteger(entry.year) && entry.year >= 1950 && entry.year <= 2100 ? entry.year : undefined,
      version: text(entry.version, 60),
      colorChange: text(entry.colorChange, maxColorChange),
      lettering: text(entry.lettering, maxLettering),
      quantity: clamp(Number(entry.quantity)),
    });
  }, []);
}
