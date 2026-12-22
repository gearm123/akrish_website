/** Temporary photos for sample kits. One per kit, the same wherever the kit is shown. */
import { getKits } from "./catalog";
import { tempEntry } from "./temp";
import type { Kit } from "./types";

export type StockPhoto = { src: string; shows?: string };

/** Sample kits of a type take its `kit-<type>-<n>` photos in design code order. */
export async function kitPhoto(kit: Kit): Promise<StockPhoto | undefined> {
  if (!kit.isSample) return undefined;
  const samples = (await getKits({ categoryId: kit.categoryId })).filter((k) => k.isSample);
  const n = samples.map((k) => k.designCode).sort().indexOf(kit.designCode) + 1;
  return tempEntry(`kit-${kit.categoryId}-${n}`);
}

/** Whether the photo is of the vehicle the kit is made for, so the model may be named beside it. */
export const showsModel = (kit: Kit, photo: StockPhoto) => !kit.modelId || photo.shows === kit.modelId;
