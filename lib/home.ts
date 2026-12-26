/** Home page photos, as written by scripts/home-media.mjs. A missing photo never hides its section. */
import { content } from "./content/store";
import type { Content } from "./content/types";
import { getKits } from "./catalog";
import { localePath, tr } from "./i18n";
import { placeholderFor, siteLive } from "./seo";
import { photosFirst } from "./stock";
import { tempImage } from "./temp";
import type { Lang } from "./types";

export type { HeroSlide, HeroSource } from "./content/types";

export const homeMedia = () => content().homeMedia;

/** A temporary stock photo is captioned with its vehicle type only: it is not that model, nor our work. */
export function getRecentWork(lang: Lang, photos: Content["homeMedia"]["work"] = homeMedia().work, temp = tempImage) {
  const { recentWork, models, brands, categories } = content();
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
 * The demo designs, then the main full sets, gathered by vehicle type. The designs'
 * pictures are demo ones, so they step aside once the site is live. `realCount` leaves them out.
 * Four to a type, those with a photo first.
 */
export async function getFeaturedKits(live = siteLive) {
  const all = await getKits();
  const realCount: Record<string, number> = {};
  for (const kit of all.filter((k) => !k.isSample)) realCount[kit.categoryId] = (realCount[kit.categoryId] ?? 0) + 1;

  const designs = live ? [] : all.filter((kit) => kit.isSample && kit.isFeatured);
  const sets = content().featuredProducts.flatMap((id) => all.find((kit) => kit.catalogId === id && !kit.isSample) ?? []);
  const pool = [...designs, ...sets];
  const tabs = [...new Set(pool.map((kit) => kit.categoryId))].map(async (id) => (await photosFirst(pool.filter((kit) => kit.categoryId === id))).slice(0, 4));
  const kits = (await Promise.all(tabs)).flat();
  return { kits, realCount };
}
