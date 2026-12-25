/** Temporary photos for sample kits. One per kit, the same wherever the kit is shown. */
import photos from "@/data/vehicle-photos.json";
import { getKits, getModels } from "./catalog";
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

/** `similar`: the photo is of a close relative of the model, and says so where it illustrates. */
export type VehiclePhoto = { src: string; similar?: boolean };

/** An openly licensed photo of a model, or of a brand under "<category>-<brand>". Credited on /photo-credits. */
export const vehiclePhoto = (key: string): VehiclePhoto | undefined => (photos as Record<string, VehiclePhoto>)[key];

/**
 * For a full set with no picture of its own: a photo of a vehicle it is made for, shown with
 * the words that the decals are not on it. `modelId`: the model whose page it is shown on.
 */
export function illustration(kit: Kit, modelId?: string): VehiclePhoto | undefined {
  if (kit.general || kit.type === "item" || realPicture(kit.flatImage) || kit.variants.some((v) => realPicture(v.image))) return undefined;
  if (modelId) return modelPhoto(modelId);
  const found = kit.modelIds.flatMap((id) => modelPhoto(id) ?? []);
  return found.find((photo) => !photo.similar) ?? found[0];
}

/** A model's picture for its tile: its photo, else the first colour of a design drawn on it. */
export async function modelPicture(modelId: string): Promise<{ image: string; drawn?: boolean } | undefined> {
  const photo = modelPhoto(modelId)?.src;
  if (photo) return { image: photo };
  const kit = (await getKits({ modelId })).find((k) => k.variants.length > 1 && k.modelIds.length === 1 && k.modelIds[0] === modelId);
  const image = kit && realPicture(kit.variants[0].image);
  return image ? { image, drawn: true } : undefined;
}

/** A brand's tile: its own photo, else one of its models', else a design drawn on one. */
export async function brandPicture(categoryId: string, brandId: string, temp?: string): Promise<{ image: string; drawn?: boolean } | undefined> {
  const own = vehiclePhoto(`${categoryId}-${brandId}`)?.src ?? temp;
  if (own) return { image: own };
  const models = await getModels({ categoryId, brandId });
  // A brand listed without models keeps its photo under its own id.
  const whole = models.length === 0 ? vehiclePhoto(brandId)?.src : undefined;
  if (whole) return { image: whole };
  const pictures = await Promise.all(models.map((m) => modelPicture(m.id)));
  return pictures.find((p) => p && !p.drawn) ?? pictures.find(Boolean);
}

/** Whether the photo is of the vehicle the kit is made for, so the model may be named beside it. */
export const showsModel = (kit: Kit, photo: StockPhoto) => kit.modelIds.length === 0 || kit.modelIds.includes(photo.shows ?? "");

/** A photo of this model, or one marked as similar, for its tile and page head. */
export const modelPhoto = (modelId: string): VehiclePhoto | undefined => vehiclePhoto(modelId) ?? tempEntries().find((entry) => entry.shows === modelId);

/** The words shown on or under a photo that illustrates a model or a set. */
export const photoNote = (photo: VehiclePhoto, t: { vehiclePhoto: string; similarModel: string }) =>
  photo.similar ? `${t.vehiclePhoto} · ${t.similarModel}` : t.vehiclePhoto;
