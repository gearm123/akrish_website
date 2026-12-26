/** Editing the catalog: every change, what is refused, and undo, on a throwaway local Postgres. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NetlifyDB } from "@netlify/database-dev";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const published = vi.hoisted(() => ({ times: 0 }));
vi.mock("../content/publish", () => ({ publish: async () => (published.times++, { ok: true, refreshed: [] }) }));
const role = vi.hoisted(() => ({ is: "admin" }));
vi.mock("./session", () => ({
  requireRole: async () => {
    if (role.is !== "admin") throw new Error("redirected");
    return { id: "u1", name: "Boss" };
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import { deleteAction, duplicateAction, quickSaveAction, saveItemAction, saveListAction, saveProductAction, undoAction } from "@/app/(panel)/admin/(shell)/content-actions";
import { readDatabase } from "../content/db";
import { activity } from "./activity";
import { adminPool } from "./db";
import { emptyItem, getItem, listItems } from "./items";
import { shrink } from "./picture";
import { getDraft, listProducts, type ProductDraft } from "./products";

let db: NetlifyDB;
let directory: string;

beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), "akrish-db-"));
  db = new NetlifyDB({ directory, logger: () => {} });
  process.env.NETLIFY_DB_URL = await db.start();
  await db.applyMigrations("netlify/database/migrations");
  vi.spyOn(console, "error").mockImplementation(() => {});
}, 120_000);

afterAll(async () => {
  await adminPool().end();
  await db?.stop();
  rmSync(directory, { recursive: true, force: true });
});

const one = async <T>(sql: string, values: unknown[] = []) => (await adminPool().query(sql, values)).rows[0] as T;
const site = async () => {
  const found = await readDatabase();
  if (found.status !== "ok") throw new Error(found.reason);
  return found.content;
};
const newest = async () => (await activity(1))[0];
/** Everything a product is, to compare before and after. */
const whole = async (id: string) =>
  Promise.all(["products", "prices", "designs", "product_choices"].map(async (t) => (await adminPool().query(`SELECT * FROM ${t} WHERE ${t === "products" ? "id" : "product_id"} = $1 ORDER BY 1, 2, 3`, [id])).rows.map((row) => ({ ...row, updated_at: null }))));

const draft = (over: Partial<ProductDraft> = {}): ProductDraft => ({
  nameHe: "סט בדיקה", nameEn: "Test set", descriptionHe: "", descriptionEn: "", seoTitleHe: "", seoTitleEn: "", seoDescriptionHe: "", seoDescriptionEn: "",
  categoryId: "off-road", type: "set", style: "", brandId: "", general: true, modelIds: [], versions: "", confirmVersion: false, years: "",
  materialIds: [], finishIds: [], price: "700", separatePrices: false, variants: [], choices: [], pictures: [], visible: true, position: 1, ...over,
});

describe("a product", () => {
  let id = "";

  it("is added with a page address of its own, in the place asked for", async () => {
    const done = await saveProductAction(draft());
    expect(done).toMatchObject({ ok: true, message: "נשמר ומופיע באתר" });
    id = done.id!;
    const kit = (await site()).kits.find((k) => k.id === id)!;
    expect(kit.slug).toMatch(/^test-set-\d+$/);
    expect(done.url).toBe(`/kits/${kit.slug}`);
    expect((await site()).kits.filter((k) => k.categoryId === "off-road")[0].id).toBe(id);
    expect([kit.price, kit.seoTitle.he]).toEqual([700, "סט בדיקה"]);
    expect((await one<{ seo_description_he: string }>("SELECT seo_description_he FROM products WHERE id = $1", [id])).seo_description_he).toBe("סט בדיקה");
  });

  it("refuses wrong or missing fields, in Hebrew, and changes nothing", async () => {
    const before = await whole(id);
    const times = published.times;
    for (const [over, field] of [[{ nameHe: "" }, "nameHe"], [{ price: "abc" }, "price"], [{ price: "-5" }, "price"], [{ categoryId: "no-such" }, "categoryId"], [{ years: "2020-2010" }, "years"], [{ pictures: ["javascript:alert(1)"] }, "pictures.0"], [{ variants: [{ color: "no-such", coverage: "", image: "", price: "" }] }, "variants"]] as const) {
      const done = await saveProductAction({ ...draft(over as Partial<ProductDraft>), id });
      expect([done.ok, Object.keys(done.fields ?? {})], JSON.stringify(over)).toEqual([false, [field]]);
      expect(done.message).toMatch(/[א-ת]/);
    }
    expect(await whole(id)).toEqual(before);
    expect(published.times).toBe(times);
  });

  it("changes price and visibility from the list, and undoes the last change only", async () => {
    const before = await whole(id);
    expect((await quickSaveAction([{ id, price: "850", visible: false }])).ok).toBe(true);
    expect((await site()).kits.some((k) => k.id === id)).toBe(false);
    expect((await listProducts(() => undefined)).find((p) => p.id === id)).toMatchObject({ price: 850, visible: false, noPicture: true });
    const first = await newest();
    expect((await quickSaveAction([{ id, visible: true }])).ok).toBe(true);
    expect((await undoAction(first.id)).ok).toBe(false);
    const second = await newest();
    expect((await activity(10)).find((e) => e.id === first.id)!.undoable).toBe(false);
    expect((await undoAction(second.id)).ok).toBe(true);
    expect((await getDraft(id)).visible).toBe(false);
    expect((await newest()).undoable).toBe(false);
    await adminPool().query("UPDATE products SET visible = true WHERE id = $1", [id]);
    await adminPool().query("UPDATE prices SET amount = 700 WHERE product_id = $1", [id]);
    expect((await whole(id))[1].map((p) => p.amount)).toEqual(before[1].map((p) => p.amount));
  });

  it("takes colours, each with its price and picture", async () => {
    const variants = [{ color: "black-red", coverage: "full", image: "/media/0123456789abcdef0123.webp", price: "900" }];
    const done = await saveProductAction(draft({ id, variants, separatePrices: true, pictures: ["/images/demo/x.webp"] }));
    expect(done.ok, done.message).toBe(true);
    const kit = (await site()).kits.find((k) => k.id === id)!;
    expect(kit.variants).toEqual([{ color: "black-red", coverage: "full", image: variants[0].image, price: 900 }]);
    expect([kit.flatImage, kit.installedPhotos]).toEqual([variants[0].image, ["/images/demo/x.webp"]]);
  });

  it("keeps a price written in a description up to date", async () => {
    const { id: real } = await one<{ id: string }>("SELECT p.id FROM products p WHERE seo_description_he LIKE '%{price:%' AND NOT is_sample AND NOT EXISTS (SELECT 1 FROM prices x WHERE x.product_id = p.id AND kind <> 'base') LIMIT 1");
    const before = await getDraft(real);
    expect(before.seoDescriptionHe).toContain(`${before.price} ₪`);
    const done = await saveProductAction({ ...before, price: "1234" });
    expect(done.ok, done.message).toBe(true);
    expect((await site()).kits.find((k) => k.id === real)!.seoDescription.he).toContain("1234 ₪");
    expect((await undoAction((await newest()).id)).ok).toBe(true);
    expect((await getDraft(real)).seoDescriptionHe).toBe(before.seoDescriptionHe);
  });

  it("saves every existing product as it is without changing what the site shows", async () => {
    const before = (await site()).kits;
    const { rows } = await adminPool().query("SELECT id FROM products WHERE id <> $1", [id]);
    for (const row of rows) {
      const done = await saveProductAction(await getDraft(row.id));
      expect(done.ok, `${row.id}: ${done.message}`).toBe(true);
    }
    expect((await site()).kits).toEqual(before);
  }, 120_000);

  it("is duplicated hidden, deleted, and brought back", async () => {
    const copy = (await duplicateAction(id)).id!;
    expect((await getDraft(copy)).visible).toBe(false);
    const before = await whole(id);
    expect((await deleteAction(id)).ok).toBe(true);
    expect((await whole(id)).flat()).toEqual([]);
    expect((await undoAction((await newest()).id)).ok).toBe(true);
    expect(await whole(id)).toEqual(before);
    // Undoing an addition removes it.
    await duplicateAction(copy);
    const added = await newest();
    const count = async () => (await listProducts(() => undefined)).length;
    const had = await count();
    await undoAction(added.id);
    expect(await count()).toBe(had - 1);
  });
});

describe("categories, brands and models", () => {
  it("are added, listed in a new order, hidden and undone", async () => {
    const added = await saveItemAction("categories", { ...emptyItem, nameHe: "טרקטורים", nameEn: "Tractors", menuGroup: (await one<{ id: string }>("SELECT id FROM menu_groups ORDER BY sort_order LIMIT 1")).id, picture: "/media/0123456789abcdef0123.webp" });
    expect(added).toMatchObject({ ok: true, id: "tractors", url: "/tractors" });
    let content = await site();
    expect(content.categories.at(-1)!.id).toBe("tractors");
    expect(content.navGroups[0].categoryIds).toContain("tractors");
    expect(content.homeMedia.categories.tractors).toBe("/media/0123456789abcdef0123.webp");

    const list = (await listItems("categories")).map(({ id, visible }) => ({ id, visible }));
    const order = [list.at(-1)!, ...list.slice(0, -1)];
    expect((await saveListAction("categories", order.map((l) => ({ ...l, visible: l.id !== "atv" })))).ok).toBe(true);
    content = await site();
    expect(content.categories[0].id).toBe("tractors");
    expect(content.categories.some((c) => c.id === "atv")).toBe(false);
    await undoAction((await newest()).id);
    expect((await listItems("categories")).map(({ id, visible }) => ({ id, visible }))).toEqual(list);

    const edit = (await getItem("categories", "tractors"))!;
    await saveItemAction("categories", { ...edit, nameHe: "טרקטורונים חדשים", picture: "" });
    await undoAction((await newest()).id);
    expect((await getItem("categories", "tractors"))!).toEqual(edit);
  });

  it("add a brand and a model of it", async () => {
    const brand = await saveItemAction("brands", { ...emptyItem, nameHe: "בדיקה", nameEn: "Checko", picture: "/media/0123456789abcdef0123.webp" });
    expect(brand.id).toBe("checko");
    const model = await saveItemAction("models", { ...emptyItem, nameHe: "X1", nameEn: "X1", brandId: "checko", categoryId: "off-road", years: "2020-" });
    expect(model.id).toBe("checko-x1");
    const content = await site();
    expect(content.models.find((m) => m.id === "checko-x1")!.years).toEqual([[2020]]);
    expect(content.vehiclePhotos["off-road-checko"]).toEqual({ src: "/media/0123456789abcdef0123.webp" });
  });

  it("refuse a taken or reserved address and missing names", async () => {
    for (const nameEn of ["Off Road", "cart", "!!!"]) {
      const taken = nameEn === "Off Road" ? "off-road" : nameEn;
      const done = await saveItemAction("categories", { ...emptyItem, nameHe: "שם", nameEn: taken === "off-road" ? "off-road" : nameEn });
      expect(Object.keys(done.fields ?? {}), nameEn).toEqual(["nameEn"]);
    }
    expect((await saveItemAction("models", { ...emptyItem, nameHe: "שם", nameEn: "Name" })).fields).toHaveProperty("brandId");
  });

  it("cannot all be hidden", async () => {
    const list = (await listItems("categories")).map(({ id }) => ({ id, visible: false }));
    const done = await saveListAction("categories", list);
    expect(done.ok).toBe(false);
    expect((await site()).categories.length).toBeGreaterThan(5);
  });
});

it("lets no one but an admin change anything", async () => {
  role.is = "supplier";
  const lines = (await activity(500)).length;
  for (const attempt of [() => saveProductAction(draft()), () => quickSaveAction([]), () => deleteAction("x"), () => duplicateAction("x"), () => saveItemAction("brands", emptyItem), () => saveListAction("brands", []), () => undoAction("1")]) {
    await expect(attempt()).rejects.toThrow("redirected");
  }
  expect((await activity(500)).length).toBe(lines);
});

it("shrinks an upload to WebP under the size limit", async () => {
  const noise = Buffer.from(Array.from({ length: 2600 * 1800 * 3 }, (_, i) => (i * 7919 + (i >> 7) * 104729) % 256));
  const small = await shrink(await sharp(noise, { raw: { width: 2600, height: 1800, channels: 3 } }).png().toBuffer());
  const { format, width } = await sharp(small).metadata();
  expect([format, width! <= 2000]).toEqual(["webp", true]);
  expect(small.length).toBeLessThanOrEqual(150_000);
}, 60_000);
