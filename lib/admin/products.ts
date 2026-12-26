/** Products as the admin lists and edits them: straight from the database, hidden ones too. */
import "server-only";
import type { PoolClient } from "pg";
import * as z from "zod";
import type { Row } from "../content/tables";
import { change, insert, Invalid, remove, reorder, select, update, type Part } from "./changes";
import { adminPool } from "./db";
import { needed, parse, picture, price, text, years, yearsText } from "./fields";
import type { Actor } from "./users";

export const productTypes = { "": "עיצוב", set: "סט מלא", oem: "סט כמו מקורי", item: "מוצר אחר" } as const;

export type ProductDraft = {
  id?: string;
  nameHe: string; nameEn: string; descriptionHe: string; descriptionEn: string;
  seoTitleHe: string; seoTitleEn: string; seoDescriptionHe: string; seoDescriptionEn: string;
  categoryId: string; type: string; style: string; brandId: string; general: boolean; modelIds: string[];
  versions: string; confirmVersion: boolean; years: string; materialIds: string[]; finishIds: string[];
  price: string;
  /** A price of its own for each colour; else `price` is every colour's. */
  separatePrices: boolean;
  variants: { color: string; coverage: string; image: string; price: string }[];
  choices: { choice: string; name: string; price: string }[];
  pictures: string[];
  visible: boolean;
  /** Its place among its category's products, from 1. */
  position: number;
};

const real = (src: unknown) => typeof src === "string" && src !== "" && !src.startsWith("/images/kit-");

export type ProductRow = {
  id: string; slug: string; name: string; code: string; picture: string; visible: boolean;
  categoryId: string; brandIds: string[]; type: string; models: string; price: number | null; noPicture: boolean;
  /** When the colours or options cost differently: from and to, without the ones priced on request. */
  range?: number[];
};

/** `shown` gives the picture the site uses for a product that has none of its own. */
export async function listProducts(shown: (id: string) => string | undefined): Promise<ProductRow[]> {
  const pool = adminPool();
  const [products, prices, designs, models] = await Promise.all(
    ["SELECT * FROM products ORDER BY sort_order, id", "SELECT * FROM prices WHERE visible", "SELECT * FROM designs WHERE visible ORDER BY sort_order", "SELECT id, name_he, brand_id FROM models"].map(
      async (sql) => (await pool.query(sql)).rows as Row[],
    ),
  );
  const modelById = new Map(models.map((m) => [m.id as string, m] as const));
  return products.map((p) => {
    const id = p.id as string;
    const own = prices.filter((r) => r.product_id === id);
    const fits = (p.model_ids as string[]).map((m) => modelById.get(m)).filter((m): m is Row => m !== undefined);
    const first = [p.flat_image, ...designs.filter((d) => d.product_id === id).map((d) => d.image), ...(p.installed_photos as string[])].find(real) as string | undefined;
    const amounts = amountsOf(own, designs.filter((d) => d.product_id === id));
    const priced = amounts.filter((a) => a !== undefined);
    const same = new Set(amounts).size <= 1;
    return {
      id,
      slug: p.slug as string,
      name: p.name_he as string,
      code: p.design_code as string,
      picture: first ?? shown(id) ?? "",
      visible: Boolean(p.visible),
      categoryId: p.category_id as string,
      brandIds: [...new Set([p.brand_id as string, ...fits.map((m) => m.brand_id as string)].filter(Boolean))],
      type: (p.type as string) ?? "",
      models: p.general ? "לכל הכלים" : fits.map((m) => m.name_he as string).join(", "),
      price: same ? (priced[0] ?? null) : null,
      range: same ? undefined : [Math.min(...priced), Math.max(...priced)],
      noPicture: !first,
    };
  });
}

/** What is paid for each way the product is sold: by colour, else by door option, else the one price. */
function amountsOf(prices: Row[], designs: Row[]): (number | undefined)[] {
  const amount = (kind: string, ref: string) => prices.find((p) => p.kind === kind && p.ref === ref)?.amount as number | undefined;
  if (designs.length) return designs.map((d) => amount("variant", `${d.color_id}|${d.coverage}`));
  const choices = prices.filter((p) => p.kind === "choice");
  return choices.length ? choices.map((p) => p.amount as number) : [amount("base", "")];
}

/** A description keeps "450 ₪" as {price:5}, so a new price reaches it; the admin sees the number. */
const showPrices = (value: string, currency: string, sold: Map<number, number>) => value.replace(/\{price:(\d+)\}/g, (all, id) => (sold.has(Number(id)) ? `${sold.get(Number(id))} ${currency}` : all));
function keepPrices(value: string, currency: string, sold: Map<number, number>[]) {
  for (const prices of sold) for (const [id, amount] of prices) value = value.replace(new RegExp(`(?<![\\d{:.])${String(amount).replace(".", "\\.")} ${currency}`, "g"), `{price:${id}}`);
  return value;
}

async function rowsOf(client: PoolClient, id: string) {
  const [product] = await select(client, "products", { id });
  if (!product) throw new Invalid({ form: "המוצר לא נמצא. אולי נמחק." });
  const where = { product_id: id };
  return { product, prices: await select(client, "prices", where), designs: await select(client, "designs", where), choices: await select(client, "product_choices", where) };
}

/** What each catalog number of the product now costs. */
function soldPrices(product: Row, prices: Row[], choices: Row[]) {
  const sold = new Map<number, number>();
  const base = prices.find((p) => p.kind === "base")?.amount as number | undefined;
  if (product.catalog_id && base !== undefined) sold.set(product.catalog_id as number, base);
  for (const c of choices) {
    const amount = prices.find((p) => p.kind === "choice" && p.ref === c.choice)?.amount as number | undefined;
    if (amount !== undefined) sold.set(c.catalog_id as number, amount);
  }
  return sold;
}

export async function getDraft(id: string): Promise<ProductDraft & { slug: string }> {
  const client = await adminPool().connect();
  try {
    const { product: p, prices, designs, choices } = await rowsOf(client, id);
    const siblings = await select(client, "products", { category_id: p.category_id });
    const sold = soldPrices(p, prices, choices);
    const s = (column: string) => (p[column] as string) ?? "";
    const amount = (kind: string, ref: string) => String(prices.find((r) => r.kind === kind && r.ref === ref)?.amount ?? "");
    const variants = designs.map((d) => ({ color: d.color_id as string, coverage: d.coverage as string, image: d.image as string, price: amount("variant", `${d.color_id}|${d.coverage}`) }));
    return {
      id, slug: s("slug"),
      nameHe: s("name_he"), nameEn: s("name_en"), descriptionHe: s("description_he"), descriptionEn: s("description_en"),
      seoTitleHe: s("seo_title_he"), seoTitleEn: s("seo_title_en"),
      seoDescriptionHe: showPrices(s("seo_description_he"), "₪", sold), seoDescriptionEn: showPrices(s("seo_description_en"), "ILS", sold),
      categoryId: s("category_id"), type: s("type"), style: s("style"), brandId: s("brand_id"), general: Boolean(p.general), modelIds: p.model_ids as string[],
      versions: ((p.versions as string[] | null) ?? []).join(", "), confirmVersion: Boolean(p.confirm_version), years: yearsText(p.years),
      materialIds: p.material_ids as string[], finishIds: p.finish_ids as string[],
      ...(() => {
        const each = variants.map((v) => v.price);
        const separate = new Set(each).size > 1;
        return { price: variants.length && !separate ? each[0] : amount("base", ""), separatePrices: separate };
      })(),
      variants,
      choices: choices.map((c) => ({ choice: c.choice as string, name: c.name_he as string, price: amount("choice", c.choice as string) })),
      // With colours, the main picture is the first colour's.
      pictures: [...(variants.length ? [] : [s("flat_image")]), ...(p.installed_photos as string[])].filter(Boolean),
      visible: Boolean(p.visible),
      position: siblings.findIndex((r) => r.id === id) + 1,
    };
  } finally {
    client.release();
  }
}

const schema = z.object({
  id: z.string().max(100).optional(),
  nameHe: needed("שם בעברית"), nameEn: text("שם באנגלית", 200),
  descriptionHe: text("תיאור בעברית", 4000), descriptionEn: text("תיאור באנגלית", 4000),
  seoTitleHe: text("כותרת לגוגל בעברית", 200), seoTitleEn: text("כותרת לגוגל באנגלית", 200),
  seoDescriptionHe: text("תיאור לגוגל בעברית", 500), seoDescriptionEn: text("תיאור לגוגל באנגלית", 500),
  categoryId: z.string().min(1, "בחרו קטגוריה"),
  type: z.enum(["", "set", "oem", "item"]),
  style: z.string().max(40), brandId: z.string().max(100), general: z.boolean(), modelIds: z.array(z.string().max(100)).max(200),
  versions: text("גרסאות", 500), confirmVersion: z.boolean(), years: text("שנים", 200),
  materialIds: z.array(z.string().max(60)).max(30), finishIds: z.array(z.string().max(60)).max(30),
  price: text("מחיר", 20),
  separatePrices: z.boolean(),
  variants: z.array(z.object({ color: z.string().min(1, "בחרו צבע").max(80), coverage: z.enum(["", "full", "partial"]), image: z.union([z.literal(""), picture]), price: text("מחיר", 20) })).max(100),
  choices: z.array(z.object({ choice: z.enum(["without", "with"]), name: z.string().max(200), price: text("מחיר", 20) })).max(2),
  pictures: z.array(picture).max(40, "עד 40 תמונות"),
  visible: z.boolean(),
  position: z.number().int().min(1).max(100_000),
});

async function ids(client: PoolClient, sql: string) {
  return new Set((await client.query(sql)).rows.map((r) => r.id as string));
}

/** The next free catalog number; ours start far above the CRM's. */
async function freeNumber(client: PoolClient) {
  const { rows } = await client.query("SELECT greatest(coalesce((SELECT max(catalog_id) FROM products), 0), coalesce((SELECT max(catalog_id) FROM product_choices), 0), 9999) + 1 AS n");
  return Number(rows[0].n);
}

const productParts = (id: string): Part[] => [
  { table: "products", where: { id } },
  ...(["prices", "designs", "product_choices"] as const).map((table) => ({ table, where: { product_id: id } })),
];
/** Where the products of these categories stand, for undo. */
const orderPart = (categories: string[]): Part => ({ table: "products", where: { category_id: categories }, columns: ["sort_order"] });
const last = async (client: PoolClient) => Number((await client.query("SELECT coalesce(max(sort_order), 0) + 10 AS n FROM products")).rows[0].n);

export async function saveProduct(actor: Actor, input: unknown) {
  const d = parse(schema, input);
  return change(actor, async (client, log) => {
    const [category] = await select(client, "categories", { id: d.categoryId });
    if (!category) throw new Invalid({ categoryId: "בחרו קטגוריה" });
    const models = await ids(client, "SELECT id FROM models");
    const brands = await ids(client, "SELECT id FROM brands");
    const colours = await ids(client, "SELECT id FROM colours");
    if (d.modelIds.some((m) => !models.has(m))) throw new Invalid({ modelIds: "אחד הדגמים כבר לא קיים. רעננו את הדף." });
    if (d.brandId && !brands.has(d.brandId)) throw new Invalid({ brandId: "בחרו יצרן מהרשימה" });
    // A two-colour version is named "<body>-<accent>".
    const known = (color: string) => colours.has(color) || [...colours].some((body) => color.startsWith(`${body}-`) && colours.has(color.slice(body.length + 1)));
    const keys = d.variants.map((v) => `${v.color}|${v.coverage}`);
    if (d.variants.some((v) => !known(v.color))) throw new Invalid({ variants: "בחרו צבע מהרשימה" });
    if (new Set(keys).size !== keys.length) throw new Invalid({ variants: "אותו צבע מופיע פעמיים" });

    const isNew = !d.id;
    const old = isNew ? undefined : await rowsOf(client, d.id!);
    const number = old ? (old.product.catalog_id as number | null) : await freeNumber(client);
    const id = d.id ?? `akr-${number}`;
    const categories = [...new Set([d.categoryId, ...(old ? [old.product.category_id as string] : [])])];
    await log({ action: isNew ? "item_added" : "item_saved", type: "product", id, name: d.nameHe }, [...productParts(id), orderPart(categories)]);

    const choiceAmounts = d.choices.map((c, i) => ({ ...c, amount: price(c.price, `choices.${i}.price`) }));
    if (choiceAmounts.some((c) => c.amount === undefined)) throw new Invalid({ "choices.0.price": "צריך מחיר לשתי האפשרויות" });
    const variantAmounts = d.variants.map((v, i) => (d.separatePrices ? price(v.price, `variants.${i}.price`) : price(d.price, "price")));
    const priced = variantAmounts.filter((a) => a !== undefined);
    // With colours, the product's own price is the lowest of theirs.
    const base = d.choices.length ? choiceAmounts.find((c) => c.choice === "without")?.amount : d.variants.length ? (priced.length ? Math.min(...priced) : undefined) : price(d.price, "price");
    const sold = new Map<number, number>();
    if (number && base !== undefined) sold.set(number, base);
    for (const c of old?.choices ?? []) {
      const amount = choiceAmounts.find((a) => a.choice === c.choice)?.amount;
      if (amount !== undefined) sold.set(c.catalog_id as number, amount);
    }
    const before = old && !old.product.is_sample ? soldPrices(old.product, old.prices, old.choices) : new Map<number, number>();
    const kept = (value: string, currency: string) => (old?.product.is_sample ? value : keepPrices(value, currency, [before, sold]));
    const or = (value: string, other: string) => value || other;
    const none = (value: string) => value || null;

    const row: Row = {
      category_id: d.categoryId, type: none(d.type), style: none(d.style), brand_id: none(d.brandId), general: d.general, model_ids: d.modelIds,
      versions: d.versions ? d.versions.split(",").map((v) => v.trim()).filter(Boolean) : null, confirm_version: d.confirmVersion, years: years(d.years),
      name_he: d.nameHe, name_en: none(d.nameEn), description_he: d.descriptionHe, description_en: none(d.descriptionEn),
      seo_title_he: or(d.seoTitleHe, d.nameHe), seo_title_en: none(or(d.seoTitleEn, d.nameEn)),
      seo_description_he: kept(or(d.seoDescriptionHe, or(d.descriptionHe, d.nameHe).slice(0, 160)), "₪"),
      seo_description_en: none(kept(or(d.seoDescriptionEn, or(d.descriptionEn, d.nameEn).slice(0, 160)), "ILS")),
      material_ids: d.materialIds, finish_ids: d.finishIds, visible: d.visible,
      flat_image: d.variants.length ? d.variants[0].image : (d.pictures[0] ?? ""),
      installed_photos: d.variants.length ? d.pictures : d.pictures.slice(1),
    };
    if (old) await update(client, "products", { id }, row);
    else {
      const slug = `${(d.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || (category.slug as string))}-${number}`;
      await insert(client, "products", { ...row, id, slug, catalog_id: number, design_code: `AKR-${number}`, is_sample: false, is_custom_made: false, created_at: new Date().toISOString().slice(0, 10), sort_order: await last(client) });
    }

    await remove(client, "prices", { product_id: id });
    await remove(client, "designs", { product_id: id });
    const put = (kind: string, ref: string, amount: number | undefined) => amount !== undefined && insert(client, "prices", { product_id: id, kind, ref, amount });
    await put("base", "", base);
    for (const [i, v] of d.variants.entries()) {
      await insert(client, "designs", { product_id: id, color_id: v.color, coverage: v.coverage, image: v.image, sort_order: (i + 1) * 10 });
      await put("variant", `${v.color}|${v.coverage}`, variantAmounts[i]);
    }
    for (const c of choiceAmounts) await put("choice", c.choice, c.amount);

    const order = (await select(client, "products", { category_id: d.categoryId })).map((r) => r.id as string);
    const at = order.indexOf(id);
    const to = Math.min(d.position, order.length) - 1;
    if (at !== to) {
      order.splice(to, 0, ...order.splice(at, 1));
      await reorder(client, "products", order);
    }
    const [saved] = await select(client, "products", { id });
    return { id, slug: saved.slug as string };
  });
}

/** Price and visibility, from the list: all the changed lines at once, each logged on its own. */
export async function quickSave(actor: Actor, input: unknown) {
  const lines = parse(z.array(z.object({ id: z.string().max(100), price: text("מחיר", 20).optional(), visible: z.boolean().optional() })).min(1).max(500), input);
  let shown = true;
  for (const line of lines) {
    const done = await change(actor, async (client, log) => {
      const { product, prices, designs, choices } = await rowsOf(client, line.id);
      await log({ action: "item_saved", type: "product", id: line.id, name: product.name_he as string }, productParts(line.id));
      if (line.visible !== undefined) await update(client, "products", { id: line.id }, { visible: line.visible });
      if (line.price !== undefined) {
        if (new Set(amountsOf(prices, designs)).size > 1) throw new Invalid({ [line.id]: `${product.name_he}: יש כמה מחירים. שנו אותם בדף המוצר.` });
        const amount = price(line.price, line.id);
        if (amount === undefined && choices.length) throw new Invalid({ [line.id]: `${product.name_he}: צריך מחיר לשתי האפשרויות` });
        await remove(client, "prices", { product_id: line.id });
        // One price everywhere it is sold by.
        const refs = [["base", ""], ...designs.map((d) => ["variant", `${d.color_id}|${d.coverage}`]), ...choices.map((c) => ["choice", c.choice as string])];
        if (amount !== undefined) for (const [kind, ref] of refs) await insert(client, "prices", { product_id: line.id, kind, ref, amount });
      }
    });
    shown &&= done.shown;
  }
  return shown;
}

export async function duplicateProduct(actor: Actor, id: string) {
  return change(actor, async (client, log) => {
    const { product, prices, designs, choices } = await rowsOf(client, id);
    const number = await freeNumber(client);
    const copy = `akr-${number}`;
    const name = `${product.name_he} (עותק)`;
    await log({ action: "item_duplicated", type: "product", id: copy, name }, productParts(copy));
    const slug = `${String(product.slug).replace(/-\d+$/, "")}-${number}`;
    // Hidden until it is made its own.
    await insert(client, "products", { ...product, id: copy, slug, catalog_id: number, design_code: `AKR-${number}`, name_he: name, visible: false, sort_order: await last(client) });
    for (const row of prices) await insert(client, "prices", { ...row, product_id: copy });
    for (const row of designs) await insert(client, "designs", { ...row, product_id: copy });
    for (const [i, row] of choices.entries()) await insert(client, "product_choices", { ...row, product_id: copy, catalog_id: number + i + 1, design_code: `AKR-${number + i + 1}` });
    return { id: copy };
  });
}

export async function deleteProduct(actor: Actor, id: string) {
  return change(actor, async (client, log) => {
    const { product } = await rowsOf(client, id);
    await log({ action: "item_deleted", type: "product", id, name: product.name_he as string }, productParts(id));
    for (const table of ["prices", "designs", "product_choices"] as const) await remove(client, table, { product_id: id });
    await remove(client, "products", { id });
  });
}
