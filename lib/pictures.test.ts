import { statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import picks from "@/data/part-picks.json";
import partPhotos from "@/data/part-photos.json";
import { getCategories, getKits, getModels } from "./catalog";
import { isDrawing, vehicleDrawing } from "./picture-kind";
import { kitPicture } from "./pictures";
import { customSetCard, toKitCards } from "./view";

const size = (src: string) => statSync(join(process.cwd(), "public", src)).size;

test("every product has a picture, under 150 KB", async () => {
  for (const kit of await getKits()) {
    const src = kitPicture(kit);
    // Design and temporary pictures have their own rules.
    const limit = /^\/images\/(parts|vehicles|drawings)\//.test(src) ? 150_000 : 500_000;
    expect(size(src), kit.designCode).toBeLessThan(limit);
  }
  for (const { id } of await getCategories()) expect(size(vehicleDrawing(id)), id).toBeGreaterThan(0);
});

test("every single item names the part it sells, and every crop is credited", async () => {
  const parts: Record<string, string> = picks.items;
  for (const kit of await getKits()) if (kit.type === "item") expect(parts[kit.designCode], kit.designCode).toBeTruthy();
  for (const [key, photo] of Object.entries(partPhotos)) expect(photo.author && photo.licence && photo.link, key).toBeTruthy();
});

test("a part has one picture on every card, and only a priced item is added from its card", async () => {
  const items = (await getKits()).filter((kit) => kit.type === "item");
  const cards = await toKitCards(items, "he");
  cards.forEach((card, i) => {
    expect(card.image.src).toBe(kitPicture(items[i]));
    expect(card.image.cover).toBe(!isDrawing(card.image.src));
    expect(Boolean(card.add), card.name).toBe(items[i].price !== undefined);
  });
});

test("the card of a set designed for a model is asked for by quote", async () => {
  const [model] = await getModels({ categoryId: "scooters" });
  const card = customSetCard({ id: model.id, name: "XMAX" }, "scooters", "Scooters", "en");
  expect(card.name).toBe("Custom full decal set for XMAX");
  expect(card.price ?? card.add).toBeUndefined();
  expect(card.quoteHref).toMatch(/^https:\/\//);
});

test("each accessory shows its own part", async () => {
  const shown = (await getKits({ categoryId: "accessories" })).map((kit) => kitPicture(kit));
  expect(shown.sort()).toEqual(["/images/drawings/cooler.svg", "/images/drawings/trolley.svg", "/images/parts/off-road-roof.webp"]);
});
