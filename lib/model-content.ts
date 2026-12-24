import { modelContent } from "@/data/seo-content";
import type { Kit } from "./types";

/** A model's page is for search engines when it has a product made for it, or text of its own. */
export const hasOwnContent = (modelId: string, kits: Kit[]) =>
  Boolean(modelContent[modelId]) || kits.some((kit) => !kit.isSample && !kit.general);
