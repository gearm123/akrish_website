import { en } from "@/dictionaries/en";
import { lamed } from "./hebrew";
import { he, type Dictionary } from "@/dictionaries/he";
import type { Lang, Localized } from "./types";

/** The count shown to visitors: real products only, and nothing at all for none. */
export const realKitCount = (kits: { isSample: boolean }[], lang: Lang) => {
  const count = kits.filter((kit) => !kit.isSample).length;
  return count > 0 ? kitCount(count, lang) : undefined;
};

/** "3 kits", with its own wording for one. */
export const kitCount = (count: number, lang: Lang) => {
  const t = getDictionary(lang);
  return count === 1 ? t.kitCountOne : fill(t.kitCount, { count: String(count) });
};

export const langs: Lang[] = ["he", "en"];
export const isLang = (value: string): value is Lang => (langs as string[]).includes(value);
export const getDictionary = (lang: Lang): Dictionary => (lang === "en" ? en : he);
export const dirOf = (lang: Lang) => (lang === "he" ? "rtl" : "ltr");

/** Localized catalog text, falling back to Hebrew. */
export const tr = (value: Localized, lang: Lang) => value[lang] || value.he;
export const hasEnglish = (...values: Localized[]) => values.every((v) => Boolean(v.en));

/** "/atv" -> "/atv" (he) or "/en/atv" (en). */
export const localePath = (lang: Lang, path: string) =>
  lang === "he" ? path : path === "/" ? "/en" : `/en${path}`;

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/(ל-)?\{(\w+)\}/g, (_, to: string | undefined, key: string) => (to ? lamed(values[key] ?? "") : (values[key] ?? "")));
