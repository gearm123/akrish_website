import { describe, expect, it } from "vitest";
import { affectedPaths } from "./affected";
import { backupContent } from "./backup";
import { datedModels } from "../model-years";
import type { Content } from "./types";

const changed = (edit: (content: Content) => void) => {
  const copy = structuredClone(backupContent);
  edit(copy);
  return affectedPaths(backupContent, copy);
};
const kit = (content: Content, catalogId: number) => content.kits.find((k) => k.catalogId === catalogId && !k.isSample)!;

describe("affectedPaths", () => {
  it("refreshes nothing when nothing changed", () => expect(changed(() => {})).toEqual([]));

  it("refreshes the pages that list a product whose price changed", () => {
    const paths = changed((c) => (kit(c, 5).price = 1));
    expect(paths).toEqual(expect.arrayContaining(["/", "/off-road", "/off-road/can-am", "/sitemap.xml"]));
    for (const other of ["/atv", "/jet-skis", "/terms", "/faq", "/contact"]) expect(paths).not.toContain(other);
  });

  it("refreshes a page whose text quotes the price", () => {
    // The text of the children's category names the price of a motorcycle product.
    expect(changed((c) => (kit(c, 25).price = 1))).toContain("/kids");
  });

  it("refreshes only the pages that show a page's own text", () => {
    expect(changed((c) => (c.terms.he[0].title = "x"))).toEqual(["/checkout", "/terms"]);
    expect(changed((c) => (c.categoryContent.atv.he.faq[0] = ["x", "y"]))).toEqual(["/atv", "/faq"]);
    expect(changed((c) => (c.brandText["atv/can-am"] = { he: "x", en: "y" }))).toEqual(["/atv/can-am"]);
    expect(changed((c) => (c.dictionaries.he.guides.items[0] = "x"))).toEqual([]);
  });

  it("refreshes every page for what every page shows", () => {
    expect(changed((c) => (c.business.phone = "050-0000000"))).toBe("all");
    expect(changed((c) => (c.dictionaries.he.footer.contact = "x"))).toBe("all");
    expect(changed((c) => (c.categories[0].name = { he: "x" }))).toBe("all");
    const model = datedModels(backupContent.models, backupContent.kits).find((m) => m.years)!;
    expect(changed((c) => c.kits.filter((k) => k.modelIds.includes(model.id) && k.years).forEach((k) => (k.years = [[1999, 2000]])))).toBe("all");
  });
});
