/** Home page photos, as written by scripts/home-media.mjs. A missing photo never hides its section. */
import media from "@/data/home-media.json";
import { categories } from "@/data/categories";
import { recentWork } from "@/data/recent-work";
import { brands, models } from "@/data/vehicles";
import { getKits } from "./catalog";
import { localePath, tr } from "./i18n";
import { placeholderFor, siteLive } from "./seo";
import { tempImage } from "./temp";
import type { Lang } from "./types";

type HomeMedia = {
  logo: { src: string; width: number; height: number } | null;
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
 * Four kits per vehicle type. Real kits once there are any; before launch, samples
 * of the types that have a featured one. `realCount` counts real kits only.
 */
export async function getFeaturedKits() {
  const all = await getKits({ sort: "newest" });
  const real = all.filter((kit) => !kit.isSample);
  const realCount: Record<string, number> = {};
  for (const kit of real) realCount[kit.categoryId] = (realCount[kit.categoryId] ?? 0) + 1;

  // A product without a picture does not replace the sample cards.
  const pictured = real.filter((kit) => kit.flatImage);
  const useReal = pictured.length > 0 || siteLive;
  // Featured first, newest within each group. Before launch the two demo designs, the
  // only samples drawn in several colours, lead in design code order.
  const drawn = (kit: (typeof all)[number]) => Number(kit.variants.length > 1);
  const pool = useReal
    ? pictured
    : all
        .filter((kit) => kit.isSample)
        .sort((a, b) => drawn(b) - drawn(a) || (drawn(a) ? a.designCode.localeCompare(b.designCode) : Number(b.isFeatured) - Number(a.isFeatured)));
  const types = new Set(pool.filter((kit) => useReal || kit.isFeatured).map((kit) => kit.categoryId));
  const kits = [...types].flatMap((id) => pool.filter((kit) => kit.categoryId === id).slice(0, 4));
  return { kits, realCount };
}
