/**
 * The only way pages read catalog data. Everything is async so the seed files in
 * /data can be replaced by Postgres queries without touching any page.
 */
import { categories } from "@/data/categories";
import { kits } from "@/data/kits";
import { colors, finishes, materials } from "@/data/options";
import { brands, models } from "@/data/vehicles";
import type { Brand, Category, Kit, Model } from "./types";

export async function getCategories(): Promise<Category[]> {
  return categories;
}
export async function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}
export async function getModels(filter: { categoryId?: string; brandId?: string } = {}): Promise<Model[]> {
  return models.filter(
    (m) =>
      (!filter.categoryId || m.categoryId === filter.categoryId) &&
      (!filter.brandId || m.brandId === filter.brandId),
  );
}
/** Brands that have at least one model in the category. */
export async function getBrands(categoryId: string): Promise<Brand[]> {
  return brands.filter((b) => models.some((m) => m.brandId === b.id && m.categoryId === categoryId));
}
export async function getKits(filter: { categoryId?: string; brandId?: string; modelId?: string; featured?: boolean } = {}): Promise<Kit[]> {
  return kits.filter((kit) => {
    const model = models.find((m) => m.id === kit.modelId)!;
    return (
      (!filter.categoryId || model.categoryId === filter.categoryId) &&
      (!filter.brandId || model.brandId === filter.brandId) &&
      (!filter.modelId || model.id === filter.modelId) &&
      (!filter.featured || kit.isFeatured)
    );
  });
}
/** A kit with everything it belongs to and offers. */
export async function getKitDetails(slug: string) {
  const kit = kits.find((k) => k.slug === slug);
  if (!kit) return undefined;
  const model = models.find((m) => m.id === kit.modelId)!;
  return {
    kit,
    model,
    brand: brands.find((b) => b.id === model.brandId)!,
    category: categories.find((c) => c.id === model.categoryId)!,
    materials: materials.filter((m) => kit.materialIds.includes(m.id)),
    finishes: finishes.filter((f) => kit.finishIds.includes(f.id)),
    colors: kit.colorIds.map((id) => colors.find((c) => c.id === id)!),
  };
}
