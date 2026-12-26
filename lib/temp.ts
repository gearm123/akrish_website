/** Temporary photos for the home page, written by scripts/temp-images.mjs. */
import { content } from "./content/store";
import { siteLive } from "./seo";

/** Never once live; the production build also refuses to start then (next.config.ts). */
export const tempImage = (slot: string): string | undefined => tempEntry(slot)?.src;

/** `shows` is the vehicle model actually in the photo, when it is one we name. */
export const tempEntry = (slot: string): { src: string; shows?: string } | undefined =>
  siteLive ? undefined : content().tempImages[slot];

export const tempEntries = (): { src: string; shows?: string }[] => (siteLive ? [] : Object.values(content().tempImages));
