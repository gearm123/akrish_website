/** The /faq page: questions of the category pages, grouped by subject. */
import { content } from "./content/store";
import type { Lang } from "./types";

export const faqFor = (lang: Lang) =>
  content().faqPage.map(({ id, items }) => ({
    id: id as keyof ReturnType<typeof content>["dictionaries"]["he"]["support"]["faq"]["groups"],
    items: items.map(([category, i]) => content().categoryContent[category][lang].faq[i]),
  }));
