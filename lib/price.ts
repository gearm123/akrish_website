import type { Lang } from "./types";

export type Currency = "ILS";
export const defaultCurrency: Currency = "ILS";

const locales: Record<Lang, string> = { he: "he-IL", en: "en-IL" };

export function formatPrice(amount: number, lang: Lang, currency: Currency = defaultCurrency) {
  return new Intl.NumberFormat(locales[lang], { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}
