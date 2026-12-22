import { absoluteUrl } from "./seo";
import type { Lang } from "./types";

export type Crumb = { name: string; path: string };

export const breadcrumbList = (lang: Lang, crumbs: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((crumb, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: crumb.name,
    item: absoluteUrl(lang, crumb.path),
  })),
});
