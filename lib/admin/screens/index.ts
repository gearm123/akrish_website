/** Builds a screen of the admin from the database, and saves what was changed on it. */
import "server-only";
import type { PoolClient } from "pg";
import * as z from "zod";
import { change, Invalid, type Part } from "../changes";
import { adminPool } from "../db";
import { parse } from "../fields";
import { pageScreens, type Screen, type ScreenId } from "../screen-types";
import type { Actor } from "../users";
import { allTexts } from "./all-texts";
import { home } from "./home";
import { brandTexts, categoryTexts, custom, faq, guides, terms } from "./pages";
import { follow, settings } from "./settings";
import { Builder, readAll } from "./store";

const listed = (id: ScreenId) => pageScreens.find((s) => s.id === id)!;
const screens: Record<ScreenId, { build: (b: Builder) => void; title: string; about: string; url?: string; confirm?: string; search?: boolean }> = {
  home: { build: home, title: "דף הבית", about: "כל מה שמופיע בדף הראשון של האתר.", url: "/" },
  settings: { build: settings, title: "הגדרות", about: "פרטי העסק, קישורים, ההודעה בראש האתר, התפריט והטקסט לגוגל.", url: "/" },
  guides: { build: guides, ...listed("guides"), url: "/installation" },
  faq: { build: faq, ...listed("faq"), url: "/faq" },
  custom: { build: custom, ...listed("custom"), url: "/custom-design" },
  terms: { build: terms, ...listed("terms"), url: "/terms", confirm: "לשמור את תנאי ההזמנה? הנוסח החדש יחייב כל הזמנה מעכשיו." },
  "category-texts": { build: categoryTexts, ...listed("category-texts"), search: true },
  "brand-texts": { build: brandTexts, ...listed("brand-texts"), search: true },
  "all-texts": { build: allTexts, ...listed("all-texts"), search: true },
};

async function built(client: PoolClient, id: ScreenId) {
  const builder = new Builder(await readAll(client));
  screens[id].build(builder);
  return builder;
}

export async function getScreen(id: ScreenId): Promise<Screen> {
  const client = await adminPool().connect();
  try {
    const { title, about, url, confirm, search } = screens[id];
    return { title, about, url, confirm, search, blocks: (await built(client, id)).blocks };
  } finally {
    client.release();
  }
}

const line = z.object({ id: z.string().max(100), title: z.string().max(1000), visible: z.boolean(), values: z.record(z.string().max(40), z.string().max(20_000)) });
const schema = z.object({ fields: z.record(z.string().max(200), z.string().max(20_000)), lists: z.record(z.string().max(100), z.array(line).max(200)) });

export async function saveScreen(actor: Actor, id: ScreenId, input: unknown) {
  const d = parse(schema, input);
  return change(actor, async (client, log) => {
    const builder = await built(client, id);
    // Only what this screen shows can be written.
    const fields = Object.entries(d.fields).map(([key, value]) => {
      const writer = builder.fields.get(key);
      if (!writer) throw new Invalid({ form: "הדף השתנה בינתיים. רעננו אותו ונסו שוב." });
      return { writer, value: value.trim() };
    });
    const lists = Object.entries(d.lists).map(([key, items]) => {
      const writer = builder.lists.get(key);
      if (!writer) throw new Invalid({ form: "הדף השתנה בינתיים. רעננו אותו ונסו שוב." });
      return { writer, items };
    });
    const extra = id === "settings" ? await follow(client, builder.rows, d.fields) : undefined;
    // A row named twice is kept once, whole if either wants it whole.
    const parts = new Map<string, Part>();
    for (const part of [...fields.flatMap((f) => f.writer.parts(f.value)), ...lists.flatMap((l) => l.writer.parts), ...(extra?.parts ?? [])]) {
      parts.set(`${part.table} ${JSON.stringify(part.where)}`, part);
    }
    await log({ action: "item_saved", type: "screen", id, name: screens[id].title }, [...parts.values()]);
    for (const { writer, value } of fields) await writer.write(client, value);
    for (const { writer, items } of lists) await writer.write(client, items);
    await extra?.write();
  });
}
