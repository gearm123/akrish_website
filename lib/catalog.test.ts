import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { kits } from "@/data/kits";
import { models } from "@/data/vehicles";
import { getKits, searchCatalog } from "./catalog";
import { getNavTree } from "./view";

describe("catalog", () => {
  it("keeps design codes, slugs and model slugs unique", () => {
    for (const values of [kits.map((k) => k.designCode), kits.map((k) => k.slug), models.map((m) => m.slug)]) {
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("finds a kit by its design code, with or without punctuation", async () => {
    for (const query of ["SAMPLE-008", "sample008"]) {
      expect((await searchCatalog(query)).kits.map((k) => k.designCode)).toEqual(["SAMPLE-008"]);
    }
  });

  it("filters by style", async () => {
    const found = await getKits({ styleId: "carbon" });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((k) => k.style === "carbon")).toBe(true);
  });

  it("keeps models without kits out of the menu and the sitemap", async () => {
    const menu = (await getNavTree("he")).flatMap((c) => c.brands.flatMap((b) => b.models.map((m) => m.href)));
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(menu).toContain("/atv/yamaha/yfz-450r");
    expect(menu).not.toContain("/atv/yamaha/yfz-450b");
    expect(urls.some((url) => url.endsWith("/atv/yamaha/yfz-450r"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/atv/yamaha/yfz-450b"))).toBe(false);
  });
});
