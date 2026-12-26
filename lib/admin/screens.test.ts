/** The admin's other screens: what they change on the site, what they refuse, and undo. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NetlifyDB } from "@netlify/database-dev";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("../content/publish", () => ({ publish: async () => ({ ok: true, refreshed: [] }) }));
vi.mock("./session", () => ({ requireRole: async () => ({ id: "u1", name: "Boss" }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import { quickSaveAction, saveProductAction, saveScreenAction, undoAction } from "@/app/(panel)/admin/(shell)/content-actions";
import { readDatabase } from "../content/db";
import { activity } from "./activity";
import { adminPool } from "./db";
import { listProducts } from "./products";
import { screenIds, type Item } from "./screen-types";
import { getScreen } from "./screens";
import { replaceWords } from "./screens/settings";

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

const site = async () => {
  const found = await readDatabase();
  if (found.status !== "ok") throw new Error(found.reason);
  return found.content;
};
const newest = async () => (await activity(1))[0];
const plain = (lines: string[] | null) => lines?.map((l) => l.replace(/[⁨⁩]/g, ""));
const items = async (screen: Parameters<typeof getScreen>[0], list: string) => (await getScreen(screen)).blocks.find((b) => b.list?.id === list)!.list!.items;
const save = (id: string, fields: Record<string, string> = {}, lists: Record<string, Item[]> = {}) => saveScreenAction(id, { fields, lists });
const ok = async (result: ReturnType<typeof save>) => expect(await result).toMatchObject({ ok: true });
const undo = async () => ok(undoAction((await newest()).id));

describe("every screen", () => {
  it("opens, names each field once, and saving nothing of a list changes nothing on the site", async () => {
    for (const id of screenIds) {
      const screen = await getScreen(id);
      const fields = screen.blocks.flatMap((b) => (b.fields ?? []).map((f) => f.id));
      expect(new Set(fields).size, id).toBe(fields.length);
      const lists = Object.fromEntries(screen.blocks.flatMap((b) => (b.list ? [[b.list.id, b.list.items]] : [])));
      if (!Object.keys(lists).length) continue;
      const before = await site();
      await ok(save(id, {}, lists));
      const after = await site();
      // The home page's parts are listed from the first save on.
      expect({ ...after, homeSections: undefined, dictionaries: undefined }, id).toEqual({ ...before, homeSections: undefined, dictionaries: undefined });
      expect(after.dictionaries, id).toEqual(before.dictionaries);
    }
  });

  it("between them offer every wording of the site", async () => {
    const offered = new Set((await Promise.all(screenIds.map(getScreen))).flatMap((s) => s.blocks.flatMap((b) => (b.fields ?? []).map((f) => f.id))));
    const { rows } = await adminPool().query("SELECT key FROM ui_texts WHERE key NOT LIKE 'guides.items.%' AND key NOT LIKE 'guides.steps.%'");
    expect(rows.filter((r) => !offered.has(`ui_texts:${r.key}:text_he`)).map((r) => r.key)).toEqual([]);
  });
});

describe("the home page", () => {
  it("changes a text, says what changed, and undoes it", async () => {
    const before = (await site()).dictionaries.he.hero.title;
    await ok(save("home", { "ui_texts:hero.title:text_he": "כותרת חדשה" }));
    expect((await site()).dictionaries.he.hero.title).toBe("כותרת חדשה");
    expect(plain((await newest()).changes)).toEqual([`טקסט: ${before} ← כותרת חדשה`]);
    await undo();
    expect((await site()).dictionaries.he.hero.title).toBe(before);
  });

  it("hides and moves its parts, and takes a video by its link", async () => {
    const sections = await items("home", "sections");
    await ok(save("home", {}, { sections: [{ ...sections[1] }, { ...sections[0], visible: false }, ...sections.slice(2)] }));
    expect((await site()).homeSections?.slice(0, 2)).toEqual(["types", "finder"]);
    const videos = await items("home", "installs");
    const added: Item = { id: "new-1", title: "", visible: true, values: { url: "https://www.tiktok.com/@akrish.1/video/7662074785580518663", title_he: "חדש" } };
    await ok(save("home", {}, { installs: [added, ...videos] }));
    expect((await site()).videos.installs[0]).toMatchObject({ handle: "@akrish.1", title: { he: "חדש" } });
    expect((await save("home", {}, { installs: [{ ...added, values: { url: "https://example.com" } }] })).ok).toBe(false);
  });

  it("refuses an empty title and a field that is not on the screen", async () => {
    expect((await save("home", { "ui_texts:hero.title:text_he": " " })).ok).toBe(false);
    expect((await save("home", { "ui_texts:cart.title:text_he": "x" })).ok).toBe(false);
    expect((await save("no-such")).ok).toBe(false);
  });
});

describe("pages", () => {
  it("adds, orders and removes terms, and keeps a placeholder in a text", async () => {
    const terms = await items("terms", "terms");
    const added: Item = { id: "new-1", title: "", visible: true, values: { title_he: "סעיף חדש", body_he: "**חשוב**\n- אחד" } };
    await ok(save("terms", {}, { terms: [added, ...terms.slice(1)] }));
    const now = (await site()).terms;
    expect([now.he[0].title, now.he[0].paragraphs, now.he.length]).toEqual(["סעיף חדש", ["**חשוב**", "- אחד"], terms.length]);
    await undo();
    expect((await site()).terms.he.map((s) => s.title)).toEqual(terms.map((t) => t.values.title_he));
    expect((await save("all-texts", { "ui_texts:kitCount:text_he": "מוצרים" })).ok).toBe(false);
  });

  it("adds a question to a category that had no long text", async () => {
    const added: Item = { id: "new-1", title: "", visible: true, values: { question_he: "שאלה?", answer_he: "תשובה", page_group: "shipping" } };
    const short = (await site()).categoryText.accessories.he;
    await ok(save("faq", {}, { "faq-accessories": [added] }));
    const content = await site();
    expect(content.categoryContent.accessories.he).toMatchObject({ faq: [["שאלה?", "תשובה"]], text: short.split("\n") });
    expect(content.faqPage.find((g) => g.id === "shipping")!.items.some(([category]) => category === "accessories")).toBe(true);
  });

  it("does not undo over a later change from another screen", async () => {
    await ok(save("home", { "ui_texts:why.title:text_he": "ראשון" }));
    const first = (await newest()).id;
    await ok(save("all-texts", { "ui_texts:why.title:text_he": "שני" }));
    expect((await undoAction(first)).ok).toBe(false);
    expect((await site()).dictionaries.he.why.title).toBe("שני");
  });
});

describe("settings", () => {
  it("carry a new phone and city into the texts, and back with undo", async () => {
    const before = await site();
    await ok(save("settings", { "contact_details:phone:value_he": "050-111-2222", "contact_details:city:value_he": "עכו", "contact_details:whatsappNumber:value_he": "972501112222" }));
    const after = await site();
    expect([after.business.phone, after.social.whatsapp]).toEqual(["050-111-2222", "https://wa.me/972501112222"]);
    expect(after.dictionaries.he.support.contact.description).toContain("בעכו");
    expect(JSON.stringify([after.dictionaries.he, after.terms.he, after.categoryContent])).not.toContain("כרמיאל");
    await undo();
    expect((await site()).dictionaries.he).toEqual(before.dictionaries.he);
    expect((await site()).social.whatsapp).toBe(before.social.whatsapp);
  });

  it("replaces whole words only", () => {
    expect(replaceWords("בכרמיאל ולכרמיאל, כרמיאלי", "כרמיאל", "עכו")).toBe("בעכו ולעכו, כרמיאלי");
    expect(replaceWords("Karmiel, Karmielite", "Karmiel", "Acre")).toBe("Acre, Karmielite");
  });
});

describe("a product with colours", () => {
  const variants = ["black-red", "white-blue"].map((color) => ({ color, coverage: "", image: "", price: "" }));
  const draft = {
    nameHe: "צבעים", nameEn: "Colours", descriptionHe: "", descriptionEn: "", seoTitleHe: "", seoTitleEn: "", seoDescriptionHe: "", seoDescriptionEn: "",
    categoryId: "off-road", type: "set", style: "", brandId: "", general: true, modelIds: [], versions: "", confirmVersion: false, years: "",
    materialIds: [], finishIds: [], price: "1900", separatePrices: false, variants, choices: [], pictures: [], visible: true, position: 1,
  };
  const row = async (id: string) => (await listProducts(() => undefined)).find((p) => p.id === id)!;

  it("has one price for all, or one each with a range in the list", async () => {
    const { id } = await saveProductAction(draft);
    expect((await site()).kits.find((k) => k.id === id)!.variants.map((v) => v.price)).toEqual([1900, 1900]);
    expect(await row(id!)).toMatchObject({ price: 1900, range: undefined });
    await ok(quickSaveAction([{ id, price: "2000" }]));
    expect((await site()).kits.find((k) => k.id === id)!.variants.map((v) => v.price)).toEqual([2000, 2000]);
    expect(plain((await newest()).changes)).toEqual(["מחיר: 1,900 ← 2,000"]);
    await saveProductAction({ ...draft, id, separatePrices: true, variants: variants.map((v, i) => ({ ...v, price: ["2300", "1900"][i] })) });
    expect(await row(id!)).toMatchObject({ price: null, range: [1900, 2300] });
    expect((await quickSaveAction([{ id, price: "1" }])).ok).toBe(false);
  });
});
