/**
 * The formatting the admin's editor writes into a text: **bold**, lines that begin "- " for a list,
 * and [words](address) for a link. Read into plain data, never into HTML from the database.
 */
export type Span = { text: string; bold?: boolean; href?: string };
export type Block = { list: boolean; lines: Span[][] };

/** Only addresses a visitor can safely follow. */
export const safeHref = (href: string) => /^(https?:\/\/|tel:|mailto:|\/(?!\/))[^\s]*$/i.test(href);

const mark = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

export function spans(line: string, bold = false): Span[] {
  const found: Span[] = [];
  let at = 0;
  const plain = (text: string) => text && found.push(bold ? { text, bold } : { text });
  for (const match of line.matchAll(mark)) {
    plain(line.slice(at, match.index));
    const [all, strong, words, href] = match;
    if (strong !== undefined) found.push(...spans(strong, true));
    else if (safeHref(href)) found.push(...spans(words, bold).map((span) => ({ ...span, href })));
    else plain(all);
    at = match.index + all.length;
  }
  plain(line.slice(at));
  return found;
}

/** Paragraphs and lists. Empty lines only separate. */
export function blocks(text: string | string[]): Block[] {
  const found: Block[] = [];
  for (const line of (Array.isArray(text) ? text : [text]).flatMap((t) => t.split("\n"))) {
    const item = /^\s*- (.*)$/.exec(line)?.[1];
    if (!line.trim()) continue;
    const last = found[found.length - 1];
    if (item !== undefined && last?.list) last.lines.push(spans(item));
    else found.push({ list: item !== undefined, lines: [spans(item ?? line)] });
  }
  return found;
}

/** The words alone, for search engines and other places without formatting. */
export const plainText = (text: string | string[]) => blocks(text).flatMap((b) => b.lines.map((line) => line.map((s) => s.text).join(""))).join("\n");
