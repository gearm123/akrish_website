import { describe, expect, it } from "vitest";
import { addViewed, pruneViewed, toViewed, type Viewed } from "./viewed";

const entry = (slug: string): Viewed => ({ slug, name: { he: slug }, image: "" });

describe("recently viewed", () => {
  it("puts the newest first and keeps each kit once", () => {
    expect(addViewed([entry("a"), entry("b")], entry("b")).map((v) => v.slug)).toEqual(["b", "a"]);
  });

  it("drops products that no longer exist", () => {
    expect(pruneViewed([entry("a"), entry("gone")], ["a", "b"])).toEqual([entry("a")]);
  });

  it("keeps at most 12", () => {
    const many = Array.from({ length: 20 }, (_, i) => entry(String(i)));
    expect(addViewed(many, entry("new"))).toHaveLength(12);
  });

  it("drops what is not an entry, and pictures from elsewhere", () => {
    expect(toViewed("x")).toEqual([]);
    expect(toViewed([null, { slug: 1 }, { ...entry("a"), image: "https://x.test/a.png" }, entry("b")])).toEqual([entry("b")]);
  });
});
