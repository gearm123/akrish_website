/** Turns catalog records into the plain, localized props that components render. */
import { navGroups } from "@/data/nav";
import { getBrands, getCategories, getColors, getKitDetails, getKits, getModels, modelYears } from "./catalog";
import { fill, getDictionary, localePath, tr } from "./i18n";
import { formatPrice } from "./price";
import { kitPhoto, showsModel, type StockPhoto } from "./stock";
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
/** Another colour offered for the same vehicle, or this kit's own. */
export type Sibling = Swatch & { href: string; current: boolean; image?: string };
export type KitCardData = {
  id: string;
  categoryId: string;
  href: string;
  name: string;
  vehicle?: string;
  /** The vehicle type, for a card that cannot name a model. */
  kind: string;
  price: string;
  badges: string[];
  color?: Swatch;
  colors: Sibling[];
  /** `cover` for photos; flat artwork is shown whole. */
  image: { src: string; alt: string; cover?: boolean };
};

/** One kit per colour among those for the same model (or type), this one first. */
export async function getSiblings(kit: Kit, lang: Lang, limit = 6): Promise<Sibling[]> {
  const others = await getKits(kit.modelId ? { modelId: kit.modelId } : { categoryId: kit.categoryId });
  const colors = await getColors();
  const seen = new Set<string>();
  return [kit, ...others].flatMap((k) => {
    const color = colors.find((c) => c.id === k.colorGroup);
    if (!color || seen.has(color.id) || seen.size >= limit) return [];
    seen.add(color.id);
    return [
      {
        name: tr(color.name, lang),
        hex: color.hex,
        href: localePath(lang, `/kits/${k.slug}`),
        current: k.id === kit.id,
        // Sample artwork is a flat placeholder; the colour itself says more.
        image: k.isSample ? undefined : k.flatImage,
      },
    ];
  });
}

/**
 * Before launch a sample kit's card shows a temporary photo in place of its flat colour.
 * Unless the photo is of that model, the card stops naming it.
 */
export function withStockPhoto(card: KitCardData, kit: Kit, photo: StockPhoto | undefined): KitCardData {
  if (!photo) return card;
  const shown = { ...card, image: { src: photo.src, alt: "", cover: true } };
  if (showsModel(kit, photo)) return shown;
  // Sample names read "ערכת X ל-model" and "X kit for model".
  return { ...shown, name: card.name.replace(/ ל-.*$/, "").replace(/ kit for .*$/, " kit"), vehicle: undefined };
}

export async function toKitCards(kits: Kit[], lang: Lang): Promise<KitCardData[]> {
  const t = getDictionary(lang);
  return Promise.all(
    kits.map(async (kit) => {
      const d = (await getKitDetails(kit.slug))!;
      const name = tr(kit.name, lang);
      const card: KitCardData = {
        id: kit.id,
        categoryId: d.category.id,
        href: localePath(lang, `/kits/${kit.slug}`),
        name,
        vehicle: d.brand && d.model ? [tr(d.brand.name, lang), d.model.wholeBrand ? "" : tr(d.model.name, lang)].join(" ").trim() : undefined,
        kind: tr(d.category.name, lang),
        price: kit.price === undefined ? t.kit.onRequest : formatPrice(kit.price, lang),
        badges: [...(kit.isSample ? [t.kit.sample] : []), ...(kit.isCustomMade ? [t.kit.customMade] : [])],
        color: d.color && { name: tr(d.color.name, lang), hex: d.color.hex },
        colors: await getSiblings(kit, lang),
        image: { src: kit.flatImage, alt: fill(kit.isSample ? t.kit.sampleAlt : t.kit.imageAlt, { name }) },
      };
      return withStockPhoto(card, kit, await kitPhoto(kit));
    }),
  );
}
