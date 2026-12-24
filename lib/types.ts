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

export const coverages = ["full", "partial"] as const;
export type Coverage = (typeof coverages)[number];

/** One way a kit is sold: a colour, and for some kits how much of the vehicle it covers. */
export type KitVariant = {
  color: string;
  coverage?: Coverage;
  /** "" while there is no picture. */
  image: string;
  /** Price in ILS. Omitted while unknown. */
  price?: number;
};

/** One of the two ways a factory-match set is sold. Each is a CRM product of its own. */
export type DoorOption = { id: "without" | "with"; catalogId: number; designCode: string; name: Localized; price: number };

export type Kit = {
  id: string;
  slug: string;
  categoryId: string;
  /** The product's number in the business's CRM. Designs of one product share it. */
  catalogId?: number;
  /** The models it is listed under. Empty for a product not made for a vehicle. */
  modelIds: string[];
  /** For a whole category, so no model is named as its own. */
  general?: boolean;
  /** For a whole brand: listed on its brand and category pages, not on model pages. */
  brandId?: string;
  /** A full set, a factory-match set, or anything else. Designs are those with `variants`. */
  type?: "set" | "oem" | "item";
  /** The exact versions it fits, where a model page covers more. */
  versions?: string[];
  /** It fits only some versions of its model, so a buyer says which one is theirs. */
  confirmVersion?: boolean;
  /** The model years it fits, where the product says. Otherwise the model's years count. */
  years?: [from: number, to?: number][];
  /** `catalogId`s of the products this is an optional extra for. It is also sold alone. */
  addsTo?: number[];
  /** Sold without and with door completion, in that order. The kit's own code and price are the first's. */
  doors?: DoorOption[];
  name: Localized;
  description: Localized;
  seoTitle: Localized;
  seoDescription: Localized;
  /** Unique across the catalog, e.g. "YFZ450R-14-16300". */
  designCode: string;
  /** The first is shown by default. Empty for a product without colours. */
  variants: KitVariant[];
  style?: KitStyle;
  /** The default variant's picture. Shown whole, never cropped. */
  flatImage: string;
  installedPhotos: string[];
  /** A made-up entry that stands in until the real catalog is loaded. */
  isSample: boolean;
  /** The default variant's price in ILS. Omitted while unknown. */
  price?: number;
  isCustomMade: boolean;
  isFeatured: boolean;
  /** ISO date, for "newest" sorting. */
  createdAt: string;
  materialIds: string[];
  finishIds: string[];
};
