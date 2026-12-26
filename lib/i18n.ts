import { lamed } from "./hebrew";
import type { Lang, Localized } from "./types";

export const langs: Lang[] = ["he", "en"];
export const isLang = (value: string): value is Lang => (langs as string[]).includes(value);
export const dirOf = (lang: Lang) => (lang === "he" ? "rtl" : "ltr");

/** Localized catalog text, falling back to Hebrew. */
export const tr = (value: Localized, lang: Lang) => value[lang] || value.he;
export const hasEnglish = (...values: Localized[]) => values.every((v) => Boolean(v.en));

/** "/atv" -> "/atv" (he) or "/en/atv" (en). */
export const localePath = (lang: Lang, path: string) =>
  lang === "he" ? path : path === "/" ? "/en" : `/en${path}`;

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/(ל-)?\{(\w+)\}/g, (_, to: string | undefined, key: string) => (to ? lamed(values[key] ?? "") : (values[key] ?? "")));
