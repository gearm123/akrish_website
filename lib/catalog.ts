/**
 * The only way pages read catalog data. Everything is async so the seed files in
 * /data can be replaced by Postgres queries without touching any page.
 */
import { categories } from "@/data/categories";
import { navGroups } from "@/data/nav";
import { colors, finishes, materials, styles, twoToneColors } from "@/data/options";
import { hebrewSpellings } from "@/data/search-spellings";
import { brands, models } from "@/data/vehicles";
import { modelOfBrand } from "./hebrew";
import { hasColor } from "./variants";
import { getCrm } from "./crm";
import type { Brand, Category, Kit, Model } from "./types";

/** Kits and their prices come from the CRM; the rest is the site's own structure. */
const allKits = (): Promise<Kit[]> => getCrm().getCatalog();

type Years = NonNullable<Model["years"]>;

/** Ranges that overlap or follow on, as one. */
function joinYears(ranges: Years): Years {
  const joined: Years = [];
  for (const [from, to] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = joined[joined.length - 1];
    if (!last || (last[1] !== undefined && from > last[1] + 1)) joined.push(to === undefined ? [from] : [from, to]);
    else if (last[1] !== undefined) joined[joined.length - 1] = to === undefined ? [last[0]] : [last[0], Math.max(last[1], to)];
  }
  return joined;
}

/**
 * The models with their years, which come only from their sets and factory-match sets. One set
 * without years means the model's are not known.
 */
function datedModels(kits: Kit[]): Model[] {
  return models.map((model) => {
    const sets = kits.filter((kit) => (kit.type === "set" || kit.type === "oem") && !kit.general && kit.modelIds.includes(model.id));
    const years = sets.every((kit) => kit.years) ? joinYears(sets.flatMap((kit) => kit.years!)) : [];
    return years.length ? { ...model, years } : model;
  });
}

const modelsOf = (kit: Kit, all: Model[] = models) => all.filter((m) => kit.modelIds.includes(m.id));
/** The one model a product is made for, if it is made for one. */
const modelOf = (kit: Kit, all?: Model[]) => (!kit.general && kit.modelIds.length === 1 ? modelsOf(kit, all)[0] : undefined);
/** The brand all its models share. */
const brandOfKit = (kit: Kit) => {
  if (kit.brandId) return brands.find((b) => b.id === kit.brandId);
  const ids = new Set(modelsOf(kit).map((m) => m.brandId));
  return ids.size === 1 ? brands.find((b) => ids.has(b.id)) : undefined;
};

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
  styleId?: string;
  sort?: Sort;
};

/** Newest first; a range without an end runs to the current year. Empty while unknown. */
export function modelYears(model: Pick<Model, "years">): number[] {
  const years = (model.years ?? []).flatMap(([from, to = new Date().getFullYear()]) => Array.from({ length: to - from + 1 }, (_, i) => from + i));
  return [...new Set(years)].sort((a, b) => b - a);
}
/** The years a customer can pick for a product: its own, else those of its models. */
export function kitYears(kit: Kit, all: Model[] = []): number[] {
  if (kit.years) return modelYears(kit);
  const years = kit.general ? [] : modelsOf(kit, all).map(modelYears);
  // One model with unknown years, and the others' would wrongly narrow the choice.
  return years.every((list) => list.length) ? [...new Set(years.flat())].sort((a, b) => b - a) : [];
}
/** "2005–2009, 2011–2017", or nothing while unknown. */
export const formatYears = (model: Pick<Model, "years">, present: string) =>
  model.years?.map(([from, to]) => (from === to ? `${from}` : `${from}–${to ?? present}`)).join(", ");
/** A model named only by a number ("650") is read together with its brand. */
export const modelTitle = (brand: string, model: string) => (/^\d/.test(model) ? modelOfBrand(brand, model) : model);
/** "Sea-Doo Spark"; a model that already starts with its brand is not given it twice. */
export const vehicleName = (brand: string, model: string) => (model.startsWith(brand) ? model : `${brand} ${model}`);
export async function getColors() {
  return colors;
}
/** Everything a variant's colour can be: the single colours and the two-colour versions. */
export async function getKitColors() {
  return [...colors, ...twoToneColors];
}
export async function getStyles() {
  return styles;
}

export async function getCategories(): Promise<Category[]> {
  return categories;
}
export async function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}
/** Models that have their own page. */
export async function getModels(filter: { categoryId?: string; brandId?: string } = {}): Promise<Model[]> {
  return datedModels(await allKits()).filter(
    (m) =>
      !m.wholeBrand &&
      (!filter.categoryId || m.categoryId === filter.categoryId) &&
      (!filter.brandId || m.brandId === filter.brandId),
  );
}
/** Brands that have at least one model in the category. */
export async function getBrands(categoryId: string): Promise<Brand[]> {
  return brands.filter((b) => models.some((m) => m.brandId === b.id && m.categoryId === categoryId));
}
/** On a model's own page, a product is not dropped for a year nobody has given for that model. */
function fitsYear(kit: Kit, fits: Model[], { year, modelId }: KitFilter) {
  if (kit.years) return modelYears(kit).includes(year!);
  const years = fits.flatMap(modelYears);
  return years.length ? years.includes(year!) : Boolean(modelId);
}

export async function getKits(filter: KitFilter = {}): Promise<Kit[]> {
  const kits = await allKits();
  const dated = datedModels(kits);
  const found = kits.filter((kit) => {
    const fits = modelsOf(kit, dated).filter((m) => (!filter.brandId || m.brandId === filter.brandId) && (!filter.modelId || m.id === filter.modelId));
    return (
      (!filter.categoryId || kit.categoryId === filter.categoryId) &&
      (!filter.modelId || fits.length > 0) &&
      (!filter.brandId || fits.length > 0 || kit.brandId === filter.brandId) &&
      (!filter.featured || kit.isFeatured) &&
      (!filter.year || fitsYear(kit, fits, filter)) &&
      (!filter.colorId || kit.variants.some((v) => hasColor(v.color, filter.colorId!))) &&
      (!filter.styleId || kit.style === filter.styleId)
    );
  });
  const { sort } = filter;
  if (!sort) return found;
  // Kits without a price go last in both price orders.
  const byPrice = (a: Kit, b: Kit, direction: 1 | -1) =>
    Number(a.price === undefined) - Number(b.price === undefined) || direction * ((a.price ?? 0) - (b.price ?? 0));
  return found.sort((a, b) =>
    sort === "price-asc" ? byPrice(a, b, 1) : sort === "price-desc" ? byPrice(a, b, -1) : b.createdAt.localeCompare(a.createdAt),
  );
}
/** The designs before and after this one, among those of its model, else of its vehicle type. Wraps around. */
export async function getNeighbourKits(slug: string): Promise<{ previous: Kit; next: Kit } | undefined> {
  const kit = (await allKits()).find((k) => k.slug === slug);
  if (!kit) return undefined;
  const model = modelOf(kit);
  let list = model ? await getKits({ modelId: model.id }) : [];
  if (list.length < 2) list = await getKits({ categoryId: kit.categoryId });
  if (list.length < 2) return undefined;
  const at = list.findIndex((k) => k.id === kit.id);
  return { previous: list[(at - 1 + list.length) % list.length], next: list[(at + 1) % list.length] };
}
/** 0 a design, 1 a full set, 2 a factory-match set, 3 anything else. */
export const setRank = (kit: Kit) => (kit.variants.length ? 0 : kit.type === "set" ? 1 : kit.type === "oem" ? 2 : 3);
export const isSet = (kit: Kit) => setRank(kit) < 3;

/** Other kits for the same model first, then the same vehicle type, its menu neighbours and the rest. */
export async function getRelatedKits(slug: string, limit = 4): Promise<Kit[]> {
  const kit = (await allKits()).find((k) => k.slug === slug);
  if (!kit) return [];
  const neighbours = navGroups.find((g) => g.categoryIds.includes(kit.categoryId))?.categoryIds ?? [];
  const rank = (k: Kit) => {
    if (k.categoryId === kit.categoryId) return !k.general && k.modelIds.some((id) => kit.modelIds.includes(id)) ? 0 : 1;
    // In the menu's order, so ATVs come before kids' kits.
    const near = neighbours.indexOf(k.categoryId);
    return near < 0 ? 2 + neighbours.length : 2 + near;
  };
  const others = (await getKits({ sort: "newest" })).filter((k) => k.id !== kit.id);
  return others.sort((a, b) => rank(a) - rank(b)).slice(0, limit);
}

const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Every word of the query must appear, in either language or a design code; "mt07" finds "MT-07". */
export async function searchCatalog(query: string) {
  const kits = await allKits();
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  const matches = (...names: { he: string; en?: string }[]) => {
    const all = names.flatMap((n) => [n.he, n.en ?? ""]).join(" ");
    const spelled = Object.entries(hebrewSpellings).flatMap(([name, spellings]) => (all.includes(name) ? spellings : []));
    const text = normalize([all, ...spelled].join(" "));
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
      .filter((m) => !m.wholeBrand && matches(brandOf(m).name, m.name))
      .map((model) => ({ model, brand: brandOf(model), category: categoryOf(model) })),
    kits: kits.filter((kit) => {
      const vehicles = kit.general ? [] : modelsOf(kit).flatMap((m) => [brandOf(m).name, m.name]);
      const brand = brands.find((b) => b.id === kit.brandId);
      const versions = (kit.versions ?? []).map((version) => ({ he: version }));
      const options = (kit.doors ?? []).flatMap((o) => [o.name, { he: o.designCode }]);
      return matches(kit.name, { he: kit.designCode }, ...options, ...vehicles, ...versions, ...(brand ? [brand.name] : []));
    }),
  };
}
/** A kit with everything it belongs to and offers. */
export async function getKitDetails(slug: string) {
  const kits = await allKits();
  // A cart saved under the old addresses names a kit by its id.
  const kit = kits.find((k) => k.slug === slug) ?? kits.find((k) => k.id === slug);
  if (!kit) return undefined;
  const dated = datedModels(kits);
  const model = modelOf(kit, dated);
  return {
    kit,
    model,
    brand: brandOfKit(kit),
    /** Every model it is for, unless it is for a whole category or brand. */
    fits: kit.general ? [] : modelsOf(kit, dated).map((m) => ({ model: m, brand: brands.find((b) => b.id === m.brandId)! })),
    years: kitYears(kit, dated),
    category: categories.find((c) => c.id === kit.categoryId)!,
    materials: materials.filter((m) => kit.materialIds.includes(m.id)),
    finishes: finishes.filter((f) => kit.finishIds.includes(f.id)),
    style: styles.find((s) => s.id === kit.style),
  };
}
