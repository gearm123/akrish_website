/** How typed values are checked. Every message is read by someone who is not technical. */
import * as z from "zod";
import { Invalid } from "./changes";

export const text = (label: string, max = 300) => z.string(`${label}: חסר`).trim().max(max, `${label}: ארוך מדי (עד ${max} תווים)`);
export const needed = (label: string, max = 200) => text(label, max).min(2, `${label}: צריך לפחות 2 תווים`);

/** "" for no price. */
export function price(typed: string, field: string): number | undefined {
  const clean = typed.replace(/[₪,\s]/g, "");
  if (!clean) return undefined;
  const amount = Number(clean);
  if (!/^\d+(\.\d{1,2})?$/.test(clean) || amount <= 0 || amount > 1_000_000) throw new Invalid({ [field]: "מחיר: כתבו מספר גדול מאפס, למשל 450" });
  return amount;
}

/** "2015-2019, 2022, 2024-" into ranges. */
export function years(typed: string, field = "years"): [number, number?][] | null {
  const parts = typed.split(",").map((p) => p.trim().replace(/[–—]/g, "-")).filter(Boolean);
  const found = parts.map((part): [number, number?] => {
    const match = /^(\d{4})(\s*-\s*(\d{4})?)?$/.exec(part);
    const from = Number(match?.[1]);
    const to = match?.[2] === undefined ? from : match[3] ? Number(match[3]) : undefined;
    if (!match || from < 1950 || from > 2100 || (to !== undefined && (to < from || to > 2100))) {
      throw new Invalid({ [field]: "שנים: כתבו למשל 2015-2019, 2022 או 2023- (מ-2023 והלאה)" });
    }
    return to === undefined ? [from] : [from, to];
  });
  return found.length ? found : null;
}
export const yearsText = (ranges: unknown) => ((ranges as [number, number?][] | null) ?? []).map(([from, to]) => (from === to ? `${from}` : `${from}-${to ?? ""}`)).join(", ");

/** A picture of the site's own, or one uploaded here. */
export const picture = z.string().max(300).regex(/^\/(images|media)\/[\w./-]+$/, "תמונה לא תקינה. העלו אותה מחדש.");

export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const found = schema.safeParse(input);
  if (found.success) return found.data;
  throw new Invalid(Object.fromEntries(found.error.issues.map((issue) => [issue.path.join(".") || "form", issue.message])));
}

export const slugify = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
