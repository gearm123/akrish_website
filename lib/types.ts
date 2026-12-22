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

export type Brand = { id: string; slug: string; name: Localized; description: Localized };

export type Model = {
  id: string;
  slug: string;
  brandId: string;
  categoryId: string;
  name: Localized;
  description: Localized;
  yearFrom: number;
  /** Omitted while the model is still sold. */
  yearTo?: number;
};

export type Material = { id: string; name: Localized };
export type Finish = { id: string; name: Localized };
export type KitColor = { id: string; name: Localized; hex: string };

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
  /** Price in ILS. */
  price: number;
  isCustomMade: boolean;
  isFeatured: boolean;
  /** ISO date, for "newest" sorting. */
  createdAt: string;
  materialIds: string[];
  finishIds: string[];
  colorIds: string[];
};
