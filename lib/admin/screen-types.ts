/** A screen of the admin as data: fields and lists. Shared by the server and the editor. */
export type FieldType = "text" | "long" | "rich" | "check" | "select" | "picture" | "media";
export type FieldSpec = { name: string; label: string; type?: FieldType; ltr?: boolean; options?: [string, string][]; hint?: string };
/** `current`: what the site shows while the field is empty. */
export type Field = FieldSpec & { id: string; value: string; current?: string };
export type Item = { id: string; title: string; values: Record<string, string>; visible: boolean };
export type List = {
  id: string;
  fields: FieldSpec[];
  items: Item[];
  /** The button that adds one; with `choices` it is picked from them instead. */
  add?: string;
  choices?: [string, string][];
  removable?: boolean;
  sortable?: boolean;
  hideable?: boolean;
};
export type Block = { id: string; title: string; about?: string; fields?: Field[]; list?: List };
export type Screen = { title: string; about: string; blocks: Block[]; /** Asked before saving. */ confirm?: string; /** Many blocks: shown by a search box. */ search?: boolean; url?: string };
/** Only what was changed. */
export type ScreenInput = { fields: Record<string, string>; lists: Record<string, Item[]> };

export const screenIds = ["home", "settings", "guides", "faq", "custom", "terms", "category-texts", "brand-texts", "all-texts"] as const;
export type ScreenId = (typeof screenIds)[number];
export const isScreen = (value: string): value is ScreenId => (screenIds as readonly string[]).includes(value);

/** Under "עמודים וטקסטים". */
export const pageScreens: { id: ScreenId; title: string; about: string }[] = [
  { id: "guides", title: "מדריכי התקנה וסרטונים", about: "השלבים והסרטון של כל מדריך, בדף ההתקנה ובדף הבית." },
  { id: "faq", title: "שאלות ותשובות", about: "בדף השאלות ובדפי הקטגוריות." },
  { id: "custom", title: "דף עיצוב אישי", about: "הכותרות, השלבים והכפתור." },
  { id: "terms", title: "תנאי הזמנה", about: "מה שהלקוח מאשר בזמן ההזמנה." },
  { id: "category-texts", title: "טקסטים של קטגוריות", about: "הטקסט שמתחת למוצרים בדף של כל קטגוריה." },
  { id: "brand-texts", title: "טקסטים של יצרנים ודגמים", about: "הטקסט שמתחת למוצרים בדף של כל יצרן וכל דגם." },
  { id: "all-texts", title: "כל שאר הטקסטים והשמות", about: "כפתורים, כותרות, הודעות, סל והזמנה, שמות צבעים וחומרים. מוצאים לפי חיפוש." },
];
