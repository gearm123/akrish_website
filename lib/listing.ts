/** Listing state that lives in the URL: filters, sort and page number. */
import { sorts, type Sort } from "./catalog";

export const PAGE_SIZE = 24;

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export type ListingQuery = { brand?: string; model?: string; year?: number; color?: string; style?: string; sort: Sort; page: number };

export async function parseQuery(searchParams: SearchParams): Promise<ListingQuery> {
  const raw = await searchParams;
  const one = (key: string) => (typeof raw[key] === "string" && raw[key] ? (raw[key] as string) : undefined);
  const number = (key: string) => (/^[1-9]\d{0,3}$/.test(one(key) ?? "") ? Number(one(key)) : undefined);
  return {
    brand: one("brand"),
    model: one("model"),
    year: number("year"),
    color: one("color"),
    style: one("style"),
    sort: sorts.find((s) => s === one("sort")) ?? "newest",
    page: number("page") ?? 1,
  };
}

export const isFiltered = (q: ListingQuery) => Boolean(q.brand || q.model || q.year || q.color || q.style);

/** The query string without defaults, "" or "?...". */
export function queryString(q: ListingQuery, page = q.page) {
  const params = new URLSearchParams();
  for (const key of ["brand", "model", "year", "color", "style"] as const) if (q[key]) params.set(key, String(q[key]));
  if (q.sort !== "newest") params.set("sort", q.sort);
  if (page > 1) params.set("page", String(page));
  return params.size ? `?${params}` : "";
}

/** Filtered and sorted views point at the clean page; only plain page 2+ is its own page. */
export const canonicalPath = (path: string, q: ListingQuery) =>
  q.page > 1 && !isFiltered(q) && q.sort === "newest" ? `${path}?page=${q.page}` : path;

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));
export const pageOf = <T>(items: T[], page: number) => items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
