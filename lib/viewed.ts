import type { Localized } from "./types";

/** A product page seen in this browser. `image` is "" when the kit has no picture of its own. */
export type Viewed = { slug: string; name: Localized; image: string };

const keep = 12;

/** The stored list, without anything that does not look like an entry. */
export function toViewed(value: unknown): Viewed[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Viewed => typeof v?.slug === "string" && typeof v.name?.he === "string" && typeof v.image === "string" && (v.image === "" || v.image.startsWith("/")))
    .slice(0, keep);
}

/** Without the products that no longer exist. */
export const pruneViewed = (list: Viewed[], slugs: string[]) => list.filter((v) => slugs.includes(v.slug));

/** Newest first, each kit once. */
export const addViewed = (list: Viewed[], entry: Viewed) => [entry, ...list.filter((v) => v.slug !== entry.slug)].slice(0, keep);
