import { findVariant, matchVariant } from "./variants";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { kits } from "@/data/kits";
import { models } from "@/data/vehicles";
import { formatYears, getKits, getModels, getNeighbourKits, getRelatedKits, kitYears, modelYears, searchCatalog } from "./catalog";
import { getNavTree } from "./view";

describe("catalog", () => {
  it("keeps design codes, slugs and model slugs unique", () => {
    for (const values of [kits.map((k) => k.designCode), kits.map((k) => k.slug), models.map((m) => m.slug)]) {
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("finds a kit by its design code, with or without punctuation", async () => {
    for (const query of ["AKR-289", "akr289"]) {
      expect((await searchCatalog(query)).kits.map((k) => k.designCode)).toEqual(["AKR-289"]);
    }
  });

  it("relates the same model first, and steps through its designs", async () => {
    const sample = "maverick-x3-blade-decal-set-sample-001";
    const [first, second] = await getRelatedKits(sample, 2);
    expect([first.modelIds, second.modelIds]).toEqual([["maverick-x3"], ["maverick-x3"]]);
    const around = (await getNeighbourKits(sample))!;
    expect((await getNeighbourKits(around.next.slug))!.previous.slug).toBe(sample);
    expect(around.previous.modelIds).toContain("maverick-x3");
  });

  it("keeps one-colour links and carts working, and filters by either colour", async () => {
    // Product 1, sold in one colour before; the later designs never were.
    for (const kit of kits.filter((k) => k.catalogId === 1)) {
      // The four colours sold before the two-colour versions.
      for (const color of ["red", "blue", "green", "orange"]) {
        expect(matchVariant(kit.variants, color)?.color.endsWith(`-${color}`)).toBe(true);
      }
    }
    expect((await getKits({ colorId: "yellow" })).map((k) => k.designCode)).toContain("SAMPLE-001");
  });

  it("filters by style", async () => {
    const found = await getKits({ styleId: "carbon" });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((k) => k.style === "carbon")).toBe(true);
  });

  it("lists every model in the menu, and only models with a product of their own in the sitemap", async () => {
    const menu = (await getNavTree("he")).flatMap((c) => c.brands.flatMap((b) => b.models.map((m) => m.href)));
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(menu).toContain("/atv/yamaha/yfz-450b");
    expect(menu).toContain("/electric-atvs/tiger/tiger-12");
    expect(urls.some((url) => url.endsWith("/atv/yamaha/yfz-450r"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/atv/suzuki/ltr"))).toBe(false);
    expect(urls.some((url) => url.includes("/kits/sample-"))).toBe(false);
    expect(urls.some((url) => url.endsWith("/kits/trolley-kit-acc-trolley"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/atv"))).toBe(true);
  });

  it("takes a model's years only from its sets, and only when all of them have years", async () => {
    const dated = await getModels();
    const years = (slug: string) => dated.find((m) => m.slug === slug)!.years;
    expect(years("spark")).toEqual([[2019, 2023]]);
    // FX sets cover 2008–2011, 2012–2018 and 2019 on.
    expect(years("fx")).toEqual([[2008]]);
    // Its wheel decals name a year, which says nothing about the model.
    expect(years("maverick-x3")).toBeUndefined();
    expect(kitYears(kits.find((k) => k.catalogId === 100)!, dated).length).toBeGreaterThan(0);
    // One of its sets has years and two have none.
    expect(years("rzr-1000-xp")).toBeUndefined();
  });

  it("knows years only as ranges, gaps included", () => {
    const rxt = { years: [[2005, 2009], [2011, 2017], [2018, 2024]] as [number, number][] };
    expect(modelYears(rxt)).toHaveLength(5 + 7 + 7);
    expect(modelYears(rxt)).not.toContain(2010);
    expect(formatYears(rxt, "now")).toBe("2005–2009, 2011–2017, 2018–2024");
    expect(modelYears(models.find((m) => m.slug === "spark")!)).toEqual([]);
    expect(kitYears(kits.find((k) => k.catalogId === 46)!)).toEqual([2023, 2022, 2021, 2020, 2019]);
  });
});

describe("findVariant", () => {
  const variants = ["red", "blue"].flatMap((color) => (["full", "partial"] as const).map((coverage) => ({ color, coverage })));

  it("keeps what was asked for, and falls back to the default", () => {
    expect(findVariant(variants, "blue", "partial")).toEqual({ color: "blue", coverage: "partial" });
    expect(findVariant(variants, "blue")).toEqual({ color: "blue", coverage: "full" });
    expect(findVariant(variants, "pink", "partial")).toEqual({ color: "red", coverage: "partial" });
    expect(findVariant(variants)).toEqual({ color: "red", coverage: "full" });
    expect(findVariant([], "red")).toBeUndefined();
  });
});

describe("Hebrew spellings", () => {
  it("finds brands and models as they are written in Hebrew", async () => {
    for (const query of ["מאווריק", "ראפטור", "רייזר", "סידו", "ימאהה"]) expect((await searchCatalog(query)).models.length, query).toBeGreaterThan(0);
  });
});
