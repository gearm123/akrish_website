/** Installation guides, questions, the custom design page, the order terms, and the texts of the vehicle pages. */
import "server-only";
import type { Row } from "../../content/tables";
import { toEmbed } from "../../embed";
import { insert, Invalid, remove, select } from "../changes";
import type { Item } from "../screen-types";
import { Builder, filled, paragraphs, text } from "./store";

const lines = (value: unknown) => ((value as string[] | null) ?? []).join("\n");

function videoLink(value: string | undefined, list: string, where: string) {
  const url = value?.trim() ?? "";
  if (url && !toEmbed(url)) throw new Invalid({ [list]: `${where}: הקישור לא מוביל לסרטון ביוטיוב, בטיקטוק או באינסטגרם` });
  return url;
}

export function guides(b: Builder) {
  const block = b.block("guides", "המדריכים", "מופיעים בדף ההתקנה ובדף הבית. כל שורה בשלבים היא שלב אחד.");
  b.list(
    block, "guides", {},
    {
      id: "guides", add: "הוספת מדריך", removable: true, sortable: true, hideable: true,
      fields: [
        { name: "title_he", label: "כותרת בעברית" }, { name: "title_en", label: "כותרת באנגלית", ltr: true },
        { name: "steps_he", label: "שלבים בעברית", type: "rich" }, { name: "steps_en", label: "שלבים באנגלית", type: "rich", ltr: true },
        { name: "video_url", label: "קישור לסרטון", ltr: true }, { name: "video_by", label: "שם יוצר הסרטון" },
        { name: "fitting", label: "להוסיף: ההוראות המלאות מגיעות עם הערכה", type: "check" },
      ],
    },
    b.rows.guides.map((r) => ({
      id: text(r, "id"), title: text(r, "title_he"), visible: r.visible !== false,
      values: { title_he: text(r, "title_he"), title_en: text(r, "title_en"), steps_he: lines(r.steps_he), steps_en: lines(r.steps_en), video_url: text(r, "video_url"), video_by: text(r, "video_by"), fitting: r.fitting ? "1" : "" },
    })),
    (item, at, old, all) => {
      const title = filled(item, "title_he", "guides", "כותרת", at);
      // The pages tell the cards apart by their titles.
      if (all.some((o) => o !== item && o.values.title_he?.trim() === title)) throw new Invalid({ guides: `שני מדריכים בשם "${title}"` });
      const steps = paragraphs(filled(item, "steps_he", "guides", "שלבים", at));
      const english = paragraphs(item.values.steps_en);
      return {
        id: old ? item.id : `guide-${Date.now()}-${at}`, title_he: title, title_en: item.values.title_en?.trim() || null,
        steps_he: steps, steps_en: english.length ? english : null,
        video_url: videoLink(item.values.video_url, "guides", title) || null, video_by: item.values.video_by?.trim() || null, fitting: item.values.fitting === "1",
      };
    },
    (row) => text(row, "id"),
  );

  const general = b.block("videos", "הסרטונים הכלליים");
  for (const [kind, label, hint] of [
    ["guide", "סרטון ההתקנה הראשי", "הכרטיס הראשון במדריכים, גם בדפי המוצרים. ריק: לא מופיע."],
    ["install-banner", "סרטון התקנת הסט", "כשיש קישור, מופיע בדף הבית ובדף ההתקנה החלק \"התקנת הסט\"."],
  ] as const) {
    const key = { kind, key: kind };
    b.field(general, { id: `video.${kind}`, name: kind, label, hint, ltr: true }, text(b.find("videos", key), "url"), {
      label,
      parts: () => [{ table: "videos", where: key }],
      write: async (client, value) => {
        const url = videoLink(value, `video.${kind}`, label);
        await remove(client, "videos", key);
        await insert(client, "videos", { ...key, url });
      },
    });
  }
  b.ui(general, "guides.video.title", "כותרת הסרטון הראשי");
  b.ui(general, "guides.video.note", "שורה מתחתיו");
  b.ui(general, "guides.note", "ההערה על ההוראות המלאות");
  b.ui(general, "guides.videoBy", "שורה מתחת לסרטון של מדריך");
  b.ui(general, "product.installText", "פתיחת דף ההתקנה", { type: "long" });
}

export function faq(b: Builder) {
  const groups = Object.keys({ ordering: 0, fitting: 0, installation: 0, shipping: 0, cancellation: 0 });
  const name = (group: string) => text(b.find("ui_texts", { key: `support.faq.groups.${group}` }), "text_he") || group;
  const options: [string, string][] = [["", "לא בדף השאלות"], ...groups.map((g): [string, string] => [g, name(g)])];
  const top = Math.max(0, ...b.rows.faq.map((r) => (r.page_order as number | null) ?? 0));
  let added = top;

  const titles = b.block("titles", "כותרות בדף השאלות");
  for (const g of groups) b.ui(titles, `support.faq.groups.${g}`, `נושא: ${name(g)}`);
  b.ui(titles, "support.faq.terms", "כפתור לתנאים");

  for (const category of b.rows.categories) {
    const id = text(category, "id");
    const block = b.block(`faq-${id}`, text(category, "name_he"));
    const listId = `faq-${id}`;
    const own = b.rows.faq.filter((r) => r.category_id === id);
    b.list(
      block, "faq", { category_id: id },
      {
        id: listId, add: "הוספת שאלה", removable: true, sortable: true, hideable: true,
        fields: [
          { name: "question_he", label: "שאלה בעברית" }, { name: "question_en", label: "שאלה באנגלית", ltr: true },
          { name: "answer_he", label: "תשובה בעברית", type: "rich" }, { name: "answer_en", label: "תשובה באנגלית", type: "rich", ltr: true },
          { name: "page_group", label: "בדף השאלות, תחת הנושא", type: "select", options },
        ],
      },
      own.map((r) => ({
        id: text(r, "id"), title: text(r, "question_he"), visible: r.visible !== false,
        values: { question_he: text(r, "question_he"), question_en: text(r, "question_en"), answer_he: text(r, "answer_he"), answer_en: text(r, "answer_en"), page_group: text(r, "page_group") },
      })),
      (item, at, old, all) => {
        const question = filled(item, "question_he", listId, "שאלה", at);
        const answer = filled(item, "answer_he", listId, "תשובה", at);
        const group = groups.includes(item.values.page_group) ? item.values.page_group : null;
        // The places on the questions page stay as they are; among these, they follow the new order.
        const places = all.map((o) => own.find((r) => r.id === o.id)).flatMap((r) => (r?.page_group ? [r.page_order as number] : [])).sort((x, y) => x - y);
        const before = all.slice(0, at).filter((o) => own.find((r) => r.id === o.id)?.page_group).length;
        // Untouched order, untouched places: the two orders need not agree.
        const moved = own.filter((r) => all.some((o) => o.id === r.id)).map((r) => r.id).join() !== all.filter((o) => own.some((r) => r.id === o.id)).map((o) => o.id).join();
        const order = !group ? null : old?.page_group ? (moved ? places[before] : (old.page_order as number)) : ++added;
        return {
          id: old ? item.id : `${id}-${Date.now()}-${at}`, category_id: id, question_he: question, answer_he: answer,
          question_en: item.values.question_en?.trim() || question, answer_en: item.values.answer_en?.trim() || answer,
          page_group: group, page_order: order,
        };
      },
      (row) => text(row, "id"),
    );
    // A category's questions show under its long text; one is made for it from the short text.
    const writer = b.lists.get(listId)!;
    writer.parts.push({ table: "seo_texts", where: { kind: "category-page", key: id } });
    const write = writer.write;
    writer.write = async (client, items: Item[]) => {
      await write(client, items);
      if (!items.length || (await select(client, "seo_texts", { kind: "category-page", key: id })).length) return;
      const [short] = await select(client, "seo_texts", { kind: "category", key: id });
      await insert(client, "seo_texts", categoryPage(category, short));
    };
  }
}

const categoryPage = (category: Row, short: Row | undefined): Row => ({
  kind: "category-page", key: category.id, heading_he: category.heading_he, heading_en: category.heading_en, text_he: text(short, "text_he"), text_en: text(short, "text_en"),
});

export function custom(b: Builder) {
  const top = b.block("top", "הדף");
  b.ui(top, "support.custom.title", "כותרת");
  b.ui(top, "support.custom.stepsTitle", "כותרת השלבים");
  b.ui(top, "support.custom.examples", "כותרת הדוגמאות");
  b.ui(top, "support.custom.cta", "כפתור הוואטסאפ");
  b.ui(top, "support.custom.message", "ההודעה שנכתבת בוואטסאפ", { type: "long" });
  b.ui(top, "support.custom.description", "תיאור לגוגל", { type: "long" });
  const steps = b.block("steps", "השלבים");
  for (const i of [0, 1, 2, 3]) {
    b.ui(steps, `support.custom.steps.${i}.title`, `שלב ${i + 1}, כותרת`);
    b.ui(steps, `support.custom.steps.${i}.text`, `שלב ${i + 1}, טקסט`, { type: "rich" });
  }
}

export function terms(b: Builder) {
  const head = b.block("head", "ראש הדף", "כל שינוי בתנאים משנה את מספר הגרסה שהלקוח מאשר.");
  b.ui(head, "terms.title", "כותרת");
  b.ui(head, "terms.draft", "הודעה בראש הדף", { hint: "מופיעה במסגרת אדומה" });
  b.ui(head, "terms.translation", "הערה בדף באנגלית");
  const block = b.block("sections", "הסעיפים", "כל שורה בנוסח היא פסקה.");
  b.list(
    block, "terms", {},
    {
      id: "terms", add: "הוספת סעיף", removable: true, sortable: true, hideable: true,
      fields: [
        { name: "title_he", label: "כותרת בעברית" }, { name: "title_en", label: "כותרת באנגלית", ltr: true },
        { name: "body_he", label: "נוסח בעברית", type: "rich" }, { name: "body_en", label: "נוסח באנגלית", type: "rich", ltr: true },
      ],
    },
    b.rows.terms.map((r) => ({
      id: text(r, "id"), title: text(r, "title_he"), visible: r.visible !== false,
      values: { title_he: text(r, "title_he"), title_en: text(r, "title_en"), body_he: lines(r.paragraphs_he), body_en: lines(r.paragraphs_en) },
    })),
    (item, at, old) => {
      const english = paragraphs(item.values.body_en);
      return {
        id: old ? item.id : `terms-${Date.now()}-${at}`,
        title_he: filled(item, "title_he", "terms", "כותרת", at), title_en: item.values.title_en?.trim() || null,
        paragraphs_he: paragraphs(filled(item, "body_he", "terms", "נוסח", at)), paragraphs_en: english.length ? english : null,
      };
    },
    (row) => text(row, "id"),
  );
}

const hint = "מילים כמו {price:5} מוחלפות באתר במחיר העדכני. כדאי להשאיר אותן.";
const rich = { type: "rich", hint } as const;

export function categoryTexts(b: Builder) {
  for (const category of b.rows.categories) {
    const id = text(category, "id");
    const block = b.block(`category-${id}`, text(category, "name_he"));
    const long = b.find("seo_texts", { kind: "category-page", key: id });
    const short = b.find("seo_texts", { kind: "category", key: id });
    if (long) {
      const key = { kind: "category-page", key: id };
      b.both(block, "seo_texts", key, "heading", "כותרת הטקסט");
      b.both(block, "seo_texts", key, "text", "טקסט", rich);
    } else {
      const create = () => ({ text_he: text(short, "text_he"), text_en: text(short, "text_en") });
      b.both(block, "seo_texts", { kind: "category", key: id }, "text", "טקסט", rich, { create });
    }
  }
}

export function brandTexts(b: Builder) {
  const create = () => ({ text_he: "", text_en: "" });
  const names = new Map(b.rows.brands.map((r) => [r.id as string, text(r, "name_he")]));
  for (const category of b.rows.categories) {
    const id = text(category, "id");
    const models = b.rows.models.filter((m) => m.category_id === id);
    for (const brand of new Set(models.map((m) => m.brand_id as string))) {
      const block = b.block(`brand-${id}-${brand}`, `${names.get(brand) ?? brand} · ${text(category, "name_he")}`, "דף היצרן");
      b.both(block, "seo_texts", { kind: "brand", key: `${id}/${brand}` }, "text", "טקסט", rich, { create });
    }
    for (const model of models.filter((m) => !m.whole_brand)) {
      const block = b.block(`model-${model.id}`, `${names.get(model.brand_id as string) ?? ""} ${text(model, "name_he")}`, "דף הדגם");
      b.both(block, "seo_texts", { kind: "model", key: model.id as string }, "text", "טקסט", rich, { create });
    }
  }
}
