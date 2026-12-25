import { statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import photos from "@/data/vehicle-photos.json";
import { getKits } from "./catalog";
import { illustration } from "./stock";

test("every vehicle photo is credited and under 150 KB", () => {
  for (const photo of Object.values(photos)) {
    expect(photo.author && photo.licence && photo.link).toBeTruthy();
    expect(statSync(join(process.cwd(), "public", photo.src)).size).toBeLessThan(150_000);
  }
});

test("only a full set without its own picture borrows a vehicle photo, of a model it fits", async () => {
  for (const kit of await getKits()) {
    if (kit.type === "item" || kit.general) expect(illustration(kit)).toBeUndefined();
    const shown = illustration(kit);
    const own = kit.modelIds.map((id) => (photos as Record<string, { src: string }>)[id]?.src);
    if (shown?.src.startsWith("/images/vehicles/")) expect(own).toContain(shown.src);
  }
});
