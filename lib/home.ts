/** Home page photos, as written by scripts/home-media.mjs. A missing photo never hides its section. */
import media from "@/data/home-media.json";
import { recentWork } from "@/data/recent-work";
import { brands, models } from "@/data/vehicles";
import { localePath } from "./i18n";
import { placeholderFor } from "./seo";
import type { Lang } from "./types";

type HomeMedia = {
  logo: { src: string; width: number; height: number } | null;
  categories: Record<string, string>;
  work: Record<string, string>;
  custom: string | null;
  threeD: string | null;
  hero: HeroSlide[];
};

export type HeroSource = { mp4: string; webm: string; poster: string; width: number; height: number };
export type HeroSlide =
  | { type: "photo"; src: string }
  | { type: "video"; mirror: boolean; desktop: HeroSource; mobile: HeroSource };

export const homeMedia = media as HomeMedia;

export function getRecentWork(lang: Lang, photos: HomeMedia["work"] = homeMedia.work) {
  return recentWork.map(({ n, vehicle, category, model: slug }) => {
    const model = models.find((m) => m.slug === slug);
    const brand = brands.find((b) => b.id === model?.brandId);
    const path = model && brand ? `/${category}/${brand.slug}/${model.slug}` : `/${category}`;
    const photo: string | undefined = photos[n];
    return { src: photo ?? placeholderFor("/images/vehicle.jpg"), isPlaceholder: !photo, vehicle, href: localePath(lang, path) };
  });
}
