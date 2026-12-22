"use server";

import { itemKey, toItems, type CartItem } from "./cart";
import { getKitDetails } from "./catalog";
import { fill, getDictionary, isLang, localePath, tr } from "./i18n";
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

/**
 * The one source of cart prices: the browser sends what was chosen, never what it costs.
 * Items the catalog no longer offers are left out of the answer.
 */
export async function quoteCart(items: CartItem[], lang: Lang): Promise<CartDetails[]> {
  // Anyone can call a server function, so nothing about the arguments is assumed.
  const language: Lang = isLang(lang) ? lang : "he";
  const t = getDictionary(language);
  const lines = await Promise.all(
    toItems(items).map(async (item): Promise<CartDetails | undefined> => {
      const details = await getKitDetails(item.slug);
      if (!details || details.kit.designCode !== item.designCode || details.kit.colorGroup !== item.color) return;
      const { kit, color, materials, finishes } = details;
      const material = materials.find((m) => m.id === item.material);
      const finish = finishes.find((f) => f.id === item.finish);
      if ((materials.length > 0 && !material) || (finishes.length > 0 && !finish)) return;
      if ((!materials.length && item.material) || (!finishes.length && item.finish)) return;
      const name = tr(kit.name, language);
      return {
        key: itemKey(item),
        name,
        href: localePath(language, `/kits/${kit.slug}`),
        image: { src: kit.flatImage, alt: fill(kit.isSample ? t.kit.sampleAlt : t.kit.imageAlt, { name }) },
        options: [
          { label: t.product.designCode, value: kit.designCode },
          { label: t.product.color, value: color && tr(color.name, language) },
          { label: t.product.material, value: material && tr(material.name, language) },
          { label: t.product.finish, value: finish && tr(finish.name, language) },
        ].flatMap(({ label, value }) => (value ? [{ label, value }] : [])),
        price: kit.price,
      };
    }),
  );
  return lines.filter((line) => line !== undefined);
}
