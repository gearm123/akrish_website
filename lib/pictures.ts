/**
 * The picture of a product without a design picture of its own, the same wherever the product is
 * shown: a set takes its vehicle's photo, anything else a close crop of the part it sells, and
 * where neither exists, a drawing. The pictures come from scripts/part-pictures.mjs and
 * scripts/drawings.mjs.
 */
import photos from "@/data/part-photos.json";
import picks from "@/data/part-picks.json";
import { drawing, vehicleDrawing } from "./picture-kind";
import { illustration, realPicture } from "./stock";
import type { Kit } from "./types";

const parts: Record<string, string> = picks.items;
const partPhotos: Record<string, { src: string }> = photos;

/** A part on the one model it is made for, else on any vehicle of its type. */
function partPicture(kit: Kit): string | undefined {
  const part = parts[kit.designCode];
  if (!part) return undefined;
  const own = kit.modelIds.length === 1 && !kit.general ? partPhotos[`${kit.modelIds[0]}/${part}`] : undefined;
  return (own ?? partPhotos[`${kit.categoryId}/${part}`])?.src ?? drawing(part);
}

/** `modelId`: the model whose page it is shown on. Never empty. */
export function kitPicture(kit: Kit, modelId?: string): string {
  const own = realPicture(kit.flatImage) || realPicture(kit.variants[0]?.image ?? "");
  if (own) return own;
  // An accessory without a type names its part too.
  const part = partPicture(kit);
  if (part || kit.type === "item") return part ?? vehicleDrawing(kit.categoryId);
  return illustration(kit, modelId)?.src ?? vehicleDrawing(kit.categoryId);
}
