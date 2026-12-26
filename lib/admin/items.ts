/** Categories, brands and models. */
import "server-only";
import type { PoolClient } from "pg";
import * as z from "zod";
import { loadContent } from "../content/store";
import type { Row } from "../content/tables";
import { vehicleDrawing } from "../picture-kind";
import { placeholderFor } from "../seo";
import { brandPicture, modelPicture } from "../stock";
import { tempImage } from "../temp";
import { change, insert, Invalid, remove, reorder, select, update, type Part } from "./changes";
import { adminPool } from "./db";
import { needed, parse, picture, slugify, text, years, yearsText } from "./fields";
import type { Actor } from "./users";

export const kinds = { categories: "קטגוריה", brands: "יצרן", models: "דגם" } as const;
export type ItemKind = keyof typeof kinds;
export const isKind = (value: string): value is ItemKind => value in kinds;

export type ItemDraft = {
  id?: string;
  nameHe: string; nameEn: string; descriptionHe: string; descriptionEn: string;
  headingHe: string; headingEn: string; seoTitleHe: string; seoTitleEn: string; seoDescriptionHe: string; seoDescriptionEn: string;
  alias: string; categoryId: string; brandId: string; years: string; menuGroup: string;
  picture: string; visible: boolean;
};
export const emptyItem: ItemDraft = {
  nameHe: "", nameEn: "", descriptionHe: "", descriptionEn: "", headingHe: "", headingEn: "", seoTitleHe: "", seoTitleEn: "", seoDescriptionHe: "", seoDescriptionEn: "",
  alias: "", categoryId: "", brandId: "", years: "", menuGroup: "", picture: "", visible: true,
};

/** Addresses the site already uses for other pages. */
const reserved = new Set(["he", "en", "api", "admin", "supplier", "login", "media", "images", "videos", "kits", "cart", "checkout", "contact", "custom-design", "faq", "installation", "photo-credits", "search", "terms", "sets"]);

/** Where each kind keeps its picture. A brand has one in every vehicle type. */
async function pictureKeys(client: PoolClient, kind: ItemKind, item: { id: string; slug: string }) {
  if (kind === "categories") return { kind: "home-category", keys: [item.slug] };
  if (kind === "models") return { kind: "vehicle-photo", keys: [item.id] };
  const categories = await select(client, "categories");
  return { kind: "vehicle-photo", keys: [item.id, ...categories.map((c) => `${c.slug}-${item.slug}`)] };
}
const srcOf = (data: unknown) => (typeof data === "string" ? data : ((data as { src?: string } | null)?.src ?? ""));

/** What the site shows for an item without a picture of its own. */
async function shownNow(client: PoolClient, kind: ItemKind, item: { id: string; slug: string; categoryId: string }): Promise<string> {
  if (kind === "categories") {
    const tile = (await select(client, "home_sections", { kind: "tile", key: item.slug })).length > 0;
    return (tile ? (tempImage(`category-${item.slug}`) ?? placeholderFor("/images/vehicle.jpg")) : tempImage(`banner-${item.slug}`)) ?? "";
  }
  if (kind === "models") return (await modelPicture(item.id))?.image ?? vehicleDrawing(item.categoryId);
  // A brand has a tile in each vehicle type it has models in: the first of them.
  const [model] = await select(client, "models", { brand_id: item.id });
  if (!model) return "";
  const [category] = await select(client, "categories", { id: model.category_id as string });
  return (await brandPicture(category.id as string, item.id, tempImage(`brand-${category.slug}-${item.slug}`))).image;
}

export type ItemRow = { id: string; name: string; note: string; categoryId: string; picture: string; visible: boolean };

export async function listItems(kind: ItemKind): Promise<ItemRow[]> {
  await loadContent();
  const client = await adminPool().connect();
  try {
    const rows = await select(client, kind);
    const pictures = await select(client, "pictures", { kind: ["home-category", "vehicle-photo"] });
    const brands = new Map((await select(client, "brands")).map((b) => [b.id, b.name_he as string]));
    const categories = new Map((await select(client, "categories")).map((c) => [c.id, c.name_he as string]));
    const found = [];
    for (const r of rows.filter((r) => !r.whole_brand)) {
      const where = await pictureKeys(client, kind, r as { id: string; slug: string });
      found.push({
        id: r.id as string,
        name: r.name_he as string,
        note: kind === "models" ? `${brands.get(r.brand_id) ?? ""} · ${categories.get(r.category_id) ?? ""}` : "",
        categoryId: (r.category_id as string) ?? "",
        picture: srcOf(pictures.find((p) => p.kind === where.kind && where.keys.includes(p.key as string))?.data) || (await shownNow(client, kind, { id: r.id as string, slug: r.slug as string, categoryId: (r.category_id as string) ?? "" })),
        visible: Boolean(r.visible),
      });
    }
    return found;
  } finally {
    client.release();
  }
}

export async function getItem(kind: ItemKind, id: string): Promise<(ItemDraft & { slug: string; current?: string }) | undefined> {
  await loadContent();
  const client = await adminPool().connect();
  try {
    const [r] = await select(client, kind, { id });
    if (!r) return undefined;
    const s = (column: string) => (r[column] as string) ?? "";
    const where = await pictureKeys(client, kind, { id, slug: s("slug") });
    const found = await select(client, "pictures", { kind: where.kind, key: where.keys });
    const groups = kind === "categories" ? await select(client, "menu_groups") : [];
    return {
      ...emptyItem,
      id, slug: s("slug"),
      nameHe: s("name_he"), nameEn: s("name_en"), descriptionHe: s("description_he"), descriptionEn: s("description_en"),
      headingHe: s("heading_he"), headingEn: s("heading_en"), seoTitleHe: s("seo_title_he"), seoTitleEn: s("seo_title_en"), seoDescriptionHe: s("seo_description_he"), seoDescriptionEn: s("seo_description_en"),
      alias: s("alias"), categoryId: s("category_id"), brandId: s("brand_id"), years: yearsText(r.years),
      menuGroup: (groups.find((g) => (g.category_ids as string[]).includes(id))?.id as string) ?? "",
      picture: srcOf(found[0]?.data),
      current: srcOf(found[0]?.data) ? undefined : await shownNow(client, kind, { id, slug: s("slug"), categoryId: s("category_id") }),
      visible: Boolean(r.visible),
    };
  } finally {
    client.release();
  }
}

const schema = z.object({
  id: z.string().max(100).optional(),
  nameHe: needed("שם בעברית"), nameEn: needed("שם באנגלית"),
  descriptionHe: text("תיאור בעברית", 4000), descriptionEn: text("תיאור באנגלית", 4000),
  headingHe: text("כותרת הדף בעברית", 200), headingEn: text("כותרת הדף באנגלית", 200),
  seoTitleHe: text("כותרת לגוגל בעברית", 200), seoTitleEn: text("כותרת לגוגל באנגלית", 200),
  seoDescriptionHe: text("תיאור לגוגל בעברית", 500), seoDescriptionEn: text("תיאור לגוגל באנגלית", 500),
  alias: text("כינוי", 100), categoryId: z.string().max(100), brandId: z.string().max(100), years: text("שנים", 200), menuGroup: z.string().max(100),
  picture: z.union([z.literal(""), picture]), visible: z.boolean(),
});

export async function saveItem(actor: Actor, kind: ItemKind, input: unknown) {
  if (!isKind(kind)) throw new Invalid({ form: "סוג לא מוכר" });
  const d = parse(schema, input);
  return change(actor, async (client, log) => {
    const rows = await select(client, kind);
    const old = d.id ? rows.find((r) => r.id === d.id) : undefined;
    if (d.id && !old) throw new Invalid({ form: "הפריט לא נמצא." });
    let slug = old?.slug as string;
    let id = d.id!;
    if (!old) {
      slug = slugify(d.nameEn);
      if (!slug) throw new Invalid({ nameEn: "שם באנגלית: כתבו אותיות באנגלית, מהן נבנית כתובת הדף" });
      id = kind === "models" ? `${d.brandId}-${slug}` : slug;
      const taken = rows.some((r) => r.id === id || (r.slug === slug && (kind !== "models" || (r.brand_id === d.brandId && r.category_id === d.categoryId))));
      if (taken || (kind === "categories" && reserved.has(slug))) throw new Invalid({ nameEn: "השם הזה באנגלית כבר תפוס. כתבו שם אחר." });
    }
    const where = await pictureKeys(client, kind, { id, slug });
    const parts: Part[] = [{ table: kind, where: { id } }, { table: "pictures", where: { kind: where.kind, key: where.keys } }];
    if (kind === "categories") parts.push({ table: "menu_groups", where: {} });
    await log({ action: old ? "item_saved" : "item_added", type: kind, id, name: d.nameHe }, parts);

    const or = (value: string, other: string) => value || other;
    const row: Row = { name_he: d.nameHe, name_en: d.nameEn, description_he: d.descriptionHe, description_en: d.descriptionEn || null, visible: d.visible };
    if (kind === "categories") {
      Object.assign(row, {
        heading_he: or(d.headingHe, d.nameHe), heading_en: or(d.headingEn, d.nameEn),
        seo_title_he: or(d.seoTitleHe, d.nameHe), seo_title_en: or(d.seoTitleEn, d.nameEn),
        seo_description_he: or(d.seoDescriptionHe, or(d.descriptionHe, d.nameHe).slice(0, 160)), seo_description_en: or(d.seoDescriptionEn, or(d.descriptionEn, d.nameEn).slice(0, 160)),
      });
    } else if (kind === "brands") row.alias = d.alias || null;
    else {
      if (!(await select(client, "brands", { id: d.brandId })).length) throw new Invalid({ brandId: "בחרו יצרן" });
      if (!(await select(client, "categories", { id: d.categoryId })).length) throw new Invalid({ categoryId: "בחרו קטגוריה" });
      Object.assign(row, { brand_id: d.brandId, category_id: d.categoryId, years: years(d.years) });
    }
    if (old) await update(client, kind, { id }, row);
    else await insert(client, kind, { ...row, id, slug, sort_order: Math.max(0, ...rows.map((r) => r.sort_order as number)) + 10 });

    // Only a changed picture is written, so a photo keeps its credit.
    const had = await select(client, "pictures", { kind: where.kind, key: where.keys });
    if (srcOf(had[0]?.data) !== d.picture) {
      await remove(client, "pictures", { kind: where.kind, key: where.keys });
      if (d.picture) for (const key of where.keys) await insert(client, "pictures", { kind: where.kind, key, data: kind === "categories" ? d.picture : { src: d.picture } });
    }
    if (kind === "categories") {
      for (const group of await select(client, "menu_groups")) {
        const listed = group.category_ids as string[];
        const next = group.id === d.menuGroup ? [...new Set([...listed, id])] : listed.filter((c) => c !== id);
        if (next.length !== listed.length) await update(client, "menu_groups", { id: group.id as string }, { category_ids: next });
      }
    }
    return { id, slug };
  });
}

/** The order and the hidden ones, as the list now shows them. */
export async function saveList(actor: Actor, kind: ItemKind, input: unknown) {
  if (!isKind(kind)) throw new Invalid({ form: "סוג לא מוכר" });
  const lines = parse(z.array(z.object({ id: z.string().max(100), visible: z.boolean() })).min(1).max(1000), input);
  const all = lines.map((l) => l.id);
  return change(actor, async (client, log) => {
    await log({ action: "order_changed", type: "list", id: kind, name: `רשימת ${kind === "categories" ? "הקטגוריות" : kind === "brands" ? "היצרנים" : "הדגמים"}` }, [
      { table: kind, where: { id: all }, columns: ["sort_order", "visible"] },
    ]);
    await reorder(client, kind, all);
    for (const line of lines) await update(client, kind, { id: line.id }, { visible: line.visible });
  });
}
