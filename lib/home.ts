/** Home page photos, as written by scripts/home-media.mjs. A missing photo never hides its section. */
import media from "@/data/home-media.json";
import { categories } from "@/data/categories";
import { featuredProducts } from "@/data/featured";
import { recentWork } from "@/data/recent-work";
import { brands, models } from "@/data/vehicles";
import { getKits } from "./catalog";
import { localePath, tr } from "./i18n";
import { placeholderFor, siteLive } from "./seo";
import { hasPhoto } from "./stock";
import { tempImage } from "./temp";
import type { Lang } from "./types";

type HomeMedia = {
  categories: Record<string, string>;
  work: Record<string, string>;
  custom: string | null;
  hero: HeroSlide[];
};

export type HeroSource = { mp4: string; webm: string; poster: string; width: number; height: number };
export type HeroSlide =
  | { type: "photo"; src: string }
  | { type: "video"; mirror: boolean; desktop: HeroSource; mobile: HeroSource };

export const homeMedia = media as HomeMedia;

/** A temporary stock photo is captioned with its vehicle type only: it is not that model, nor our work. */
export function getRecentWork(lang: Lang, photos: HomeMedia["work"] = homeMedia.work, temp = tempImage) {
  return recentWork.map(({ n, vehicle, category, model: slug }) => {
    const photo: string | undefined = photos[n];
    const stock = photo ? undefined : temp(`work-${n}`);
    const model = stock ? undefined : models.find((m) => m.slug === slug);
    const brand = brands.find((b) => b.id === model?.brandId);
    const path = model && brand ? `/${category}/${brand.slug}/${model.slug}` : `/${category}`;
    return {
      n,
      src: photo ?? stock ?? placeholderFor("/images/vehicle.jpg"),
      isStock: !!stock,
      isPlaceholder: !photo && !stock,
      vehicle: stock ? tr(categories.find((c) => c.id === category)!.name, lang) : vehicle,
      href: localePath(lang, path),
    };
  });
}

/**
 * The Blade and Canyon designs, then the main full sets, gathered by vehicle type. The designs'
 * pictures are demo ones, so they step aside once the site is live. `realCount` leaves them out.
 * Only products with a photo are shown.
 */
export async function getFeaturedKits() {
  const all = await getKits();
  const realCount: Record<string, number> = {};
  for (const kit of all.filter((k) => !k.isSample)) realCount[kit.categoryId] = (realCount[kit.categoryId] ?? 0) + 1;

  const designs = siteLive ? [] : all.filter((kit) => kit.isSample && kit.isFeatured);
  const sets = featuredProducts.flatMap((id) => all.find((kit) => kit.catalogId === id) ?? []);
  const picked = [...designs, ...sets];
  const photographed = await Promise.all(picked.map(hasPhoto));
  const pool = picked.filter((_, i) => photographed[i]);
  const kits = [...new Set(pool.map((kit) => kit.categoryId))].flatMap((id) => pool.filter((kit) => kit.categoryId === id).slice(0, 4));
  return { kits, realCount };
}
