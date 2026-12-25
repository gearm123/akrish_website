/** Turns catalog records into the plain, localized props that components render. */
import { navGroups } from "@/data/nav";
import { getBrands, getCategories, getKitColors, getKitDetails, getModels, getRelatedKits, modelYears } from "./catalog";
import { fill, getDictionary, localePath, tr } from "./i18n";
import { formatPrice } from "./price";
import { illustration, kitPhoto, photoNote, photosFirst, realPicture, showsModel, type StockPhoto } from "./stock";
import { findVariant, hasColor, resolveColor, variantQuery } from "./variants";
import { whatsappNumber } from "@/data/site-media";
import { whatsappHref } from "./cart-message";
import type { Kit, Lang } from "./types";

export type NavModel = { name: string; href: string; years: number[] };
export type NavBrand = { name: string; href: string; models: NavModel[] };
export type NavCategory = { id: string; name: string; href: string; brands: NavBrand[] };

/** Every brand and model the business works on, whether or not it has kits yet. */
export async function getNavTree(lang: Lang): Promise<NavCategory[]> {
  const tree: NavCategory[] = [];
  for (const category of await getCategories()) {
    const brands: NavBrand[] = [];
    for (const brand of await getBrands(category.id)) {
      const models = await getModels({ categoryId: category.id, brandId: brand.id });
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

/** One colour of a kit: what its thumbnail shows and what choosing it changes. */
export type ColorOption = {
  id: string;
  name: string;
  hex: string;
  href: string;
  /** A picture of the vehicle in this colour. Without one the thumbnail is the colour itself. */
  image?: string;
  price: string;
};
export type KitCardData = {
  id: string;
  categoryId: string;
  href: string;
  name: string;
  vehicle?: string;
  /** The vehicle type, for a card that cannot name a model. */
  kind: string;
  /** Omitted for a product sold by quote, which has `quoteHref` instead. */
  price?: string;
  quoteHref?: string;
  /** The versions it fits, where its model page covers more. */
  versions?: string;
  /** A set sold without and with doors: both prices, in place of the one. */
  doors?: { label: string; price: string }[];
  badges: string[];
  colors: ColorOption[];
  /** The colour shown first. */
  color?: string;
  /** `cover` for photos; flat artwork is shown whole. */
  /** `note`: set for a photo of the vehicle without the decals, which the card says. */
  image: { src: string; alt: string; cover?: boolean; note?: string };
};

/** A kit's colours, each with its first (full) picture and price. */
export async function getColorOptions(kit: Kit, lang: Lang): Promise<ColorOption[]> {
  const t = getDictionary(lang);
  const all = await getKitColors();
  // A placeholder sample has no picture of the vehicle worth showing in a small circle.
  const pictured = !kit.isSample || kit.variants.length > 1;
  return [...new Set(kit.variants.map((v) => v.color))].flatMap((id) => {
    const color = all.find((c) => c.id === id);
    const variant = findVariant(kit.variants, id)!;
    if (!color) return [];
    return [
      {
        id,
        name: tr(color.name, lang),
        hex: color.hex,
        href: localePath(lang, `/kits/${kit.slug}${variantQuery(kit, variant)}`),
        image: pictured ? variant.image || undefined : undefined,
        price: variant.price === undefined ? t.kit.onRequest : formatPrice(variant.price, lang),
      },
    ];
  });
}

/** A WhatsApp message asking for the price of a product or for a model. */
export const quoteHref = (name: string, lang: Lang) => whatsappHref(whatsappNumber, fill(getDictionary(lang).kit.quoteMessage, { name }));

/**
 * Before launch a sample kit's card shows a temporary photo in place of its flat colour.
 * Unless the photo is of that model, the card stops naming it.
 */
export function withStockPhoto(card: KitCardData, kit: Kit, photo: StockPhoto | undefined): KitCardData {
  if (!photo) return card;
  const shown = { ...card, image: { src: photo.src, alt: "", cover: true } };
  if (showsModel(kit, photo)) return shown;
  // Sample names read "סט מדבקות X ל-model" and "X decal set for model".
  return { ...shown, name: card.name.replace(/ ל-.*$/, "").replace(/ decal set for .*$/, " decal set"), vehicle: undefined };
}

/** `exact`: the model is named around the cards, so only photos of it will do. `modelId`: whose page they are on. `color`: the one to show first. */
export async function toKitCards(kits: Kit[], lang: Lang, { exact = false, color, modelId }: { exact?: boolean; color?: string; modelId?: string } = {}): Promise<KitCardData[]> {
  const t = getDictionary(lang);
  return Promise.all(
    kits.map(async (kit) => {
      const d = (await getKitDetails(kit.slug))!;
      const name = tr(kit.name, lang);
      const colors = await getColorOptions(kit, lang);
      // A filter by one colour shows the version with that accent, else the first that has it at all.
      const asked = resolveColor(kit.variants, color);
      const shown = colors.find((c) => c.id === asked) ?? colors.find((c) => color !== undefined && hasColor(c.id, color)) ?? colors[0];
      const picture = realPicture(shown?.image ?? kit.flatImage);
      const price = shown?.price ?? (kit.price === undefined ? undefined : formatPrice(kit.price, lang));
      const card: KitCardData = {
        id: kit.id,
        categoryId: d.category.id,
        href: shown?.href ?? localePath(lang, `/kits/${kit.slug}`),
        name,
        vehicle: d.brand && !kit.general ? [tr(d.brand.name, lang), d.model && !d.model.wholeBrand ? tr(d.model.name, lang) : ""].join(" ").trim() : undefined,
        kind: tr(d.category.name, lang),
        price: kit.price === undefined ? undefined : price,
        quoteHref: kit.price === undefined ? quoteHref(name, lang) : undefined,
        versions: kit.versions?.join(" / "),
        doors: kit.doors?.map((o) => ({ label: t.product.doors[o.id], price: formatPrice(o.price, lang) })),
        badges: [...(kit.isSample ? [t.kit.sample] : []), ...(kit.isCustomMade ? [t.kit.customMade] : [])],
        colors,
        color: shown?.id,
        // "" while there is no photo, and then the card is the small one.
        image: { src: picture, alt: fill(kit.isSample ? t.kit.sampleAlt : t.kit.imageAlt, { name }) },
      };
      const stock = await kitPhoto(kit, { exact });
      const vehicle = stock ? undefined : illustration(kit, modelId);
      if (vehicle) return { ...card, image: { src: vehicle.src, alt: "", cover: true, note: photoNote(vehicle, t.kit) } };
      return withStockPhoto(card, kit, stock);
    }),
  );
}

/** A product as a compact row, addable to the cart without opening its page. */
export type ItemRow = {
  slug: string;
  designCode: string;
  catalogId?: number;
  name: string;
  href: string;
  versions?: string;
  /** The buyer's version has to be one of these. */
  confirm?: string[];
  /** Omitted for a product sold by quote, which has `quoteHref` instead. */
  price?: string;
  quoteHref?: string;
  /** Only a real photo. */
  image?: string;
  material?: string;
  finish?: string;
};

export async function toItemRows(kits: Kit[], lang: Lang): Promise<ItemRow[]> {
  return Promise.all(
    kits.map(async (kit) => {
      const name = tr(kit.name, lang);
      return {
        slug: kit.slug,
        designCode: kit.designCode,
        catalogId: kit.catalogId,
        name,
        href: localePath(lang, `/kits/${kit.slug}`),
        versions: kit.versions?.join(" / "),
        confirm: kit.confirmVersion ? kit.versions : undefined,
        price: kit.price === undefined ? undefined : formatPrice(kit.price, lang),
        quoteHref: kit.price === undefined ? quoteHref(name, lang) : undefined,
        image: (await kitPhoto(kit, { exact: true }))?.src ?? (realPicture(kit.flatImage) || undefined),
        // The product page's defaults.
        material: kit.materialIds[0],
        finish: kit.finishIds[0],
      };
    }),
  );
}

export async function getRelatedCards(slug: string, lang: Lang, count = 4): Promise<KitCardData[]> {
  return toKitCards(await photosFirst(await getRelatedKits(slug, count)), lang, { exact: true });
}
