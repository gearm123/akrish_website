/** Every other wording and name a visitor reads, found by searching. */
import "server-only";
import { Builder, text } from "./store";

const groups: Record<string, string> = {
  announcement: "ההודעה בראש האתר", skipToContent: "כללי", home: "כללי", breadcrumbs: "כללי", brand: "כללי", languageMenu: "כללי",
  nav: "תפריט", hero: "דף הבית", why: "דף הבית", shopByType: "דף הבית", finder: "חיפוש סט בדף הבית", preview: "דף הבית", installBanner: "דף הבית",
  noModel: "דף הבית", custom: "דף הבית", media: "סרטונים ורשתות", eyebrows: "שורות קטנות מעל כותרות", featured: "דף הבית", guides: "מדריכים",
  materials: "חומרים", work: "עבודות", follow: "רשתות", kitCount: "ספירת מוצרים", kitCountOne: "ספירת מוצרים", footer: "תחתית האתר", kit: "כרטיס מוצר",
  listing: "דפי רשימות", filters: "סינון", product: "דף מוצר", cart: "סל הקניות", checkout: "הזמנה", terms: "תנאי הזמנה", search: "חיפוש",
  notFound: "דף לא נמצא", photoCredits: "קרדיטים לתמונות", support: "דפי התמיכה", meta: "גוגל",
};

export function allTexts(b: Builder) {
  const blocks = new Map<string, ReturnType<Builder["block"]>>();
  const at = (title: string) => {
    let block = blocks.get(title);
    if (!block) blocks.set(title, (block = b.block(`all-${blocks.size}`, title)));
    return block;
  };
  for (const row of b.rows.ui_texts) {
    const key = text(row, "key");
    // Edited where they are: the guides have their own rows.
    if (key.startsWith("guides.items") || key.startsWith("guides.steps")) continue;
    const root = key.split(".")[0];
    const now = text(row, "text_he");
    const label = now.length > 40 ? `${now.slice(0, 40)}…` : now;
    b.ui(at(groups[root] ?? root), key, label, now.length > 60 ? { type: "long" } : {});
  }
  // "Stickers <kind> by <maker>", in the headings of the makers' pages.
  for (const row of b.rows.categories) b.both(at("סוג הכלי בכותרות של דפי היצרנים"), "categories", { id: row.id }, "kind", text(row, "name_he"), {}, { empty: null });
  const names = [
    ["colours", "צבעים", (r: (typeof b.rows.colours)[number]) => ({ id: r.id })],
    ["options", "חומרים, גימורים וסגנונות", (r: (typeof b.rows.options)[number]) => ({ kind: r.kind, id: r.id })],
    ["product_choices", "אפשרות דלתות", (r: (typeof b.rows.product_choices)[number]) => ({ product_id: r.product_id, choice: r.choice })],
  ] as const;
  for (const [table, title, key] of names) {
    for (const row of b.rows[table]) b.both(at(title), table, key(row), "name", text(row, "name_he"), {}, { empty: null });
  }
}
