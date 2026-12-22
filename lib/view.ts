/** Turns catalog records into the plain, localized props that components render. */
import { getBrands, getCategories, getKitDetails, getModels } from "./catalog";
import { getDictionary, localePath, tr } from "./i18n";
import { formatPrice } from "./price";
import type { Kit, Lang } from "./types";

export type NavModel = { name: string; href: string; years: number[] };
export type NavBrand = { name: string; href: string; models: NavModel[] };
export type NavCategory = { id: string; name: string; href: string; brands: NavBrand[] };

export async function getNavTree(lang: Lang): Promise<NavCategory[]> {
  const currentYear = new Date().getFullYear();
  return Promise.all(
    (await getCategories()).map(async (category) => ({
      id: category.id,
      name: tr(category.name, lang),
      href: localePath(lang, `/${category.slug}`),
      brands: await Promise.all(
        (await getBrands(category.id)).map(async (brand) => ({
          name: tr(brand.name, lang),
          href: localePath(lang, `/${category.slug}/${brand.slug}`),
          models: (await getModels({ categoryId: category.id, brandId: brand.id })).map((model) => ({
            name: tr(model.name, lang),
            href: localePath(lang, `/${category.slug}/${brand.slug}/${model.slug}`),
            years: Array.from(
              { length: (model.yearTo ?? currentYear) - model.yearFrom + 1 },
              (_, i) => (model.yearTo ?? currentYear) - i,
            ),
          })),
        })),
      ),
    })),
  );
}

export type Swatch = { id: string; name: string; hex: string; image: string };
export type KitCardData = {
  id: string;
  categoryId: string;
  href: string;
  name: string;
  vehicle: string;
  price: string;
  badge?: string;
  swatches: Swatch[];
};

export const kitImage = (colorId: string) => `/images/kit-${colorId}.jpg`;

export async function toKitCards(kits: Kit[], lang: Lang): Promise<KitCardData[]> {
  const t = getDictionary(lang);
  return Promise.all(
    kits.map(async (kit) => {
      const d = (await getKitDetails(kit.slug))!;
      return {
        id: kit.id,
        categoryId: d.category.id,
        href: localePath(lang, `/kits/${kit.slug}`),
        name: tr(kit.name, lang),
        vehicle: `${tr(d.brand.name, lang)} ${tr(d.model.name, lang)}`,
        price: formatPrice(kit.price, lang),
        badge: kit.isCustomMade ? t.kit.customMade : undefined,
        swatches: d.colors.map((c) => ({ id: c.id, name: tr(c.name, lang), hex: c.hex, image: kitImage(c.id) })),
      };
    }),
  );
}
