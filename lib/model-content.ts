import { content } from "./content/store";
import type { Kit } from "./types";

/** A model's page is for search engines when it has a product made for it, or text of its own. */
export const hasOwnContent = (modelId: string, kits: Kit[]) =>
  Boolean(content().modelContent[modelId]) || kits.some((kit) => !kit.isSample && !kit.general);

/** Services offered by quote: their category pages are indexed without a catalog product. */
export const quotedCategories = new Set(["vehicle-branding", "scooters", "e-scooters", "kids", "accessories"]);
