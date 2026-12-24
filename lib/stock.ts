/** Temporary photos for sample kits. One per kit, the same wherever the kit is shown. */
import { getKits } from "./catalog";
import { tempEntries, tempEntry } from "./temp";
import type { Kit } from "./types";

export type StockPhoto = { src: string; shows?: string };

/** Sample kits of a type take its `kit-<type>-<n>` photos in design code order. */
export async function kitPhoto(kit: Kit, { exact = false } = {}): Promise<StockPhoto | undefined> {
  // A kit drawn in several colours has its own pictures.
  if (!kit.isSample || kit.variants.length > 1) return undefined;
  const samples = (await getKits({ categoryId: kit.categoryId })).filter((k) => k.isSample);
  const n = samples.map((k) => k.designCode).sort().indexOf(kit.designCode) + 1;
  const photo = tempEntry(`kit-${kit.categoryId}-${n}`);
  // `exact` is for places that name the model beside the picture.
  return exact && photo && !showsModel(kit, photo) ? undefined : photo;
}

/** Whether the photo is of the vehicle the kit is made for, so the model may be named beside it. */
export const showsModel = (kit: Kit, photo: StockPhoto) => kit.modelIds.length === 0 || kit.modelIds.includes(photo.shows ?? "");

/** A photo that really is of this model, for its tile and page head. */
export const modelPhoto = (modelId: string) => tempEntries().find((entry) => entry.shows === modelId)?.src;
