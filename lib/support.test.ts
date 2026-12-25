import { expect, test } from "vitest";
import { faqFor } from "@/data/faq";

test("every question of /faq exists in both languages, once", () => {
  const he = faqFor("he").flatMap((group) => group.items);
  const en = faqFor("en").flatMap((group) => group.items);
  expect(he.every(Boolean) && en.every(Boolean)).toBe(true);
  expect(new Set(he.map(([question]) => question)).size).toBe(he.length);
  expect(en).toHaveLength(he.length);
});
