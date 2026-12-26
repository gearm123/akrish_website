import { describe, expect, it } from "vitest";
import { backupContent } from "./backup";
import { fromRows, tableNames, tables, toRows } from "./tables";

/** As the database gives a value back: through JSON, and open year ranges without their empty end. */
const stored = <T>(value: T): T => JSON.parse(JSON.stringify(value), (key, v) => (key === "years" && Array.isArray(v) ? v.map((r: unknown[]) => r.filter((y) => y !== null)) : v));
const rows = toRows(backupContent);

describe("content tables", () => {
  it("give back exactly what the data files hold", () => {
    const read = fromRows(stored(rows));
    const source = stored(backupContent);
    for (const field of Object.keys(source) as (keyof typeof source)[]) expect(stored(read[field]), field).toEqual(source[field]);
    expect(Object.keys(read).sort()).toEqual(Object.keys(source).sort());
    // Where the order of a record is what a page shows.
    for (const field of ["vehiclePhotos", "partPhotos", "tempImages", "demoSources", "terms", "spellings"] as const) {
      expect(JSON.stringify(read[field]), field).toBe(JSON.stringify(source[field]));
    }
  });

  it("have one row per key, with only their own columns", () => {
    for (const name of tableNames) {
      const { key, columns } = tables[name];
      const keys = rows[name].map((row) => JSON.stringify(key.map((k) => row[k])));
      expect(new Set(keys).size, name).toBe(keys.length);
      for (const row of rows[name]) expect(Object.keys(row).filter((c) => !(c in columns) && c !== "sort_order" && c !== "visible"), name).toEqual([]);
    }
  });

  it("leave a hidden row out, with what only it made reachable", () => {
    const hidden = stored(rows);
    hidden.categories.find((c) => c.id === "atv")!.visible = false;
    const content = fromRows(hidden);
    expect(content.categories.some((c) => c.id === "atv")).toBe(false);
    expect([...content.models, ...content.kits].some((item) => item.categoryId === "atv")).toBe(false);
    expect(content.navGroups.flatMap((g) => g.categoryIds)).not.toContain("atv");
    expect(content.faqPage.flatMap((g) => g.items).some(([category]) => category === "atv" && !content.categoryContent.atv)).toBe(false);
  });

  it("carry a changed price into the search description", () => {
    const changed = stored(rows);
    const product = changed.products.find((p) => p.catalog_id === 5)!;
    changed.prices.find((p) => p.product_id === product.id && p.kind === "base")!.amount = 4321;
    const kit = fromRows(changed).kits.find((k) => k.id === product.id)!;
    expect([kit.price, kit.seoDescription.he.includes("4321 ₪"), kit.seoDescription.en!.includes("4321 ILS")]).toEqual([4321, true, true]);
  });
});
