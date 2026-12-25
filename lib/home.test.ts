import { describe, expect, it } from "vitest";
import { recentWork } from "@/data/recent-work";
import { models } from "@/data/vehicles";
import { getFeaturedKits, getRecentWork } from "./home";
import { toKitCards, withStockPhoto } from "./view";

describe("featured kits", () => {
  it("shows four to a type, photos first, and counts real products only", async () => {
    const { kits, realCount } = await getFeaturedKits();
    expect(kits.slice(0, 4).map((kit) => kit.designCode)).toEqual(["SAMPLE-001", "SAMPLE-002", "SAMPLE-041", "SAMPLE-043"]);
    for (const id of ["off-road", "atv", "motorcycles", "jet-skis"]) expect(kits.filter((kit) => kit.categoryId === id), id).toHaveLength(4);
    expect(realCount).toMatchObject({ accessories: 3 });
    expect(realCount["off-road"]).toBeGreaterThan(0);
  });
});

describe("featured kits at launch", () => {
  it("still fills every tab without the demo designs", async () => {
    const { kits } = await getFeaturedKits(true);
    expect(kits.some((kit) => kit.isSample)).toBe(false);
    expect(kits.slice(0, 4).map((kit) => kit.designCode)).toEqual(["AKR-5", "AKR-2", "AKR-4", "AKR-99"]);
    expect(kits).toHaveLength(16);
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
    const kit = (await getFeaturedKits()).kits.find((k) => k.modelIds.includes("maverick-x3"))!;
    const [card] = await toKitCards([{ ...kit, isSample: false }], "en");
    const other = withStockPhoto(card, kit, { src: "/stock.webp" });
    expect(other).toMatchObject({ image: { src: "/stock.webp" }, vehicle: undefined });
    expect(other.name).not.toContain("Maverick");
    expect(withStockPhoto(card, kit, { src: "/stock.webp", shows: "maverick-x3" }).name).toBe(card.name);
    expect(withStockPhoto(card, kit, undefined)).toBe(card);
  });

});
