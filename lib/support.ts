/** The pages of the "Support" menu, in its order. */
import { localePath } from "./i18n";
import { getDictionary } from "./dictionary";
import type { Lang } from "./types";

export const supportPaths = ["/contact", "/installation", "/faq", "/custom-design"];

export function supportMenu(lang: Lang) {
  const t = getDictionary(lang);
  const names = [t.support.contact.title, t.support.installation.title, t.support.faq.title, t.support.custom.title, t.terms.title];
  return { name: t.support.menu, links: [...supportPaths, "/terms"].map((path, i) => ({ name: names[i], href: localePath(lang, path) })) };
}
