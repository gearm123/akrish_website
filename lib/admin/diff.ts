/** What a change did, in short Hebrew lines for the activity log. Content tables only: never users or passwords. */
import type { Row, TableName } from "../content/tables";
import { tables } from "../content/tables";

export type Rows = { table: TableName; rows: Row[] }[];
/** Names of what rows point at, by id. */
export type Names = Map<string, string>;

const labels: Record<string, string> = {
  name: "שם", description: "תיאור", heading: "כותרת", seo_title: "כותרת לגוגל", seo_description: "תיאור לגוגל", title: "כותרת", steps: "שלבים",
  paragraphs: "נוסח", question: "שאלה", answer: "תשובה", text: "טקסט", models: "דגמים בריבוע", value: "פרט", alias: "כינוי", years: "שנים",
  url: "קישור", video_url: "סרטון", video_by: "שם יוצר הסרטון", handle: "חשבון", thumbnail: "תמונת פתיחה", flat_image: "תמונה ראשית",
  installed_photos: "תמונות", image: "תמונה של צבע", data: "תמונה", category_id: "קטגוריה", brand_id: "יצרן", model_ids: "דגמים", category_ids: "קטגוריות בקבוצה",
  categories: "קטגוריות", type: "סוג", style: "סגנון", general: "מתאים לכל הכלים", versions: "גרסאות", confirm_version: "אישור גרסה",
  material_ids: "חומרים", finish_ids: "גימורים", page_group: "נושא בדף השאלות", fitting: "הערת התקנה", hex: "צבע",
};
const things: Partial<Record<TableName, string>> = {
  faq: "שאלה", terms: "סעיף", guides: "מדריך", videos: "סרטון", featured_sets: "סט נבחר", designs: "צבע", pictures: "תמונה", seo_texts: "טקסט", ui_texts: "טקסט",
};
const contact: Record<string, string> = {
  phone: "טלפון", whatsappNumber: "מספר וואטסאפ", street: "רחוב", city: "עיר", postalCode: "מיקוד", country: "מדינה",
};
const pictureColumns = new Set(["flat_image", "installed_photos", "image", "data", "thumbnail"]);
/** Kept by the site itself, or said better by another line. */
const quiet = new Set(["updated_at", "sort_order", "id", "slug", "created_at", "design_code", "catalog_id", "page_order", "footer_order", "key", "kind", "ref", "product_id"]);

const isolated = (value: string) => `⁨${value}⁩`;

const MAX = 60;

function words(column: string, value: unknown, names: Names): string {
  if (value === null || value === undefined || value === "") return "ריק";
  if (typeof value === "boolean") return value ? "כן" : "לא";
  if (column === "amount") return Number(value).toLocaleString("en-US");
  const list = Array.isArray(value) ? value : [value];
  const text = list.map((v) => (typeof v === "string" ? (names.get(v) ?? v) : Array.isArray(v) ? v.join("-") : JSON.stringify(v))).join(", ");
  return text.replace(/\s+/g, " ").replace(/\*\*/g, "").trim() || "ריק";
}
const cut = (line: string, from = 0) => `${from ? "…" : ""}${line.slice(from, from + MAX)}${line.length > from + MAX ? "…" : ""}`;
const shown = (column: string, value: unknown, names: Names) => cut(words(column, value, names));

/** Old and new of a long text, both from just before where they part. */
function step(column: string, a: unknown, b: unknown, names: Names) {
  const [was, now] = [words(column, a, names), words(column, b, names)];
  let same = 0;
  while (same < was.length && was[same] === now[same]) same++;
  // Back to the start of a word.
  const from = same < MAX - 10 ? 0 : was.lastIndexOf(" ", same - 15) + 1;
  return `${isolated(cut(was, from))} ← ${isolated(cut(now, from))}`;
}

const keyOf = (table: TableName, row: Row) => tables[table].key.map((k) => String(row[k])).join("|");
const titleOf = (table: TableName, row: Row, names: Names) =>
  shown("name", table === "featured_sets" ? (names.get(`catalog:${row.catalog_id}`) ?? row.catalog_id) : (row.title_he ?? row.question_he ?? row.name_he ?? row.text_he ?? ""), names);

function labelOf(table: TableName, column: string, row: Row, names: Names) {
  if (table === "prices") {
    if (row.kind === "variant") return `מחיר לצבע ${names.get(String(row.ref).split("|")[0]) ?? ""}`.trim();
    return row.kind === "choice" ? `מחיר ${row.ref === "with" ? "עם דלתות" : "בלי דלתות"}` : "מחיר";
  }
  if (column === "visible") return "הצגה באתר";
  const [, base, lang] = /^(.*?)(?:_(he|en))?$/.exec(column)!;
  const label = table === "contact_details" && base === "value" ? (contact[String(row.key)] ?? String(row.key).replace("social.", "קישור ")) : (labels[base] ?? base);
  return lang === "en" ? `${label} (אנגלית)` : label;
}

export function describe(before: Rows, after: Rows, names: Names = new Map()): string[] {
  const lines: string[] = [];
  let moved = false;
  for (const [i, { table, rows }] of before.entries()) {
    const then = new Map(rows.map((r) => [keyOf(table, r), r]));
    const now = new Map((after[i]?.rows ?? []).map((r) => [keyOf(table, r), r]));
    for (const key of new Set([...then.keys(), ...now.keys()])) {
      const [a, b] = [then.get(key), now.get(key)];
      const row = (b ?? a)!;
      if (table === "prices") {
        if (a?.amount !== b?.amount) lines.push(`${labelOf(table, "amount", row, names)}: ${step("amount", a?.amount, b?.amount, names)}`);
        continue;
      }
      if (!a || !b) {
        const thing = things[table];
        if (thing) lines.push([`${a ? "הוסר" : "נוסף"}: ${thing}`, table === "pictures" || table === "designs" ? "" : isolated(titleOf(table, row, names))].filter(Boolean).join(" "));
        continue;
      }
      if (a.sort_order !== b.sort_order) moved = true;
      for (const column of Object.keys(b)) {
        if (quiet.has(column) || JSON.stringify(a[column]) === JSON.stringify(b[column])) continue;
        const label = labelOf(table, column, row, names);
        if (column === "visible") lines.push(`${label}: ${b.visible ? "מוסתר ← מופיע" : "מופיע ← מוסתר"}`);
        else if (pictureColumns.has(column)) lines.push(`${label}: הוחלפה`);
        else lines.push(`${label}: ${step(column, a[column], b[column], names)}`);
      }
    }
  }
  // A product's price is written per colour too: the same step is said once.
  const main = lines.find((l) => l.startsWith("מחיר: "))?.slice("מחיר: ".length);
  const unique = [...new Set(main ? lines.filter((l) => !(l.startsWith("מחיר לצבע") && l.endsWith(main))) : lines)];
  if (moved) unique.push("הסדר שונה");
  return unique.length > 8 ? [...unique.slice(0, 8), `ועוד ${unique.length - 8} שינויים`] : unique;
}
