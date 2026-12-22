/** Home page photos, as written by scripts/home-media.mjs. Anything absent is not shown. */
import media from "@/data/home-media.json";
import { recentWork } from "@/data/recent-work";
import { brands, models } from "@/data/vehicles";
import { localePath } from "./i18n";
import type { Lang } from "./types";

type HomeMedia = {
  logo: { src: string; width: number; height: number } | null;
  categories: Record<string, string>;
  work: Record<string, string>;
  tiktok: string | null;
};

export const homeMedia: HomeMedia = media;

export function getRecentWork(lang: Lang, photos: HomeMedia["work"] = homeMedia.work) {
  return recentWork.flatMap(({ n, vehicle, category, model: slug }) => {
    const src = photos[n];
    if (!src) return [];
    const model = models.find((m) => m.slug === slug);
    const brand = brands.find((b) => b.id === model?.brandId);
    const path = model && brand ? `/${category}/${brand.slug}/${model.slug}` : `/${category}`;
    return [{ src, vehicle, href: localePath(lang, path) }];
  });
}
