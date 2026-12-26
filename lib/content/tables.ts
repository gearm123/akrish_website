/**
 * The content tables, and both directions between their rows and the content object. The
 * migrations are generated from this file (scripts/content-migration.mjs), so a later change of
 * shape needs a new migration written by hand.
 */
import { homeSectionIds } from "../home-sections";
import { twoTone } from "../two-tone";
import { fillValues } from "../text-values";
import type { Kit, Lang, Localized } from "../types";
import type { Content, Faq } from "./types";

/** A column type ending in "!" is never empty. Every table also gets sort_order, visible and updated_at. */
type Table = { key: string[]; columns: Record<string, "text" | "text!" | "int" | "int!" | "double precision" | "double precision!" | "boolean" | "json" | "json!"> };

const both = (name: string, type: "text" | "json" = "text") => ({ [`${name}_he`]: `${type}!`, [`${name}_en`]: type }) as Table["columns"];

export const tables = {
  categories: { key: ["id"], columns: { id: "text!", slug: "text!", ...both("name"), ...both("description"), ...both("seo_title"), ...both("seo_description"), ...both("heading"), kind_he: "text", kind_en: "text" } },
  brands: { key: ["id"], columns: { id: "text!", slug: "text!", ...both("name"), ...both("description"), alias: "text" } },
  models: { key: ["id"], columns: { id: "text!", slug: "text!", brand_id: "text!", category_id: "text!", ...both("name"), ...both("description"), years: "json", whole_brand: "boolean" } },
  products: {
    key: ["id"],
    columns: {
      id: "text!", slug: "text!", category_id: "text!", catalog_id: "int", type: "text", design_code: "text!", general: "boolean", brand_id: "text", model_ids: "json!",
      versions: "json", confirm_version: "boolean", years: "json", adds_to: "json", ...both("name"), ...both("description"), ...both("seo_title"), ...both("seo_description"),
      style: "text", flat_image: "text!", installed_photos: "json!", is_sample: "boolean", is_custom_made: "boolean", created_at: "text!", material_ids: "json!", finish_ids: "json!", part: "text",
    },
  },
  /** kind: base (ref ''), variant (ref 'colour|coverage') or choice (ref the choice). */
  prices: { key: ["product_id", "kind", "ref"], columns: { product_id: "text!", kind: "text!", ref: "text!", amount: "double precision!" } },
  /** The colours a product is drawn in, each with its picture. */
  designs: { key: ["product_id", "color_id", "coverage"], columns: { product_id: "text!", color_id: "text!", coverage: "text!", image: "text!" } },
  /** A set sold without and with door completion. */
  product_choices: { key: ["product_id", "choice"], columns: { product_id: "text!", choice: "text!", catalog_id: "int!", design_code: "text!", ...both("name") } },
  options: { key: ["kind", "id"], columns: { kind: "text!", id: "text!", ...both("name") } },
  colours: { key: ["id"], columns: { id: "text!", ...both("name"), hex: "text!", body_only: "boolean" } },
  pictures: { key: ["kind", "key"], columns: { kind: "text!", key: "text!", data: "json!" } },
  featured_sets: { key: ["catalog_id"], columns: { catalog_id: "int!" } },
  menu_groups: { key: ["id"], columns: { id: "text!", ...both("name"), category_ids: "json!", footer_order: "int!" } },
  home_sections: {
    key: ["kind", "key"],
    columns: { kind: "text!", key: "text!", name_he: "text", name_en: "text", models_he: "text", models_en: "text", categories: "json", vehicle: "text", category_id: "text", model_id: "text" },
  },
  guides: { key: ["id"], columns: { id: "text!", ...both("title"), ...both("steps", "json"), video_url: "text", video_by: "text", fitting: "boolean" } },
  videos: { key: ["kind", "key"], columns: { kind: "text!", key: "text!", url: "text!", thumbnail: "text", handle: "text", title_he: "text", title_en: "text" } },
  faq: { key: ["id"], columns: { id: "text!", category_id: "text!", ...both("question"), ...both("answer"), page_group: "text", page_order: "int" } },
  terms: { key: ["id"], columns: { id: "text!", ...both("title"), ...both("paragraphs", "json") } },
  contact_details: { key: ["key"], columns: { key: "text!", value_he: "text!", value_en: "text" } },
  ui_texts: { key: ["key"], columns: { key: "text!", text_he: "text!", text_en: "text!" } },
  seo_texts: { key: ["kind", "key"], columns: { kind: "text!", key: "text!", heading_he: "text", heading_en: "text", text_he: "text!", text_en: "text!" } },
  search_spellings: { key: ["name"], columns: { name: "text!", spellings: "json!" } },
} satisfies Record<string, Table>;

export type TableName = keyof typeof tables;
export const tableNames = Object.keys(tables) as TableName[];
/** Without rows in these there is no site: an empty database is never published. */
export const required: TableName[] = ["categories", "brands", "models", "products", "colours", "contact_details", "ui_texts", "seo_texts"];

export type Row = Record<string, unknown>;
export type Rows = Record<TableName, Row[]>;

const texts = (prefix: string, value?: Localized) => ({ [`${prefix}_he`]: value?.he ?? null, [`${prefix}_en`]: value?.en ?? null });
const localized = (row: Row, prefix: string): Localized => {
  const he = row[`${prefix}_he`] as string;
  const en = row[`${prefix}_en`] as string | null;
  return en == null ? { he } : { he, en };
};
/** Only the fields that have a value. */
const given = <T extends object>(fields: T) => Object.fromEntries(Object.entries(fields).filter(([, v]) => v != null && v !== false)) as Partial<T>;
const lines = (value: string[]) => value.join("\n");
const variantRef = (color: string, coverage?: string | null) => `${color}|${coverage ?? ""}`;
/** A year range stored with an open end as null. */
const ranges = (value: unknown) => (value as [number, number?][] | null)?.map((r) => r.filter((year) => year != null) as [number, number?]);

/** A price written into a search description is kept as {price:N}, so that a new price reaches it. */
function withPlaceholders(kit: Kit, lang: Lang) {
  let text = kit.seoDescription[lang];
  if (text === undefined || kit.isSample) return text;
  for (const sold of kit.doors ?? [kit]) {
    if (sold.price === undefined || sold.catalogId === undefined) continue;
    text = text.replace(new RegExp(`(?<![\\d{:])${sold.price} ${lang === "he" ? "₪" : "ILS"}`), `{price:${sold.catalogId}}`);
  }
  return text;
}

const recordKinds = { "part-photo": "partPhotos", "vehicle-photo": "vehiclePhotos", "temp-image": "tempImages", "demo-render": "demoRenders", "demo-source": "demoSources" } as const;
const listed = ["guides.items", "guides.steps"];

/** "why.items.0.title" for every string of the Hebrew dictionary, with the English beside it. */
function flatten(he: unknown, en: unknown, path: string[] = []): [string, string, string][] {
  if (typeof he === "string") return [[path.join("."), he, en as string]];
  return Object.entries(he as object).flatMap(([key, value]) =>
    listed.includes([...path, key].join(".")) ? [] : flatten(value, (en as Record<string, unknown>)[key], [...path, key]),
  );
}

type Tree = Record<string, unknown>;
function place(tree: Tree, path: string, value: string | undefined) {
  const keys = path.split(".");
  let node = tree;
  for (const key of keys.slice(0, -1)) node = (node[key] ??= {}) as Tree;
  if (value !== undefined) node[keys[keys.length - 1]] = value;
}
/** Objects whose keys are all numbers were lists. */
function lists(node: unknown): unknown {
  if (typeof node !== "object" || node === null) return node;
  const entries = Object.entries(node).map(([k, v]) => [k, lists(v)] as const);
  const isList = entries.length > 0 && entries.every(([k]) => /^\d+$/.test(k));
  return isList
    ? entries.sort(([a], [b]) => Number(a) - Number(b)).map(([, v]) => v).filter((v) => !(typeof v === "object" && v && Object.keys(v).length === 0))
    : Object.fromEntries(entries);
}

export function toRows(content: Content): Rows {
  const { dictionaries, categoryContent } = content;
  const onPage = content.faqPage.flatMap((group) => group.items.map(([category, i]) => ({ group: group.id, at: `${category}-${i}` })));
  const seoRow = (kind: string, key: string, text: { he: string; en: string }, heading?: { he: string; en: string }) => ({
    kind, key, heading_he: heading?.he ?? null, heading_en: heading?.en ?? null, text_he: text.he, text_en: text.en,
  });
  const rows: Rows = {
    categories: content.categories.map((c) => ({ id: c.id, slug: c.slug, ...texts("name", c.name), ...texts("description", c.description), ...texts("seo_title", c.seoTitle), ...texts("seo_description", c.seoDescription), ...texts("heading", c.heading), ...texts("kind", c.kind) })),
    brands: content.brands.map((b) => ({ id: b.id, slug: b.slug, ...texts("name", b.name), ...texts("description", b.description), alias: b.alias ?? null })),
    models: content.models.map((m) => ({ id: m.id, slug: m.slug, brand_id: m.brandId, category_id: m.categoryId, ...texts("name", m.name), ...texts("description", m.description), years: m.years ?? null, whole_brand: m.wholeBrand ?? false })),
    products: content.kits.map((k) => ({
      id: k.id, slug: k.slug, category_id: k.categoryId, catalog_id: k.catalogId ?? null, type: k.type ?? null, design_code: k.designCode, general: k.general ?? false, brand_id: k.brandId ?? null,
      model_ids: k.modelIds, versions: k.versions ?? null, confirm_version: k.confirmVersion ?? false, years: k.years ?? null, adds_to: k.addsTo ?? null,
      ...texts("name", k.name), ...texts("description", k.description), ...texts("seo_title", k.seoTitle), seo_description_he: withPlaceholders(k, "he"), seo_description_en: withPlaceholders(k, "en") ?? null,
      style: k.style ?? null, flat_image: k.flatImage, installed_photos: k.installedPhotos, is_sample: k.isSample, is_custom_made: k.isCustomMade, created_at: k.createdAt,
      material_ids: k.materialIds, finish_ids: k.finishIds, part: content.partPicks[k.designCode] ?? null,
    })),
    prices: content.kits.flatMap((k) => [
      ...(k.price === undefined ? [] : [{ product_id: k.id, kind: "base", ref: "", amount: k.price }]),
      ...k.variants.flatMap((v) => (v.price === undefined ? [] : [{ product_id: k.id, kind: "variant", ref: variantRef(v.color, v.coverage), amount: v.price }])),
      ...(k.doors ?? []).map((d) => ({ product_id: k.id, kind: "choice", ref: d.id, amount: d.price })),
    ]),
    designs: content.kits.flatMap((k) => k.variants.map((v) => ({ product_id: k.id, color_id: v.color, coverage: v.coverage ?? "", image: v.image }))),
    product_choices: content.kits.flatMap((k) => (k.doors ?? []).map((d) => ({ product_id: k.id, choice: d.id, catalog_id: d.catalogId, design_code: d.designCode, ...texts("name", d.name) }))),
    options: (["materials", "finishes", "styles"] as const).flatMap((kind) => content[kind].map((o) => ({ kind, id: o.id, ...texts("name", o.name) }))),
    colours: content.colors.map((c) => ({ id: c.id, ...texts("name", c.name), hex: c.hex, body_only: c.bodyOnly ?? false })),
    pictures: [
      ...Object.entries(recordKinds).flatMap(([kind, field]) => Object.entries(content[field]).map(([key, data]) => ({ kind, key, data }))),
      ...Object.entries(content.homeMedia.categories).map(([key, data]) => ({ kind: "home-category", key, data })),
      ...Object.entries(content.homeMedia.work).map(([key, data]) => ({ kind: "home-work", key, data })),
      ...(content.homeMedia.custom ? [{ kind: "home-custom", key: "custom", data: content.homeMedia.custom }] : []),
      ...content.homeMedia.hero.map((data, i) => ({ kind: "hero", key: String(i + 1), data })),
    ],
    featured_sets: content.featuredProducts.map((id) => ({ catalog_id: id })),
    menu_groups: content.navGroups.map((g) => ({ id: g.id, ...texts("name", g.name), category_ids: g.categoryIds, footer_order: g.footerOrder })),
    home_sections: [
      ...content.homeTiles.map((t) => ({ kind: "tile", key: t.link, ...texts("name", t.name), ...texts("models", t.models), categories: t.categories })),
      ...(content.homeSections ?? []).map((key) => ({ kind: "section", key })),
      ...content.recentWork.map((w) => ({ kind: "work", key: String(w.n), vehicle: w.vehicle, category_id: w.category, model_id: w.model ?? null })),
    ],
    guides: content.guides.map((g, i) => ({ id: `guide-${i + 1}`, ...texts("title", g.title), steps_he: g.steps.he, steps_en: g.steps.en, video_url: g.video?.url ?? null, video_by: g.video?.by ?? null, fitting: g.fitting })),
    videos: [
      ...content.videos.installs.map((v, i) => ({ kind: "install", key: String(i + 1), url: v.url, thumbnail: v.thumbnail, handle: v.handle, ...texts("title", v.title) })),
      { kind: "guide", key: "guide", url: content.videos.guide },
      { kind: "install-banner", key: "install-banner", url: content.videos.install },
    ],
    faq: Object.entries(categoryContent).flatMap(([category, { he, en }]) =>
      he.faq.map(([question, answer], i) => {
        const at = onPage.findIndex((item) => item.at === `${category}-${i}`);
        return { id: `${category}-${i + 1}`, category_id: category, question_he: question, answer_he: answer, question_en: en.faq[i][0], answer_en: en.faq[i][1], page_group: onPage[at]?.group ?? null, page_order: at < 0 ? null : at };
      }),
    ),
    terms: content.terms.he.map((section, i) => ({ id: `terms-${i + 1}`, title_he: section.title, paragraphs_he: section.paragraphs, title_en: content.terms.en[i].title, paragraphs_en: content.terms.en[i].paragraphs })),
    contact_details: [
      { key: "phone", value_he: content.business.phone },
      { key: "street", ...texts("value", content.business.street) },
      { key: "city", ...texts("value", content.business.city) },
      { key: "postalCode", value_he: content.business.postalCode },
      { key: "country", value_he: content.business.country },
      { key: "whatsappNumber", value_he: content.whatsappNumber },
      ...Object.entries(content.social).map(([id, url]) => ({ key: `social.${id}`, value_he: url })),
    ],
    ui_texts: flatten(dictionaries.he, dictionaries.en).filter(([key]) => !key.startsWith("meta.")).map(([key, he, en]) => ({ key, text_he: he, text_en: en })),
    seo_texts: [
      ...flatten(dictionaries.he, dictionaries.en).filter(([key]) => key.startsWith("meta.")).map(([key, he, en]) => seoRow("site", key, { he, en })),
      ...Object.entries(categoryContent).map(([id, { he, en }]) => seoRow("category-page", id, { he: lines(he.text), en: lines(en.text) }, { he: he.heading, en: en.heading })),
      ...Object.entries(content.categoryText).map(([key, text]) => seoRow("category", key, text)),
      ...Object.entries(content.brandText).map(([key, text]) => seoRow("brand", key, text)),
      ...Object.entries(content.modelContent).map(([key, text]) => seoRow("model", key, text)),
    ],
    search_spellings: Object.entries(content.spellings).map(([name, spellings]) => ({ name, spellings })),
  };
  // Leaving gaps, so that a row can be moved between two others.
  for (const name of tableNames) rows[name] = rows[name].map((row, i) => ({ ...row, sort_order: (i + 1) * 10, visible: true }));
  return rows;
}

/** `rows` are in sort order. Hidden rows are left out, with whatever only they made reachable. */
export function fromRows(rows: Rows): Content {
  const shown = (name: TableName) => rows[name].filter((row) => row.visible !== false);
  const of = (name: TableName, kind: string) => shown(name).filter((row) => row.kind === kind);
  const s = (row: Row, column: string) => row[column] as string;

  const categories = shown("categories").map((r) => ({
    id: s(r, "id"), slug: s(r, "slug"), name: localized(r, "name"), heading: localized(r, "heading"), ...(r.kind_he ? { kind: localized(r, "kind") } : {}),
    description: localized(r, "description"), seoTitle: localized(r, "seo_title"), seoDescription: localized(r, "seo_description"),
  }));
  const hasCategory = new Set(categories.map((c) => c.id));
  const brands = shown("brands").map((r) => ({ id: s(r, "id"), slug: s(r, "slug"), name: localized(r, "name"), description: localized(r, "description"), ...given({ alias: r.alias as string }) }));
  const hasBrand = new Set(brands.map((b) => b.id));
  const models = shown("models")
    .filter((r) => hasCategory.has(s(r, "category_id")) && hasBrand.has(s(r, "brand_id")))
    .map((r) => ({
      id: s(r, "id"), slug: s(r, "slug"), brandId: s(r, "brand_id"), categoryId: s(r, "category_id"), name: localized(r, "name"), description: localized(r, "description"),
      ...given({ years: ranges(r.years), wholeBrand: r.whole_brand as boolean }),
    }));
  const hasModel = new Set(models.map((m) => m.id));

  const featuredProducts = shown("featured_sets").map((r) => r.catalog_id as number);
  const byProduct = (name: TableName) => Map.groupBy(shown(name), (r) => s(r, "product_id"));
  const [prices, designs, choices] = [byProduct("prices"), byProduct("designs"), byProduct("product_choices")];
  const kits: Kit[] = shown("products").flatMap((r) => {
    const id = s(r, "id");
    const named = r.model_ids as string[];
    const modelIds = named.filter((model) => hasModel.has(model));
    // Nothing left that it is for.
    if (!hasCategory.has(s(r, "category_id")) || (r.brand_id && !hasBrand.has(s(r, "brand_id"))) || (named.length && !modelIds.length && !r.general)) return [];
    const price = (kind: string, ref: string) => prices.get(id)?.find((p) => p.kind === kind && p.ref === ref)?.amount as number | undefined;
    const doors = choices.get(id)?.map((d) => ({ id: s(d, "choice") as "without" | "with", catalogId: d.catalog_id as number, designCode: s(d, "design_code"), name: localized(d, "name"), price: price("choice", s(d, "choice"))! }));
    const variants = (designs.get(id) ?? []).map((d) => ({
      color: s(d, "color_id"),
      ...given({ coverage: (d.coverage || undefined) as "full" | "partial" | undefined }),
      image: s(d, "image"),
      ...given({ price: price("variant", variantRef(s(d, "color_id"), s(d, "coverage"))) }),
    }));
    const catalogId = r.catalog_id as number | null;
    return [{
      id, slug: s(r, "slug"), categoryId: s(r, "category_id"), modelIds, designCode: s(r, "design_code"), variants,
      name: localized(r, "name"), description: localized(r, "description"), seoTitle: localized(r, "seo_title"), seoDescription: localized(r, "seo_description"),
      ...given({
        catalogId: catalogId ?? undefined, type: r.type as Kit["type"], general: r.general as boolean, brandId: r.brand_id as string, versions: r.versions as string[],
        confirmVersion: r.confirm_version as boolean, years: ranges(r.years), addsTo: r.adds_to as number[], doors: doors?.length === 2 ? doors : undefined,
        style: r.style as Kit["style"], price: price("base", ""),
      }),
      flatImage: s(r, "flat_image"), installedPhotos: r.installed_photos as string[], isSample: Boolean(r.is_sample), isCustomMade: Boolean(r.is_custom_made),
      isFeatured: Boolean(r.is_sample) || featuredProducts.includes(catalogId ?? 0), createdAt: s(r, "created_at"),
      materialIds: r.material_ids as string[], finishIds: r.finish_ids as string[],
    }];
  });
  for (const kit of kits) {
    const fill = (lang: Lang) => kit.seoDescription[lang] && fillValues(kit.seoDescription[lang], kits, lang);
    kit.seoDescription = { he: fill("he")!, ...given({ en: fill("en") }) };
  }

  const options = (kind: string) => of("options", kind).map((r) => ({ id: s(r, "id"), name: localized(r, "name") }));
  const colors = shown("colours").map((r) => ({ id: s(r, "id"), name: localized(r, "name"), hex: s(r, "hex"), ...given({ bodyOnly: r.body_only as boolean }) }));

  const picture = <T,>(kind: string) => Object.fromEntries(of("pictures", kind).map((r) => [s(r, "key"), r.data as T]));
  const contact = new Map(shown("contact_details").map((r) => [s(r, "key"), r]));
  const value = (key: string) => (contact.get(key)?.value_he as string | undefined) ?? "";
  const localizedContact = (key: string): Localized => (contact.has(key) ? localized(contact.get(key)!, "value") : { he: "" });

  const guides = shown("guides").map((r) => ({
    title: localized(r, "title") as Localized,
    steps: { he: r.steps_he as string[], en: (r.steps_en ?? r.steps_he) as string[] },
    ...(r.video_url ? { video: { url: s(r, "video_url"), by: s(r, "video_by") } } : {}),
    fitting: Boolean(r.fitting),
  }));

  const seo = (kind: string) => Object.fromEntries(of("seo_texts", kind).map((r) => [s(r, "key"), { he: s(r, "text_he"), en: s(r, "text_en") }]));
  const faqs = shown("faq");
  const faqOf = (category: string, lang: Lang): Faq[] => faqs.filter((f) => f.category_id === category).map((f) => [s(f, `question_${lang}`), s(f, `answer_${lang}`)]);
  const categoryContent = Object.fromEntries(
    of("seo_texts", "category-page").map((r) => {
      const id = s(r, "key");
      const side = (lang: Lang) => ({ heading: s(r, `heading_${lang}`), text: s(r, `text_${lang}`).split("\n"), faq: faqOf(id, lang) });
      return [id, { he: side("he"), en: side("en") }];
    }),
  );
  const onPage = faqs.filter((f) => f.page_group && categoryContent[s(f, "category_id")]).sort((a, b) => (a.page_order as number) - (b.page_order as number));
  const faqPage = [...Map.groupBy(onPage, (f) => s(f, "page_group"))].map(([id, items]) => ({
    id,
    items: items.map((f): [string, number] => [s(f, "category_id"), faqs.filter((o) => o.category_id === f.category_id).indexOf(f)]),
  }));

  const dictionary = (lang: Lang) => {
    const tree: Tree = {};
    // A hidden text is empty; a hidden entry of a list leaves the list.
    const all = [...rows.ui_texts, ...rows.seo_texts.filter((r) => r.kind === "site")];
    for (const r of all) {
      const key = s(r, "key");
      const inList = /\.\d+(\.|$)/.test(key);
      place(tree, key, r.visible !== false ? s(r, `text_${lang}`) : inList ? undefined : "");
    }
    place(tree, "guides.items", undefined);
    const built = lists(tree) as Content["dictionaries"]["he"];
    built.guides = { ...built.guides, items: guides.map((g) => g.title[lang] || g.title.he), steps: guides.map((g) => g.steps[lang]) };
    return built;
  };

  // Every row, hidden ones too: a part switched off is not one that was never listed.
  const sections = rows.home_sections.filter((r) => r.kind === "section");
  const listed = new Set(sections.map((r) => r.key));
  const homeSections = [...sections.filter((r) => r.visible !== false).map((r) => s(r, "key")), ...homeSectionIds.filter((id) => !listed.has(id))];

  return {
    ...(sections.length ? { homeSections } : {}),
    categories,
    brands,
    models,
    kits,
    materials: options("materials"),
    finishes: options("finishes"),
    styles: options("styles") as Content["styles"],
    colors,
    spellings: Object.fromEntries(shown("search_spellings").map((r) => [s(r, "name"), r.spellings as string[]])),
    featuredProducts,
    navGroups: shown("menu_groups")
      .map((r) => ({ id: s(r, "id"), name: localized(r, "name"), categoryIds: (r.category_ids as string[]).filter((id) => hasCategory.has(id)), footerOrder: r.footer_order as number }))
      .filter((g) => g.categoryIds.length > 0),
    homeTiles: of("home_sections", "tile")
      .filter((r) => hasCategory.has(s(r, "key")))
      .map((r) => ({ link: s(r, "key"), name: localized(r, "name"), models: localized(r, "models"), categories: r.categories as string[] })),
    recentWork: of("home_sections", "work")
      .filter((r) => hasCategory.has(s(r, "category_id")))
      .map((r) => ({ n: Number(r.key), vehicle: s(r, "vehicle"), category: s(r, "category_id"), ...given({ model: r.model_id as string }) })),
    homeMedia: {
      categories: picture<string>("home-category"),
      work: picture<string>("home-work"),
      custom: picture<string>("home-custom").custom ?? null,
      hero: Object.values(picture<Content["homeMedia"]["hero"][number]>("hero")),
    },
    guides,
    videos: {
      installs: of("videos", "install").map((r) => ({ url: s(r, "url"), thumbnail: s(r, "thumbnail") ?? "", handle: s(r, "handle"), title: localized(r, "title") })),
      guide: (of("videos", "guide")[0]?.url as string) ?? "",
      install: (of("videos", "install-banner")[0]?.url as string) ?? "",
    },
    categoryContent,
    faqPage,
    categoryText: seo("category"),
    brandText: seo("brand"),
    modelContent: seo("model"),
    terms: {
      he: shown("terms").map((r) => ({ title: s(r, "title_he"), paragraphs: r.paragraphs_he as string[] })),
      en: shown("terms").map((r) => ({ title: (r.title_en ?? r.title_he) as string, paragraphs: (r.paragraphs_en ?? r.paragraphs_he) as string[] })),
    },
    business: { phone: value("phone"), street: localizedContact("street"), city: localizedContact("city"), postalCode: value("postalCode"), country: value("country") },
    social: Object.fromEntries(["facebook", "instagram", "tiktok", "youtube", "whatsapp"].map((id) => [id, value(`social.${id}`)])) as Content["social"],
    whatsappNumber: value("whatsappNumber"),
    dictionaries: { he: dictionary("he"), en: dictionary("en") },
    partPhotos: picture("part-photo"),
    partPicks: Object.fromEntries(shown("products").filter((r) => r.part).map((r) => [s(r, "design_code"), s(r, "part")])),
    vehiclePhotos: picture("vehicle-photo"),
    tempImages: picture("temp-image"),
    demoRenders: picture("demo-render"),
    demoSources: picture("demo-source"),
  };
}

export const twoToneColors = (colors: Content["colors"]) => twoTone(colors, colors.filter((c) => !c.bodyOnly));
