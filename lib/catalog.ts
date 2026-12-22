/**
 * The only way pages read catalog data. Everything is async so the seed files in
 * /data can be replaced by Postgres queries without touching any page.
 */
import { categories } from "@/data/categories";
import { kits } from "@/data/kits";
import { colors, finishes, materials } from "@/data/options";
import { brands, models } from "@/data/vehicles";
import type { Brand, Category, Kit, Model } from "./types";

export const sorts = ["newest", "price-asc", "price-desc"] as const;
export type Sort = (typeof sorts)[number];
export type KitFilter = {
  categoryId?: string;
  brandId?: string;
  modelId?: string;
  featured?: boolean;
  /** A model year the kit has to fit. */
  year?: number;
  colorId?: string;
  sort?: Sort;
};

/** Newest first; a model that is still sold runs to the current year. */
export function modelYears(model: Model): number[] {
  const last = model.yearTo ?? new Date().getFullYear();
  return Array.from({ length: last - model.yearFrom + 1 }, (_, i) => last - i);
}
export async function getColors() {
  return colors;
}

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
export async function getKits(filter: KitFilter = {}): Promise<Kit[]> {
  const found = kits.filter((kit) => {
    const model = models.find((m) => m.id === kit.modelId)!;
    return (
      (!filter.categoryId || model.categoryId === filter.categoryId) &&
      (!filter.brandId || model.brandId === filter.brandId) &&
      (!filter.modelId || model.id === filter.modelId) &&
      (!filter.featured || kit.isFeatured) &&
      (!filter.year || modelYears(model).includes(filter.year)) &&
      (!filter.colorId || kit.colorIds.includes(filter.colorId))
    );
  });
  const { sort } = filter;
  if (!sort) return found;
  return found.sort((a, b) =>
    sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : b.createdAt.localeCompare(a.createdAt),
  );
}
/** Other kits for the same model first, then the same vehicle type. */
export async function getRelatedKits(slug: string, limit = 4): Promise<Kit[]> {
  const kit = kits.find((k) => k.slug === slug);
  if (!kit) return [];
  const { categoryId } = models.find((m) => m.id === kit.modelId)!;
  const inCategory = (await getKits({ categoryId, sort: "newest" })).filter((k) => k.id !== kit.id);
  return inCategory.sort((a, b) => Number(b.modelId === kit.modelId) - Number(a.modelId === kit.modelId)).slice(0, limit);
}

const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Every word of the query must appear, in either language; "mt07" finds "MT-07". */
export async function searchCatalog(query: string) {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  const matches = (...names: { he: string; en?: string }[]) => {
    const text = normalize(names.flatMap((n) => [n.he, n.en ?? ""]).join(" "));
    return words.length > 0 && words.every((word) => text.includes(word));
  };
  const brandOf = (m: Model) => brands.find((b) => b.id === m.brandId)!;
  const categoryOf = (m: Model) => categories.find((c) => c.id === m.categoryId)!;
  return {
    brands: categories.flatMap((category) =>
      brands
        .filter((b) => models.some((m) => m.brandId === b.id && m.categoryId === category.id) && matches(b.name))
        .map((brand) => ({ brand, category })),
    ),
    models: models
      .filter((m) => matches(brandOf(m).name, m.name))
      .map((model) => ({ model, brand: brandOf(model), category: categoryOf(model) })),
    kits: kits.filter((kit) => {
      const model = models.find((m) => m.id === kit.modelId)!;
      return matches(kit.name, brandOf(model).name, model.name);
    }),
  };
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
