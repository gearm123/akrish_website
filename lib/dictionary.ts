/** The site's wording, from the content layer. Server only: client components take labels as props. */
import { content } from "./content/store";
import type { Dictionary } from "@/dictionaries/he";
import { fill } from "./i18n";
import type { Lang } from "./types";

export const getDictionary = (lang: Lang): Dictionary => content().dictionaries[lang === "en" ? "en" : "he"];

/** "3 kits", with its own wording for one. */
export const kitCount = (count: number, lang: Lang) => {
  const t = getDictionary(lang);
  return count === 1 ? t.kitCountOne : fill(t.kitCount, { count: String(count) });
};

/** The count shown to visitors: real products only, and nothing at all for none. */
export const realKitCount = (kits: { isSample: boolean }[], lang: Lang) => {
  const count = kits.filter((kit) => !kit.isSample).length;
  return count > 0 ? kitCount(count, lang) : undefined;
};
