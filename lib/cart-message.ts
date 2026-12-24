/** The text of a WhatsApp order enquiry. */
import { itemKey, totals, type CartItem } from "./cart";
import type { CartDetails } from "./cart-quote";
import { getDictionary } from "./i18n";
import { formatPrice } from "./price";
import type { Lang } from "./types";

export function cartMessage(items: CartItem[], details: Record<string, CartDetails>, lang: Lang) {
  const t = getDictionary(lang);
  const lines = items.flatMap((item) => {
    const line = details[itemKey(item)];
    if (!line) return [];
    const options = line.options.map((o) => `${o.label}: ${o.value}`).join(", ");
    const price = line.price === undefined ? t.kit.onRequest : formatPrice(line.price * item.quantity, lang);
    return [`• ${line.name} × ${item.quantity}\n  ${options}\n  ${price}`];
  });
  const { subtotal, priced, unpriced } = totals(items, (key) => details[key]?.price);
  return [
    t.cart.messageIntro,
    ...lines,
    ...(priced ? [`${t.cart.subtotal}: ${formatPrice(subtotal, lang)} (${t.cart.vat})`] : []),
    ...(unpriced ? [t.cart.unpricedNote] : []),
  ].join("\n");
}

export const whatsappHref = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
