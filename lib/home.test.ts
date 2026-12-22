import { describe, expect, it } from "vitest";
import { recentWork } from "@/data/recent-work";
import { models } from "@/data/vehicles";
import { getRecentWork } from "./home";

describe("recent work", () => {
  it("shows every entry, with a placeholder for a missing photo, linked to the model or else the category", () => {
    const work = getRecentWork("en", { 3: "/a.webp" });
    expect(work).toHaveLength(recentWork.length);
    expect(work[2]).toMatchObject({ src: "/a.webp", isPlaceholder: false, href: "/en/jet-skis/yamaha/fx" });
    expect(work[3]).toMatchObject({ src: "/images/vehicle.jpg", isPlaceholder: true, href: "/en/motorcycles" });
  });

  it("only names models that exist in that category", () => {
    for (const { model, category } of recentWork) {
      if (model) expect(models.find((m) => m.slug === model)?.categoryId).toBe(category);
    }
  });
});
