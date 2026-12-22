/** Turns catalog records into the plain, localized props that components render. */
import { navGroups } from "@/data/nav";
import { getBrands, getCategories, getKitDetails, getKits, getModels, modelYears } from "./catalog";
import { fill, getDictionary, localePath, tr } from "./i18n";
import { formatPrice } from "./price";
import type { Kit, Lang } from "./types";

export type NavModel = { name: string; href: string; years: number[] };
export type NavBrand = { name: string; href: string; models: NavModel[] };
export type NavCategory = { id: string; name: string; href: string; brands: NavBrand[] };

/** Only what has kits: empty categories, brands and models stay out of the menu and the finder. */
export async function getNavTree(lang: Lang): Promise<NavCategory[]> {
  const kits = await getKits();
  const stocked = new Set(kits.map((kit) => kit.modelId));
  const tree: NavCategory[] = [];
  for (const category of await getCategories()) {
    if (!kits.some((kit) => kit.categoryId === category.id)) continue;
    const brands: NavBrand[] = [];
    for (const brand of await getBrands(category.id)) {
      if ((await getKits({ categoryId: category.id, brandId: brand.id })).length === 0) continue;
      const models = (await getModels({ categoryId: category.id, brandId: brand.id })).filter((m) => stocked.has(m.id));
      brands.push({
        name: tr(brand.name, lang),
        href: localePath(lang, `/${category.slug}/${brand.slug}`),
        models: models.map((model) => ({
          name: tr(model.name, lang),
          href: localePath(lang, `/${category.slug}/${brand.slug}/${model.slug}`),
          years: modelYears(model),
        })),
      });
    }
    tree.push({ id: category.id, name: tr(category.name, lang), href: localePath(lang, `/${category.slug}`), brands });
  }
  return tree;
}

export type NavGroup = { id: string; name: string; categories: NavCategory[] };

/** The main menu: categories gathered into fewer top-level items. */
export async function getNavGroups(lang: Lang): Promise<NavGroup[]> {
  const tree = await getNavTree(lang);
  return navGroups
    .map((group) => ({
      id: group.id,
      name: tr(group.name, lang),
      categories: group.categoryIds.flatMap((id) => tree.find((c) => c.id === id) ?? []),
    }))
    .filter((group) => group.categories.length > 0);
}

export type Swatch = { name: string; hex: string };
export type KitCardData = {
  id: string;
  categoryId: string;
  href: string;
  name: string;
  vehicle?: string;
  price: string;
  badges: string[];
  color?: Swatch;
  image: { src: string; alt: string };
};

export async function toKitCards(kits: Kit[], lang: Lang): Promise<KitCardData[]> {
  const t = getDictionary(lang);
  return Promise.all(
    kits.map(async (kit) => {
      const d = (await getKitDetails(kit.slug))!;
      const name = tr(kit.name, lang);
      return {
        id: kit.id,
        categoryId: d.category.id,
        href: localePath(lang, `/kits/${kit.slug}`),
        name,
        vehicle: d.brand && d.model ? [tr(d.brand.name, lang), d.model.wholeBrand ? "" : tr(d.model.name, lang)].join(" ").trim() : undefined,
        price: kit.price === undefined ? t.kit.onRequest : formatPrice(kit.price, lang),
        badges: [...(kit.isSample ? [t.kit.sample] : []), ...(kit.isCustomMade ? [t.kit.customMade] : [])],
        color: d.color && { name: tr(d.color.name, lang), hex: d.color.hex },
        image: { src: kit.flatImage, alt: fill(kit.isSample ? t.kit.sampleAlt : t.kit.imageAlt, { name }) },
      };
    }),
  );
}
