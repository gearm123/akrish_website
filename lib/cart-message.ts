/** The text of a WhatsApp order enquiry. */
import { itemKey, totals, type CartItem } from "./cart";
import type { CartDetails } from "./cart-quote";
import type { Dictionary } from "@/dictionaries/he";
import { formatPrice } from "./price";
import type { Lang } from "./types";

type Labels = Pick<Dictionary["cart"], "messageIntro" | "subtotal" | "vat" | "unpricedNote"> & { onRequest: string };

export function cartMessage(items: CartItem[], details: Record<string, CartDetails>, lang: Lang, labels: Labels) {
  const lines = items.flatMap((item) => {
    const line = details[itemKey(item)];
    if (!line) return [];
    const options = line.options.map((o) => `${o.label}: ${o.value}`).join(", ");
    const price = line.price === undefined ? labels.onRequest : formatPrice(line.price * item.quantity, lang);
    return [`• ${line.name} × ${item.quantity}\n  ${options}\n  ${price}`];
  });
  const { subtotal, priced, unpriced } = totals(items, (key) => details[key]?.price);
  return [
    labels.messageIntro,
    ...lines,
    ...(priced ? [`${labels.subtotal}: ${formatPrice(subtotal, lang)} (${labels.vat})`] : []),
    ...(unpriced ? [labels.unpricedNote] : []),
  ].join("\n");
}

export const whatsappHref = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
