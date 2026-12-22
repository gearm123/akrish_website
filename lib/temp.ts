/** Temporary photos for the home page, written by scripts/temp-images.mjs. */
import images from "@/data/temp-images.json";
import { siteLive } from "./seo";

/** Never once live; the production build also refuses to start then (next.config.ts). */
export const tempImage = (slot: string): string | undefined => tempEntry(slot)?.src;

/** `shows` is the vehicle model actually in the photo, when it is one we name. */
export const tempEntry = (slot: string): { src: string; shows?: string } | undefined =>
  siteLive ? undefined : (images as Record<string, { src: string; shows?: string }>)[slot];

export const tempEntries = (): { src: string; shows?: string }[] => (siteLive ? [] : Object.values(images as Record<string, { src: string; shows?: string }>));
