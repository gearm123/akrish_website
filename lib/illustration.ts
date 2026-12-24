/**
 * A category photo standing in for a product that has none. It is shown only where it cannot
 * pass for another vehicle than the product's, and always marked as an illustration.
 */
import { models } from "@/data/vehicles";
import { dirtBikes } from "@/data/product-models";
import { homeMedia } from "./home";
import { tempImage } from "./temp";
import type { Kit } from "./types";

/** What each temporary category photo shows. Without a model, only the brand can be told. */
const shown: Record<string, { brand: string; model?: string; dirtBike?: boolean }> = {
  "/images/temp/category-off-road.webp": { brand: "can-am", model: "maverick-r" },
  "/images/temp/category-atv.webp": { brand: "yamaha", model: "yfz-450r" },
  "/images/temp/category-jet-skis.webp": { brand: "sea-doo" },
  "/images/temp/category-motorcycles.webp": { brand: "ktm", dirtBike: true },
};

export function illustration(kit: Kit): string | undefined {
  const src = homeMedia.categories[kit.categoryId] ?? tempImage(`category-${kit.categoryId}`);
  if (!src) return undefined;
  const photo = shown[src];
  // For any vehicle of the type; a street bike product is still not shown on a dirt bike.
  if (kit.general || (!kit.brandId && kit.modelIds.length === 0)) {
    const street = kit.modelIds.length > 0 && kit.modelIds.every((id) => models.find((m) => m.id === id)?.categoryId === "motorcycles" && !dirtBikes.has(id));
    return photo?.dirtBike && street ? undefined : src;
  }
  if (!photo) return undefined;
  if (kit.brandId) return kit.brandId === photo.brand ? src : undefined;
  return kit.modelIds.every((id) => id === photo.model) ? src : undefined;
}
