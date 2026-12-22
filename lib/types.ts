export type Lang = "he" | "en";

/** Hebrew is required. A missing `en` makes the English page noindex. */
export type Localized = { he: string; en?: string };

export type Category = {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  seoTitle: Localized;
  seoDescription: Localized;
  /** H1 of the category page. */
  heading: Localized;
  /** Fits into brand headings ("Yamaha ATV decals"). Only for categories with models. */
  kind?: Localized;
};

export type Brand = {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  /** The Hebrew spelling people also search for. Used in text, while titles keep `name`. */
  alias?: string;
};

export type Model = {
  id: string;
  slug: string;
  brandId: string;
  categoryId: string;
  name: Localized;
  description: Localized;
  /** Ranges, only where known. Never guess: without them the site hides the year step. */
  years?: [from: number, to?: number][];
  /** Stands for a brand whose models are not listed yet. It has no page of its own. */
  wholeBrand?: boolean;
};

export type Material = { id: string; name: Localized };
export type Finish = { id: string; name: Localized };
export type KitColor = { id: string; name: Localized; hex: string };

export const styleIds = ["regular", "oem", "carbon", "special", "partial"] as const;
export type KitStyle = (typeof styleIds)[number];

export type Kit = {
  id: string;
  slug: string;
  categoryId: string;
  /** Omitted for products that are not made for a specific vehicle. */
  modelId?: string;
  name: Localized;
  description: Localized;
  seoTitle: Localized;
  seoDescription: Localized;
  /** Unique across the catalog, e.g. "YFZ450R-14-16300". */
  designCode: string;
  colorGroup?: string;
  style?: KitStyle;
  /** The flat artwork. Shown whole, never cropped. */
  flatImage: string;
  installedPhotos: string[];
  /** A made-up entry that stands in until the real catalog is loaded. */
  isSample: boolean;
  /** Price in ILS. Omitted while unknown. */
  price?: number;
  isCustomMade: boolean;
  isFeatured: boolean;
  /** ISO date, for "newest" sorting. */
  createdAt: string;
  materialIds: string[];
  finishIds: string[];
};
