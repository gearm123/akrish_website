import type { Kit, Lang } from "./types";

/** Where a page text names a catalog value: {price:5}, {years:50}, {from:52}. */
export const placeholders = /\{(price|years|from):(\d+)\}/g;

/** What a placeholder stands for, or nothing when the catalog no longer has it. */
export function catalogValue(kind: string, id: number, kits: Kit[], lang: Lang): string | undefined {
  const sold = kits.flatMap((kit) => [kit, ...(kit.doors ?? [])]).find((item) => item.catalogId === id);
  if (kind === "price") return sold?.price === undefined ? undefined : `${sold.price} ${lang === "he" ? "₪" : "ILS"}`;
  const [from, to] = (sold && "years" in sold ? sold.years?.[0] : undefined) ?? [];
  if (from === undefined) return undefined;
  if (kind === "from") return `${from}`;
  // An open range is written with {from:N}.
  return to === undefined ? undefined : from === to ? `${from}` : `${from}–${to}`;
}

export const fillValues = (text: string, kits: Kit[], lang: Lang) =>
  text.replace(placeholders, (_, kind: string, id: string) => catalogValue(kind, Number(id), kits, lang) ?? (lang === "he" ? "(לפי הצעה)" : "(on request)"));
