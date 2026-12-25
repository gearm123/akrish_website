/**
 * The /faq page: questions already asked on the category pages (data/seo-content.ts),
 * named by their category and place there, and grouped by subject.
 */
import { categoryContent } from "./seo-content";
import type { Lang } from "@/lib/types";

export const faqGroups = {
  ordering: [["electric-atvs", 0], ["atv", 0], ["atv", 3], ["electric-atvs", 2]],
  fitting: [["off-road", 0], ["motorcycles", 0], ["jet-skis", 1]],
  installation: [["motorcycles", 1], ["off-road", 1]],
  shipping: [["atv", 2], ["off-road", 3]],
  cancellation: [["off-road", 2]],
} satisfies Record<string, [string, number][]>;

export const faqFor = (lang: Lang) =>
  Object.entries(faqGroups).map(([id, refs]) => ({
    id: id as keyof typeof faqGroups,
    items: refs.map(([category, i]) => categoryContent[category as string][lang].faq[i as number]),
  }));
