/** Temporary photos for the home page, written by scripts/temp-images.mjs. */
import images from "@/data/temp-images.json";
import { siteLive } from "./seo";

/** Never once live; the production build also refuses to start then (next.config.ts). */
export const tempImage = (slot: string): string | undefined =>
  siteLive ? undefined : (images as Record<string, { src: string }>)[slot]?.src;
