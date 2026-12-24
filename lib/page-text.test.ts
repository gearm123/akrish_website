import { describe, expect, it } from "vitest";
import { brandText, categoryText, modelText } from "@/data/page-text";
import { categoryContent, modelContent } from "@/data/seo-content";
import { getBrands, getCategories, getKits, getModels } from "./catalog";

const langs = ["he", "en"] as const;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const pages = [...Object.entries(categoryText), ...Object.entries(brandText), ...Object.entries(modelText)];
const prices = /(\d+) (?:₪|ILS)|ILS (\d+)/g;

describe("page text", () => {
  it("gives every text 120-200 words", () => {
    const wrong = pages.flatMap(([key, text]) => langs.map((lang) => [key, lang, words(text[lang])] as const)).filter(([, , n]) => n < 120 || n > 200);
    expect(wrong).toEqual([]);
  });

  it("repeats no sentence", () => {
    const all = pages.flatMap(([, text]) => langs.flatMap((lang) => text[lang].split(/(?<=[.?!])\s+/)));
    expect(all.filter((sentence, i) => all.indexOf(sentence) !== i)).toEqual([]);
  });

  it("covers every category and brand page, and the 20 models with the most full sets", async () => {
    const models = [];
    for (const category of await getCategories()) {
      expect(categoryContent[category.slug] ?? categoryText[category.slug], category.slug).toBeDefined();
      for (const brand of await getBrands(category.id)) expect(brandText[`${category.id}/${brand.id}`], `${category.id}/${brand.id}`).toBeDefined();
    }
    for (const model of await getModels()) {
      const kits = (await getKits({ modelId: model.id })).filter((kit) => !kit.isSample && !kit.general);
      models.push({ id: model.id, sets: kits.filter((kit) => kit.type === "set").length, all: kits.length });
    }
    // Ties on sets go to the model with more products, then the menu's order.
    const top = models.sort((a, b) => b.sets - a.sets || b.all - a.all).slice(0, 20);
    expect(Object.keys(modelText).sort()).toEqual(top.map((model) => model.id).sort());
    expect(Object.keys(modelContent)).toEqual(expect.arrayContaining(Object.keys(modelText)));
  });

  it("names only prices of the catalog, or their sums", async () => {
    const all = await getKits();
    const unknown: string[] = [];
    for (const [key, text] of pages) {
      const [first, brand] = key.split("/");
      const kits = brand
        ? await getKits({ categoryId: first, brandId: brand })
        : modelText[key]
          ? await getKits({ modelId: key })
          : all;
      const known = new Set(kits.flatMap((kit) => [kit.price, ...(kit.doors ?? []).map((door) => door.price)]).filter((price) => price !== undefined));
      const sums = new Set([...known].flatMap((a) => [...known].flatMap((b) => [a + b, ...[...known].map((c) => a + b + c)])));
      for (const lang of langs) {
        for (const [, after, before] of text[lang].matchAll(prices)) {
          const price = Number(after ?? before);
          if (!known.has(price) && !(modelText[key] && sums.has(price))) unknown.push(`${key} ${lang} ${price}`);
        }
      }
    }
    expect(unknown).toEqual([]);
  });
});
