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

/** A picture of its own: not the drawn placeholder of a sample kit. "" otherwise. */
export const realPicture = (src: string) => (src.startsWith("/images/kit-") ? "" : src);

export const hasPhoto = async (kit: Kit) => Boolean((await kitPhoto(kit)) || realPicture(kit.flatImage));

/** Products with a photo first. Otherwise the order stays. */
export async function photosFirst(kits: Kit[]): Promise<Kit[]> {
  const ranked = await Promise.all(kits.map(async (kit) => ({ kit, rank: (await hasPhoto(kit)) ? 0 : 1 })));
  return ranked.sort((a, b) => a.rank - b.rank).map(({ kit }) => kit);
}

/** A model's picture for its tile: its photo, else the first colour of a design drawn on it. */
export async function modelPicture(modelId: string): Promise<{ image: string; drawn?: boolean } | undefined> {
  const photo = modelPhoto(modelId);
  if (photo) return { image: photo };
  const kit = (await getKits({ modelId })).find((k) => k.variants.length > 1 && k.modelIds.length === 1 && k.modelIds[0] === modelId);
  const image = kit && realPicture(kit.variants[0].image);
  return image ? { image, drawn: true } : undefined;
}

/** Whether the photo is of the vehicle the kit is made for, so the model may be named beside it. */
export const showsModel = (kit: Kit, photo: StockPhoto) => kit.modelIds.length === 0 || kit.modelIds.includes(photo.shows ?? "");

/** A photo that really is of this model, for its tile and page head. */
export const modelPhoto = (modelId: string) => tempEntries().find((entry) => entry.shows === modelId)?.src;
