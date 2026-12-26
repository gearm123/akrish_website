/** Contact details, social links, the announcement, the menu and the general text for Google. */
import "server-only";
import type { PoolClient } from "pg";
import type { Row, Rows, TableName } from "../../content/tables";
import { tables } from "../../content/tables";
import { Invalid, select, update, type Part } from "../changes";
import { Builder, filled, text } from "./store";

const phonePattern = /^0\d[\d-]{7,11}$/;
const contacts: [string, string, string, { ltr?: boolean; hint?: string }?][] = [
  ["phone", "value_he", "טלפון", { ltr: true, hint: "למשל 052-396-5752" }],
  ["whatsappNumber", "value_he", "מספר וואטסאפ", { ltr: true, hint: "ספרות בלבד, עם קידומת המדינה: 9725..." }],
  ["street", "value_he", "רחוב ומספר בעברית"],
  ["street", "value_en", "רחוב ומספר באנגלית", { ltr: true }],
  ["city", "value_he", "עיר בעברית"],
  ["city", "value_en", "עיר באנגלית", { ltr: true }],
  ["postalCode", "value_he", "מיקוד", { ltr: true }],
];
const socials = { facebook: "פייסבוק", instagram: "אינסטגרם", tiktok: "טיקטוק", youtube: "יוטיוב", whatsapp: "קישור לוואטסאפ" };

export function settings(b: Builder) {
  const contact = b.block("contact", "טלפון וכתובת", "שינוי כאן מחליף את הטלפון או הכתובת בכל מקום באתר, גם בתוך טקסטים.");
  for (const [key, column, label, spec] of contacts) {
    b.cell(contact, "contact_details", { key }, column, { name: `${key}-${column}`, label, ...spec });
    const id = `contact_details:${key}:${column}`;
    const writer = b.fields.get(id)!;
    const write = writer.write;
    writer.write = async (client, value) => {
      const wrong = !value.trim() || (key === "phone" && !phonePattern.test(value)) || (key === "whatsappNumber" && !/^\d{10,15}$/.test(value)) || (key === "postalCode" && !/^\d{5,7}$/.test(value));
      if (wrong) throw new Invalid({ [id]: `${label}: לא תקין` });
      await write(client, value.trim());
    };
  }

  const social = b.block("social", "רשתות חברתיות", "הכפתורים בראש ובתחתית האתר. ריק: הכפתור לא מופיע.");
  for (const [name, label] of Object.entries(socials)) {
    const key = `social.${name}`;
    b.cell(social, "contact_details", { key }, "value_he", { name, label, ltr: true }, { create: () => ({}) });
    const id = `contact_details:${key}:value_he`;
    const writer = b.fields.get(id)!;
    const write = writer.write;
    writer.write = async (client, value) => {
      if (value && !/^https:\/\/\S+$/.test(value)) throw new Invalid({ [id]: `${label}: קישור מלא שמתחיל ב-https://` });
      await write(client, value);
    };
  }

  const announcement = b.block("announcement", "ההודעה בראש האתר", "השורה שמעל לתפריט בכל דף.");
  b.ui(announcement, "announcement", "הודעה");

  const menu = b.block("menu", "סדר התפריט", "הפריטים בתפריט הראשי של האתר. הקטגוריות שבכל פריט נבחרות במסך הקטגוריה.");
  b.list(
    menu, "menu_groups", {},
    { id: "menu", sortable: true, hideable: true, fields: [{ name: "name_he", label: "שם בעברית" }, { name: "name_en", label: "שם באנגלית", ltr: true }] },
    b.rows.menu_groups.map((r) => ({ id: text(r, "id"), title: text(r, "name_he"), visible: r.visible !== false, values: { name_he: text(r, "name_he"), name_en: text(r, "name_en") } })),
    (item, at, old) => {
      if (!old) throw new Invalid({ menu: "פריט לא מוכר. רעננו את הדף." });
      return { ...old, name_he: filled(item, "name_he", "menu", "שם", at), name_en: item.values.name_en || null };
    },
    (row) => text(row, "id"),
  );

  const google = b.block("google", "איך האתר נראה בגוגל", "הכותרת והשורה של דף הבית בתוצאות החיפוש.");
  for (const [key, label] of [["meta.homeTitle", "כותרת"], ["meta.homeDescription", "תיאור"]]) {
    b.both(google, "seo_texts", { kind: "site", key }, "text", label, { type: "long" }, { need: true });
  }
}

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Finds `old` as words of their own; a Hebrew word may carry its one-letter prefixes ("בכרמיאל"). */
export function replaceWords(value: string, old: string, next: string): string {
  const hebrew = /^[א-ת]/.test(old);
  const before = hebrew ? "(?<![א-ת])([ובלמכשה]{0,2})" : "(?<![\\p{L}\\p{N}])()";
  const after = hebrew ? "(?![א-ת])" : "(?![\\p{L}\\p{N}])";
  return value.replace(new RegExp(`${before}${escaped(old)}${after}`, "gu"), (_, prefix: string) => prefix + next);
}

/** Where a phone number or address may be written out in a text. */
const textTables: TableName[] = ["ui_texts", "seo_texts", "faq", "terms", "guides", "categories", "brands", "models", "products"];
const textColumn = /^(text|heading|name|description|title|seo_title|seo_description|question|answer|steps|paragraphs)_(he|en)$/;

/** The rows that name an old phone or address, with what they should say instead. */
export function mentions(rows: Rows, pairs: [old: string, next: string][]) {
  const found: { table: TableName; where: Row; values: Row }[] = [];
  const changed = (value: unknown): unknown => {
    if (typeof value === "string") return pairs.reduce((all, [old, next]) => replaceWords(all, old, next), value);
    return Array.isArray(value) ? value.map(changed) : value;
  };
  for (const table of textTables) {
    for (const row of rows[table]) {
      const values = Object.fromEntries(Object.entries(row).filter(([column, value]) => textColumn.test(column) && JSON.stringify(changed(value)) !== JSON.stringify(value)).map(([column, value]) => [column, changed(value)]));
      if (Object.keys(values).length) found.push({ table, where: Object.fromEntries(tables[table].key.map((k) => [k, row[k]])), values });
    }
  }
  return found;
}

/**
 * What a new phone, address or WhatsApp number changes beyond its own field: the texts that name the
 * old one, and the WhatsApp link.
 */
export async function follow(client: PoolClient, rows: Rows, changed: Record<string, string>): Promise<{ parts: Part[]; write: () => Promise<void> }> {
  const old = (key: string, column = "value_he") => text(rows.contact_details.find((r) => r.key === key), column);
  const pairs: [string, string][] = [];
  for (const [key, column] of [["phone", "value_he"], ["street", "value_he"], ["street", "value_en"], ["city", "value_he"], ["city", "value_en"], ["postalCode", "value_he"]]) {
    const next = changed[`contact_details:${key}:${column}`]?.trim();
    const was = old(key, column);
    if (next && was && next !== was) pairs.push([was, next]);
  }
  const found = pairs.length ? mentions(rows, pairs) : [];
  const number = changed["contact_details:whatsappNumber:value_he"]?.trim();
  const link = number && number !== old("whatsappNumber") && changed["contact_details:social.whatsapp:value_he"] === undefined ? `https://wa.me/${number}` : undefined;
  return {
    parts: [...found.map(({ table, where }) => ({ table, where })), ...(link ? [{ table: "contact_details" as const, where: { key: "social.whatsapp" } }] : [])],
    write: async () => {
      // Read again: a field of this same save may have rewritten the row.
      for (const { table, where } of found) {
        const [now] = await select(client, table, where);
        const [fresh] = mentions({ ...emptyRows(), [table]: [now] }, pairs);
        if (fresh) await update(client, table, where, fresh.values);
      }
      if (link) await update(client, "contact_details", { key: "social.whatsapp" }, { value_he: link });
    },
  };
}

const emptyRows = () => Object.fromEntries(Object.keys(tables).map((name) => [name, []])) as unknown as Rows;
