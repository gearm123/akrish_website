import { describe, expect, it } from "vitest";
import { categoryContent, modelContent } from "@/data/seo-content";
import { models } from "@/data/vehicles";

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const langs = ["he", "en"] as const;

describe("search wording", () => {
  it("gives each main category 200-300 words and 4-5 questions", () => {
    for (const content of Object.values(categoryContent)) {
      for (const lang of langs) {
        const n = words(content[lang].text.join(" "));
        expect(n, content[lang].heading).toBeGreaterThanOrEqual(200);
        expect(n, content[lang].heading).toBeLessThanOrEqual(300);
        expect([4, 5]).toContain(content[lang].faq.length);
      }
    }
  });

  it("gives each model text 80-150 words", () => {
    for (const id of Object.keys(modelContent)) {
      expect(models.map((m) => m.id)).toContain(id);
      for (const lang of langs) {
        const n = words(modelContent[id][lang]);
        expect(n, `${id} ${lang}`).toBeGreaterThanOrEqual(80);
        expect(n, `${id} ${lang}`).toBeLessThanOrEqual(150);
      }
    }
  });
});
