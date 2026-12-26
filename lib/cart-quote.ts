/** Turns what a visitor chose into names, photos and CRM prices. Server only. */
import { itemKey, toItems, type CartItem } from "./cart";
import { getKitColors, getKitDetails } from "./catalog";
import { getCrm } from "./crm";
import { content } from "./content/store";
import { pictureWith } from "./demo-pictures";
import { fill, localePath, tr } from "./i18n";
import { getDictionary } from "./dictionary";
import { kitPicture } from "./pictures";
import { kitPhoto } from "./stock";
import { doorQuery, matchVariant, soldAs, variantQuery } from "./variants";
import type { Lang } from "./types";

export type CartDetails = {
  key: string;
  name: string;
  href: string;
  image: { src: string; alt: string };
  options: { label: string; value: string }[];
  /** ILS per unit. Omitted for kits sold by quote. */
  price?: number;
};

/** The item with its catalog records, or nothing if the catalog no longer offers it so. */
export async function resolveItem(item: CartItem) {
  const details = await getKitDetails(item.slug);
  const sold = details && soldAs(details.kit, item.designCode);
  if (!details || !sold) return;
  if (item.catalogId && item.catalogId !== sold.catalogId) return;
  const variant = matchVariant(details.kit.variants, item.color, item.coverage);
  if (details.kit.variants.length ? !variant : item.color || item.coverage) return;
  const colors = await getKitColors();
  const material = details.materials.find((m) => m.id === item.material);
  const finish = details.finishes.find((f) => f.id === item.finish);
  if (details.materials.length ? !material : item.material) return;
  if (details.finishes.length ? !finish : item.finish) return;
  // A year is optional, but has to be one the vehicle was sold in.
  if (item.year && !details.years.includes(item.year)) return;
  // A product sold by quote is asked about, never added to a cart.
  if ((variant ? variant.price : sold.price) === undefined) return;
  if (details.kit.confirmVersion ? !details.kit.versions?.includes(item.version ?? "") : item.version) return;
  const color = colors.find((c) => c.id === variant?.color);
  return { ...details, sold, variant, color, chosenMaterial: material, chosenFinish: finish };
}

/** The browser sends what was chosen, never what it costs. */
export async function quoteCart(items: CartItem[], lang: Lang): Promise<CartDetails[]> {
  const t = getDictionary(lang);
  const chosen = toItems(items);
  if (chosen.length === 0) return [];
  const quote = await getCrm().getPriceQuote(chosen);
  const lines = await Promise.all(
    chosen.map(async (item): Promise<CartDetails | undefined> => {
      const found = await resolveItem(item);
      const key = itemKey(item);
      const quoted = quote.lines.find((line) => line.key === key);
      if (!found || !quoted) return;
      const { kit, sold, variant, color, chosenMaterial, chosenFinish } = found;
      const name = tr(sold.name, lang);
      const photo = await kitPhoto(kit, { exact: true });
      return {
        key,
        name,
        href: localePath(lang, `/kits/${kit.slug}${variantQuery(kit, variant) || doorQuery(sold.door)}`),
        image: { src: photo?.src ?? (pictureWith(content().demoRenders[kit.designCode]?.doorsAddOn, variant?.image ?? kit.flatImage, chosen.map((c) => c.catalogId)) || kitPicture(kit)), alt: fill(kit.isSample ? t.kit.sampleAlt : t.kit.imageAlt, { name }) },
        options: [
          { label: t.product.designCode, value: sold.designCode },
          { label: t.product.doors.legend, value: sold.door && t.product.doors[sold.door] },
          { label: t.product.color, value: color && tr(color.name, lang) },
          { label: t.product.coverage, value: variant?.coverage && t.product.coverages[variant.coverage] },
          { label: t.product.material, value: chosenMaterial && tr(chosenMaterial.name, lang) },
          { label: t.product.finish, value: chosenFinish && tr(chosenFinish.name, lang) },
          { label: t.filters.year, value: item.year && String(item.year) },
          { label: t.product.version, value: item.version },
          { label: t.product.colorChange, value: item.colorChange },
          { label: t.product.lettering, value: item.lettering },
        ].flatMap(({ label, value }) => (value ? [{ label, value }] : [])),
        price: quoted.price?.unitPrice,
      };
    }),
  );
  return lines.filter((line) => line !== undefined);
}
