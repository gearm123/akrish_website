import { describe, expect, it } from "vitest";
import { getDictionary, fill } from "./i18n";
import { lamed, modelOfBrand } from "./hebrew";

describe("Hebrew names after ל", () => {
  it("joins a Hebrew word and hyphenates anything else", () => {
    expect(["ימאהה", "וספה", "KTM"].map(lamed)).toEqual(["לימאהה", "לווספה", "ל-KTM"]);
  });

  it("puts a Hebrew brand after its model", () => {
    const heading = getDictionary("he").listing.modelHeading;
    expect(fill(heading, { model: modelOfBrand("קאן-אם", "Maverick X3") })).toBe("סט מדבקות ל-Maverick X3 של קאן-אם");
    expect(fill(heading, { model: modelOfBrand("Sea-Doo", "Spark") })).toBe("סט מדבקות ל-Sea-Doo Spark");
  });
});
