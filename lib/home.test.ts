import { describe, expect, it } from "vitest";
import { recentWork } from "@/data/recent-work";
import { models } from "@/data/vehicles";
import { getKits } from "./catalog";
import { getFeaturedKits, getRecentWork } from "./home";
import { kitPhoto } from "./stock";
import { toKitCards, withStockPhoto } from "./view";

describe("featured kits", () => {
  it("fills every tab with four and counts real products only", async () => {
    const { kits, realCount } = await getFeaturedKits();
    const perTab = new Map<string, number>();
    for (const kit of kits) perTab.set(kit.categoryId, (perTab.get(kit.categoryId) ?? 0) + 1);
    expect(perTab.size).toBeGreaterThan(0);
    expect([...perTab.values()].every((n) => n === 4)).toBe(true);
    expect(kits.slice(0, 2).map((kit) => kit.designCode)).toEqual(["SAMPLE-001", "SAMPLE-002"]);
    expect(realCount).toEqual({ "boat-mats": 1, accessories: 3 });
  });
});

describe("recent work", () => {
  it("shows every entry, with a placeholder for a missing photo, linked to the model or else the category", () => {
    const work = getRecentWork("en", { 3: "/a.webp" }, () => undefined);
    expect(work).toHaveLength(recentWork.length);
    expect(work[2]).toMatchObject({ src: "/a.webp", isPlaceholder: false, href: "/en/jet-skis/yamaha/fx" });
    expect(work[3]).toMatchObject({ src: "/images/vehicle.jpg", isPlaceholder: true, href: "/en/motorcycles" });
  });

  it("captions a stock photo with the vehicle type, not a model", () => {
    const work = getRecentWork("en", { 3: "/a.webp" }, () => "/stock.webp");
    expect(work[2]).toMatchObject({ src: "/a.webp", isStock: false, vehicle: "Yamaha FX" });
    expect(work[0]).toMatchObject({ src: "/stock.webp", isStock: true, vehicle: "Off-road vehicles", href: "/en/off-road" });
  });

  it("only names models that exist in that category", () => {
    for (const { model, category } of recentWork) {
      if (model) expect(models.find((m) => m.slug === model)?.categoryId).toBe(category);
    }
  });
});

describe("kit cards with a temporary photo", () => {
  it("name a vehicle model only when the photo shows it", async () => {
    const kit = (await getFeaturedKits()).kits.find((k) => k.modelId === "maverick-x3")!;
    const [card] = await toKitCards([{ ...kit, isSample: false }], "en");
    const other = withStockPhoto(card, kit, { src: "/stock.webp" });
    expect(other).toMatchObject({ image: { src: "/stock.webp" }, vehicle: undefined });
    expect(other.name).not.toContain("Maverick");
    expect(withStockPhoto(card, kit, { src: "/stock.webp", shows: "maverick-x3" }).name).toBe(card.name);
    expect(withStockPhoto(card, kit, undefined)).toBe(card);
  });

  it("give every sample kit its own photo, but those left plain", async () => {
    // Their only photos showed another maker's vehicle.
    const plain = ["SAMPLE-021", "SAMPLE-039"];
    // A kit drawn in several colours has its own pictures.
    const samples = (await getKits()).filter((kit) => kit.isSample && kit.variants.length < 2 && !plain.includes(kit.designCode));
    const photos = await Promise.all(samples.map(async (kit) => (await kitPhoto(kit))?.src));
    expect(photos).not.toContain(undefined);
    expect(new Set(photos).size).toBe(samples.length);
  });
});
