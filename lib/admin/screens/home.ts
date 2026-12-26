/** The home page: the top, the "why us" points, the parts and their order, and what is picked for it. */
import "server-only";
import { toEmbed } from "../../embed";
import { homeSectionIds, homeSectionNames, type HomeSection } from "../../home-sections";
import type { HeroSlide } from "../../content/types";
import { placeholderFor } from "../../seo";
import { tempImage } from "../../temp";
import { insert, Invalid, remove } from "../changes";
import { picture } from "../fields";
import { Builder, filled, text } from "./store";

const media = /^\/(media\/[0-9a-f]{20}\.(mp4|webm)|videos\/[\w./-]+)$/;

/** What the editor sends for a new top picture or video. */
function slideFrom(value: string): HeroSlide {
  const wrong = () => new Invalid({ "hero.media": "הקובץ לא תקין. העלו אותו מחדש." });
  const d = JSON.parse(value) as { type?: string; src?: string; video?: string; poster?: string; width?: number; height?: number };
  if (d.type === "photo" && picture.safeParse(d.src).success) return { type: "photo", src: d.src! };
  if (d.type === "video" && media.test(d.video ?? "") && picture.safeParse(d.poster).success && Number(d.width) > 0 && Number(d.height) > 0) {
    const webm = d.video!.endsWith(".webm");
    const source = { mp4: webm ? "" : d.video!, webm: webm ? d.video! : "", poster: d.poster!, width: Math.round(d.width!), height: Math.round(d.height!) };
    return { type: "video", mirror: false, desktop: source, mobile: source };
  }
  throw wrong();
}

/** A short TikTok address leads to the full one. Only TikTok is ever asked. */
async function fullAddress(url: string): Promise<string> {
  if (!/^https:\/\/((vm|vt)\.tiktok\.com\/|(www\.)?tiktok\.com\/t\/)[\w-]+\/?/i.test(url)) return url;
  try {
    const found = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
    const next = new URL(found.headers.get("location") ?? url, url);
    return /(^|\.)tiktok\.com$/.test(next.hostname) ? `${next.origin}${next.pathname}` : url;
  } catch {
    return url;
  }
}

export function home(b: Builder) {
  const top = b.block("hero", "ראש הדף", "הכותרת הגדולה, השורה שמתחתיה, הכפתור והתמונה או הסרטון שברקע.");
  b.ui(top, "hero.title", "כותרת");
  b.ui(top, "hero.text", "טקסט");
  b.ui(top, "hero.cta", "כפתור");
  const slide = b.rows.pictures.find((r) => r.kind === "hero" && r.visible !== false)?.data as HeroSlide | undefined;
  b.field(top, { id: "hero.media", name: "media", label: "תמונה או סרטון ברקע", type: "media", current: slide ? (slide.type === "photo" ? slide.src : slide.desktop.poster) : "", hint: "סרטון: MP4 קצר ובלי קול, עד 3.8MB." }, "", {
    label: "תמונה או סרטון",
    parts: () => [{ table: "pictures", where: { kind: "hero" } }],
    write: async (client, value) => {
      const data = slideFrom(value);
      await remove(client, "pictures", { kind: "hero" });
      await insert(client, "pictures", { kind: "hero", key: "1", data, sort_order: 10 });
    },
  });

  const why = b.block("why", "למה אנחנו", "שלוש הנקודות שמתחת לראש הדף. הנקודה השנייה מופיעה גם בתחתית דפי המוצרים.");
  b.ui(why, "why.title", "כותרת");
  for (const i of [0, 1, 2]) {
    b.ui(why, `why.items.${i}.title`, `נקודה ${i + 1}, כותרת`);
    b.ui(why, `why.items.${i}.text`, `נקודה ${i + 1}, טקסט`, { type: "long" });
  }

  const rows = b.rows.home_sections.filter((r) => r.kind === "section");
  const order = [...rows.map((r) => text(r, "key")).filter((id) => id in homeSectionNames), ...homeSectionIds.filter((id) => !rows.some((r) => r.key === id))] as HomeSection[];
  const parts = b.block("sections", "חלקי הדף", "באיזה סדר הם מופיעים מתחת לראש הדף, ומה מוסתר.");
  b.list(
    parts, "home_sections", { kind: "section" }, { id: "sections", fields: [], sortable: true, hideable: true },
    order.map((id) => ({ id, title: homeSectionNames[id], values: {}, visible: rows.find((r) => r.key === id)?.visible !== false })),
    (item) => {
      if (!(item.id in homeSectionNames)) throw new Invalid({ sections: "חלק לא מוכר. רעננו את הדף." });
      return { kind: "section", key: item.id };
    },
    (row) => text(row, "key"),
  );

  const sold = new Map(b.rows.products.filter((p) => p.catalog_id !== null && !p.is_sample).map((p) => [String(p.catalog_id), text(p, "name_he")]));
  const featured = b.block("featured", "סטים נבחרים", "באתר מופיעים עד ארבעה מכל סוג כלי, מוצרים עם תמונה ראשונים. לפני ההשקה מופיעים שם גם עיצובי הדוגמה.");
  b.ui(featured, "featured.title", "כותרת");
  b.list(
    featured, "featured_sets", {}, { id: "featured", fields: [], add: "הוספת מוצר", choices: [...sold], removable: true, sortable: true },
    b.rows.featured_sets.map((r) => ({ id: String(r.catalog_id), title: sold.get(String(r.catalog_id)) ?? `מוצר ${r.catalog_id}`, values: {}, visible: true })),
    (item) => {
      if (!/^\d+$/.test(item.id)) throw new Invalid({ featured: "בחרו מוצר מהרשימה" });
      return { catalog_id: Number(item.id) };
    },
    (row) => String(row.catalog_id),
  );

  const videos = b.block("installs", "סרטוני טיקטוק", "מדביקים קישור לסרטון (בטיקטוק: שיתוף, העתקת קישור). עובד גם עם יוטיוב ואינסטגרם.");
  b.ui(videos, "media.realTitle", "כותרת");
  b.ui(videos, "media.realEyebrow", "שורה מתחת לכותרת");
  b.ui(videos, "media.stockTitle", "כותרת כשתמונות הסרטונים זמניות");
  b.ui(videos, "media.stockEyebrow", "שורה מתחתיה");
  b.list(
    videos, "videos", { kind: "install" },
    {
      id: "installs", add: "הוספת סרטון", removable: true, sortable: true, hideable: true,
      fields: [
        { name: "url", label: "קישור לסרטון", ltr: true },
        { name: "title_he", label: "כותרת בעברית" },
        { name: "title_en", label: "כותרת באנגלית", ltr: true },
        { name: "thumbnail", label: "תמונה לכרטיס", type: "picture", hint: "לא חובה. בלי תמונה מופיעה תמונה זמנית, ואחרי ההשקה כרטיס AKRISH." },
      ],
    },
    b.rows.videos.filter((r) => r.kind === "install").map((r) => ({
      id: text(r, "key"), title: text(r, "title_he"), visible: r.visible !== false,
      values: { url: text(r, "url"), title_he: text(r, "title_he"), title_en: text(r, "title_en"), thumbnail: text(r, "thumbnail") },
    })),
    async (item, at) => {
      const url = await fullAddress(filled(item, "url", "installs", "קישור", at));
      const embed = toEmbed(url);
      if (!embed) throw new Invalid({ installs: `שורה ${at + 1}: הקישור לא מוביל לסרטון. העתיקו את הקישור מהסרטון עצמו.` });
      const thumbnail = item.values.thumbnail ?? "";
      if (thumbnail && !picture.safeParse(thumbnail).success) throw new Invalid({ installs: "תמונה לא תקינה. העלו אותה מחדש." });
      const handle = /tiktok\.com\/(@[\w.-]+)\//.exec(url)?.[1] ?? "";
      const title = item.values.title_he?.trim() || handle || "סרטון";
      return { kind: "install", key: String(at + 1), url, thumbnail, handle, title_he: title, title_en: item.values.title_en?.trim() || null };
    },
    (row) => text(row, "key"),
  );

  const tiles = b.block("tiles", "ריבועי סוגי הכלים", "ארבעת הריבועים הגדולים. התמונה של כל ריבוע היא התמונה של הקטגוריה, ומשנים אותה במסך הקטגוריות.");
  b.ui(tiles, "shopByType", "כותרת");
  b.list(
    tiles, "home_sections", { kind: "tile" },
    { id: "tiles", sortable: true, hideable: true, fields: [{ name: "name_he", label: "שם בעברית" }, { name: "name_en", label: "שם באנגלית", ltr: true }, { name: "models_he", label: "שורת דגמים בעברית" }, { name: "models_en", label: "שורת דגמים באנגלית", ltr: true }] },
    b.rows.home_sections.filter((r) => r.kind === "tile").map((r) => ({
      id: text(r, "key"), title: text(r, "name_he"), visible: r.visible !== false,
      values: { name_he: text(r, "name_he"), name_en: text(r, "name_en"), models_he: text(r, "models_he"), models_en: text(r, "models_en") },
    })),
    (item, at, old) => {
      if (!old) throw new Invalid({ tiles: "ריבוע לא מוכר. רעננו את הדף." });
      return { ...old, name_he: filled(item, "name_he", "tiles", "שם", at), name_en: item.values.name_en || null, models_he: item.values.models_he || null, models_en: item.values.models_en || null };
    },
    (row) => text(row, "key"),
  );

  const others = b.block("others", "שאר הכותרות והכפתורים בדף");
  const wording: [string, string, ("long" | "text")?][] = [
    ["finder.title", "חיפוש סט, כותרת"], ["finder.intro", "חיפוש סט, הסבר", "long"], ["finder.submit", "חיפוש סט, כפתור"], ["finder.unsure", "חיפוש סט, קישור לוואטסאפ"],
    ["preview.title", "הסט על הכלי, כותרת"], ["preview.text", "הסט על הכלי, טקסט", "long"], ["preview.cta", "הסט על הכלי, כפתור"],
    ["custom.title", "עיצוב אישי, כותרת"], ["custom.text", "עיצוב אישי, טקסט", "long"], ["custom.cta", "עיצוב אישי, כפתור"],
    ["guides.title", "מדריכים, כותרת"], ["installBanner.title", "התקנת הסט, כותרת"], ["installBanner.text", "התקנת הסט, טקסט", "long"], ["installBanner.cta", "התקנת הסט, כפתור"],
    ["noModel", "לא מצאתם דגם, כותרת"], ["media.chat", "כפתור וואטסאפ"],
  ];
  for (const [key, label, type] of wording) b.ui(others, key, label, { type });
  const custom = b.find("pictures", { kind: "home-custom", key: "custom" })?.data as string | undefined;
  b.field(others, { id: "custom.picture", name: "picture", label: "תמונת העיצוב האישי", type: "picture", current: custom ?? tempImage("custom") ?? placeholderFor("/images/banner.jpg") }, custom ?? "", {
    label: "תמונת העיצוב האישי",
    parts: () => [{ table: "pictures", where: { kind: "home-custom" } }],
    write: async (client, value) => {
      if (value && !picture.safeParse(value).success) throw new Invalid({ "custom.picture": "תמונה לא תקינה. העלו אותה מחדש." });
      await remove(client, "pictures", { kind: "home-custom" });
      if (value) await insert(client, "pictures", { kind: "home-custom", key: "custom", data: value });
    },
  });
}
