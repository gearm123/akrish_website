import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import config from "@/next.config";
import { kits } from "@/data/kits";
import products from "@/data/products.json";
import { importProducts, source } from "@/scripts/import-products.mjs";
import { quoteCart } from "./cart-quote";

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
