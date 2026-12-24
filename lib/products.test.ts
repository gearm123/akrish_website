import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import config from "@/next.config";
import { kits } from "@/data/kits";
import products from "@/data/products.json";
import { models } from "@/data/vehicles";
import { importProducts, source } from "@/scripts/import-products.mjs";
import { quoteCart } from "./cart-quote";
import { getKits } from "./catalog";
import { illustration } from "./illustration";

// The export itself is not in the repository, so these run only where it is.
describe.skipIf(!existsSync(source))("the customer's export", () => {
  const file = () => JSON.parse(readFileSync(source, "utf8")).products as { id: number; priceIls: number | null; status: string; addsTo?: number[] }[];

  it("is read in full", async () => {
    const { counts, products: cleaned } = await importProducts();
    expect(counts).toEqual({ read: 118, priced: 107, quote: 7, hidden: 4 });
    // data/products.json is up to date.
    expect(products).toEqual(cleaned);
  });

  it("gives every product on sale its price from the file, and never shows a held one", () => {
    for (const product of file()) {
      const sold = kits.filter((kit) => kit.catalogId === product.id);
      if (product.status === "hold") {
        expect(sold, String(product.id)).toEqual([]);
        continue;
      }
      expect(sold.length, String(product.id)).toBe(product.id === 1 ? 2 : 1);
      for (const kit of sold) {
        expect(kit.price, kit.designCode).toBe(product.priceIls ?? undefined);
        for (const variant of kit.variants) expect(variant.price).toBe(product.priceIls);
      }
    }
  });
});

describe("products", () => {
  it("publishes no original names, descriptions or hold reasons", () => {
    expect(readFileSync("data/products.json", "utf8")).not.toMatch(/originalName|originalDescription|holdReason|"hold"/);
  });

  it("charges the catalog price whatever the material and finish, with no coverage to choose", async () => {
    const [blade] = kits;
    const [line] = await quoteCart([{ slug: blade.slug, designCode: blade.designCode, color: "black-red", material: "holographic", finish: "glitter-gold", quantity: 1 }], "en");
    expect(line.price).toBe(1900);
    expect(kits.flatMap((kit) => kit.variants).filter((v) => v.coverage)).toEqual([]);
  });

  it("offers extras that are also sold alone", () => {
    const extras = (id: number) => kits.filter((kit) => kit.addsTo?.includes(id)).map((kit) => kit.catalogId);
    expect(extras(1).sort()).toEqual([101, 165, 17]);
    expect(kits.find((kit) => kit.catalogId === 17)?.price).toBe(600);
  });

  it("sends every removed sample's link to a category, and keeps the two designs", async () => {
    const redirects = await config("test").redirects!();
    for (const lang of ["", "/en"]) {
      for (let n = 3; n <= 39; n++) {
        expect(redirects.find((r) => r.source === `${lang}/kits/sample-${String(n).padStart(3, "0")}`), String(n)).toBeDefined();
      }
      expect(redirects.some((r) => /sample-00[12]$/.test(r.source))).toBe(false);
    }
  });
});

describe("showing the products", () => {
  const byId = (id: number) => kits.find((kit) => kit.catalogId === id)!;
  const line = (id: number, extra = {}) => ({ slug: byId(id).slug, designCode: byId(id).designCode, material: "white", finish: "gloss", quantity: 1, ...extra });

  it("names the exact versions, and asks for one only where not all of the model's fit", () => {
    expect(byId(86)).toMatchObject({ versions: ["XRS"], confirmVersion: true });
    expect(byId(151)).toMatchObject({ versions: ["XRS", "XRC"], confirmVersion: true });
    expect(byId(213)).toMatchObject({ versions: ["XRC"], confirmVersion: true });
    expect(byId(3).versions).toEqual(expect.arrayContaining(["RZR 1000 S", "RZR 1000 XP", "RZR 1000 XP Turbo"]));
    expect(byId(3).confirmVersion).toBeUndefined();
    expect(byId(137)).toMatchObject({ versions: ["Traxter MAX", "Defender MAX"] });
    expect(byId(137).confirmVersion).toBeUndefined();
    expect(byId(4).versions).toBeUndefined();
    // An extra is added with its product, so it must not need a confirmation of its own.
    expect(kits.filter((kit) => kit.addsTo && kit.confirmVersion)).toEqual([]);
  });

  it("takes a product into the cart only with a version it fits", async () => {
    const quoted = (extra = {}) => quoteCart([line(86, extra)], "en");
    expect(await quoted()).toEqual([]);
    expect(await quoted({ version: "XRC" })).toEqual([]);
    expect((await quoted({ version: "XRS" }))[0].options).toContainEqual({ label: "Vehicle version", value: "XRS" });
    expect(await quoteCart([line(4, { version: "XRS" })], "en")).toEqual([]);
  });

  it("never takes a product sold by quote into the cart", async () => {
    const quote = kits.filter((kit) => kit.price === undefined);
    expect(quote.length).toBeGreaterThan(0);
    for (const kit of quote) {
      expect(await quoteCart([{ slug: kit.slug, designCode: kit.designCode, material: kit.materialIds[0], finish: kit.finishIds[0], quantity: 1 }], "he"), kit.designCode).toEqual([]);
    }
  });

  it("keeps a whole brand's product on brand and category pages only", async () => {
    for (const [id, brandId, categoryId] of [[113, "can-am", "off-road"], [254, "kawasaki", "jet-skis"], [192, "sea-doo", "jet-skis"]] as const) {
      const slug = byId(id).slug;
      expect((await getKits({ categoryId, brandId })).map((k) => k.slug)).toContain(slug);
      expect((await getKits({ categoryId })).map((k) => k.slug)).toContain(slug);
      for (const model of models.filter((m) => m.brandId === brandId)) expect((await getKits({ modelId: model.id })).map((k) => k.slug)).not.toContain(slug);
    }
  });

  it("illustrates a product only with a photo that cannot pass for another vehicle", () => {
    const off = "/images/temp/category-off-road.webp";
    // The off-road photo is of a Maverick R.
    expect(illustration(byId(5))).toBe(off);
    expect(illustration(byId(1))).toBeUndefined();
    expect(illustration(byId(2))).toBeUndefined();
    // The motorcycle photo is of a KTM dirt bike; the ATV one of a single Yamaha.
    expect(illustration(byId(32))).toBeUndefined();
    expect(illustration(byId(154))).toBeUndefined();
    expect(illustration(byId(24))).toBeDefined();
    expect(illustration(byId(167))).toBeUndefined();
  });

  it("has one jet ski mats product, and sends the old entry to it", async () => {
    expect(kits.filter((kit) => kit.designCode === "MAT-JETSKI")).toEqual([]);
    expect(await config("test").redirects!()).toContainEqual({ source: "/kits/mat-jetski", destination: "/kits/akr-95", permanent: true });
  });
});
