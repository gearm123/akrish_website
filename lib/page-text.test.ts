import { describe, expect, it } from "vitest";
import { brandText, categoryText, modelText } from "@/data/page-text";
import { categoryContent, modelContent } from "@/data/seo-content";
import { getBrands, getCategories, getKits, getModels } from "./catalog";
import { catalogValue, placeholders } from "./text-values";

const langs = ["he", "en"] as const;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const pages = [...Object.entries(categoryText), ...Object.entries(brandText), ...Object.entries(modelText)];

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

  it("types no price and no year, in any text", () => {
    const texts = [
      ...pages.flatMap(([key, text]) => langs.map((lang) => [key, text[lang]])),
      ...Object.entries(modelContent).flatMap(([key, text]) => langs.map((lang) => [key, text[lang]])),
      ...Object.entries(categoryContent).flatMap(([key, content]) =>
        langs.map((lang) => [key, [content[lang].title, content[lang].description, ...content[lang].text, ...content[lang].faq.flat()].join(" ")]),
      ),
    ];
    const typed = /\d\s*(₪|ש״ח|ILS|NIS)|(₪|ILS|NIS)\s*\d|\b(19[89]\d|20[0-4]\d)\b/;
    expect(texts.filter(([, text]) => typed.test(text)).map(([key, text]) => `${key}: ${typed.exec(text)![0]}`)).toEqual([]);
  });

  it("takes every price and year it names from the catalog", async () => {
    const kits = await getKits();
    const missing = [...Object.entries(modelContent), ...pages].flatMap(([key, text]) =>
      langs.flatMap((lang) => [...text[lang].matchAll(placeholders)].filter(([, kind, id]) => !catalogValue(kind, Number(id), kits, lang)).map(([found]) => `${key} ${found}`)),
    );
    expect(missing).toEqual([]);
  });
});
