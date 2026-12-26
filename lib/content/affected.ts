/**
 * Which prerendered pages a change of content shows on. Product, model, "all sets" and search
 * pages render on each request, so they need no refresh.
 */
import { datedModels } from "../model-years";
import { placeholders } from "../text-values";
import type { Kit } from "../types";
import type { Content } from "./types";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Keys whose value differs between two records. */
const differing = <T>(a: Record<string, T>, b: Record<string, T>) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((key) => !same(a[key], b[key]));
const byId = (kits: Kit[]) => Object.fromEntries(kits.map((kit) => [kit.id, kit]));
/** The guides have pages of their own; any other wording may be anywhere. */
const wording = (content: Content) => Object.values(content.dictionaries).map((d) => ({ ...d, guides: { ...d.guides, items: [], steps: [] } }));

/** Fields that only some pages read. A change anywhere else refreshes everything. */
const local = new Set<string>(["kits", "terms", "categoryContent", "faqPage", "categoryText", "brandText", "modelContent", "guides", "videos", "homeTiles", "homeSections", "recentWork", "homeMedia", "featuredProducts", "demoSources", "dictionaries"]);

/** Paths without the language, or "all". */
export function affectedPaths(before: Content, after: Content): string[] | "all" {
  const changed = new Set((Object.keys(after) as (keyof Content)[]).filter((field) => !same(before[field], after[field])));
  if ([...changed].some((field) => !local.has(field))) return "all";
  if (changed.has("dictionaries") && !same(wording(before), wording(after))) return "all";
  // The menu and the set finder on every page name each model's years.
  const years = (content: Content) => datedModels(content.models, content.kits).map((m) => m.years ?? null);
  if (changed.has("kits") && !same(years(before), years(after))) return "all";

  const paths = new Set<string>();
  const add = (...found: string[]) => found.forEach((path) => paths.add(path));
  const category = (id: string) => add(`/${after.categories.find((c) => c.id === id)?.slug ?? id}`);
  const brandPage = (categoryId: string, brandId: string) => add(`/${categoryId}/${brandId}`);

  if (changed.has("kits")) {
    const [old, now] = [byId(before.kits), byId(after.kits)];
    const ids = differing(old, now);
    // A new order of products is a change to every list that had them.
    const order = (content: Content, id: string) => content.kits.filter((kit) => kit.categoryId === id).map((kit) => kit.id);
    const reordered = after.categories.filter((c) => !same(order(before, c.id), order(after, c.id))).flatMap((c) => after.kits.filter((k) => k.categoryId === c.id).map((k) => k.id));
    const touched = [...new Set([...ids, ...reordered])].flatMap((id) => [old[id], now[id]].filter(Boolean));
    for (const kit of touched) {
      add("/", "/sitemap.xml");
      category(kit.categoryId);
      const brands = [kit.brandId, ...after.models.filter((m) => kit.modelIds.includes(m.id)).map((m) => m.brandId)];
      for (const brand of brands) if (brand) brandPage(kit.categoryId, brand);
      if (kit.isSample) add("/custom-design");
    }
    // Page texts that quote a changed product's price or years.
    const catalogIds = new Set(touched.flatMap((kit) => [kit, ...(kit.doors ?? [])]).map((sold) => sold.catalogId));
    const quotes = (text: unknown) => [...JSON.stringify(text).matchAll(placeholders)].some(([, , id]) => catalogIds.has(Number(id)));
    for (const [id, text] of [...Object.entries(after.categoryContent), ...Object.entries(after.categoryText)]) if (quotes(text)) category(id);
    for (const [key, text] of Object.entries(after.brandText)) if (quotes(text)) add(`/${key}`);
  }
  if (changed.has("categoryContent")) {
    for (const id of differing(before.categoryContent, after.categoryContent)) {
      category(id);
      if (!same(before.categoryContent[id]?.he.faq, after.categoryContent[id]?.he.faq) || !same(before.categoryContent[id]?.en.faq, after.categoryContent[id]?.en.faq)) add("/faq");
    }
  }
  if (changed.has("faqPage")) add("/faq");
  if (changed.has("terms")) add("/terms", "/checkout");
  if (changed.has("categoryText")) differing(before.categoryText, after.categoryText).forEach(category);
  if (changed.has("brandText")) differing(before.brandText, after.brandText).forEach((key) => add(`/${key}`));
  if (changed.has("modelContent")) add("/sitemap.xml");
  if (changed.has("guides") || changed.has("videos")) add("/", "/installation");
  if (changed.has("homeTiles") || changed.has("homeSections") || changed.has("recentWork") || changed.has("featuredProducts")) add("/");
  if (changed.has("homeMedia")) {
    add("/");
    after.categories.forEach((c) => category(c.id));
  }
  if (changed.has("demoSources")) add("/photo-credits");
  return [...paths].sort();
}
