import { describe, expect, it } from "vitest";
import { recentWork } from "@/data/recent-work";
import { models } from "@/data/vehicles";
import { getRecentWork } from "./home";

describe("recent work", () => {
  it("shows only entries with a photo, linked to the model or else the category", () => {
    const work = getRecentWork("en", { 3: "/a.webp", 4: "/b.webp" });
    expect(work.map((w) => w.href)).toEqual(["/en/jet-skis/yamaha/fx", "/en/motorcycles"]);
  });

  it("only names models that exist in that category", () => {
    for (const { model, category } of recentWork) {
      if (model) expect(models.find((m) => m.slug === model)?.categoryId).toBe(category);
    }
  });
});
