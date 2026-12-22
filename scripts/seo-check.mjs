/**
 * Reads every page of a running site and lists missing or repeated titles, descriptions and
 * H1s, wrong lengths, and text that is nearly the same on different pages.
 *
 *   npm run dev            (in one window)
 *   npm run seo-check      (or: node scripts/seo-check.mjs http://localhost:3000)
 *
 * Text marked `data-shared` is left out: the same product facts on every product page, and
 * the one-line templates of brand and model pages.
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/+$/, "");
const MIN_WORDS = 12;
/** Share of three-word runs two paragraphs have in common before they count as the same. */
const SIMILAR = 0.5;

const decode = (s) =>
  s.replace(/<!--.*?-->/gs, "").replace(/<[^>]+>/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const pages = new Map();
const queue = ["/", "/en", ...["/cart", "/checkout", "/search", "/terms"].flatMap((p) => [p, `/en${p}`])];
const seen = new Set(queue);
const broken = [];

async function read(path) {
  const response = await fetch(base + path);
  if (!response.ok) return broken.push(`${response.status} ${path}`);
  const html = (await response.text()).replace(/<script\b.*?<\/script>/gs, "");
  for (const [, href] of html.matchAll(/<a\b[^>]*?href="(\/[^"#?]*)"/g)) {
    if (!seen.has(href) && !href.startsWith("/images")) queue.push((seen.add(href), href));
  }
  const main = /<main\b[^>]*>(.*)<\/main>/s.exec(html)?.[1] ?? "";
  const own = main.replace(/<(p|div|section)\b[^>]*\bdata-shared\b[^>]*>.*?<\/\1>/gs, "");
  pages.set(path, {
    title: decode(/<title>(.*?)<\/title>/s.exec(html)?.[1] ?? ""),
    description: decode(/<meta name="description" content="(.*?)"/s.exec(html)?.[1] ?? ""),
    h1: [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gs)].map((m) => decode(m[1])),
    image: /<meta property="og:image" content="(.*?)"/.exec(html)?.[1],
    paragraphs: [...own.matchAll(/<(p|li|dd)\b[^>]*>((?:(?!<(?:p|li|dd|ul|ol)\b).)*?)<\/\1>/gs)]
      .map((m) => decode(m[2]))
      .filter((text) => text.split(" ").length >= MIN_WORDS),
  });
}

while (queue.length) await Promise.all(queue.splice(0, 8).map(read));

const problems = broken.map((b) => `broken link: ${b}`);
const groups = { title: new Map(), description: new Map(), h1: new Map() };
const images = new Set();
for (const [path, page] of pages) {
  const { title, description, h1, image } = page;
  if (!title) problems.push(`no title: ${path}`);
  else if (title.length > 60) problems.push(`title is ${title.length} characters: ${path}`);
  if (!description) problems.push(`no description: ${path}`);
  else if (description.length < 120 || description.length > 155) problems.push(`description is ${description.length} characters: ${path}`);
  if (h1.length !== 1) problems.push(`${h1.length} H1 headings: ${path}`);
  if (!image) problems.push(`no Open Graph image: ${path}`);
  else images.add(new URL(image).pathname);
  for (const [kind, value] of [["title", title], ["description", description], ["h1", h1[0]]]) {
    if (value) groups[kind].set(value, [...(groups[kind].get(value) ?? []), path]);
  }
}
for (const [kind, values] of Object.entries(groups)) {
  for (const [value, paths] of values) if (paths.length > 1) problems.push(`same ${kind} on ${paths.join(", ")}: ${value}`);
}
for (const image of images) if (!(await fetch(base + image)).ok) problems.push(`missing image: ${image}`);

const shingles = (text) => {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.slice(2).map((_, i) => words.slice(i, i + 3).join(" ")));
};
const all = [...pages].flatMap(([path, page]) => page.paragraphs.map((text) => ({ path, text, set: shingles(text) })));
const reported = new Set();
for (let i = 0; i < all.length; i++) {
  for (let j = i + 1; j < all.length; j++) {
    const [a, b] = [all[i], all[j]];
    if (a.path === b.path || reported.has(a.text)) continue;
    let common = 0;
    for (const s of a.set) if (b.set.has(s)) common++;
    if (common / (a.set.size + b.set.size - common) < SIMILAR) continue;
    reported.add(a.text);
    problems.push(`almost the same text on ${a.path} and ${b.path}: ${a.text.slice(0, 90)}`);
  }
}

console.log(problems.join("\n"));
console.log(`${pages.size} pages, ${all.length} paragraphs compared, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
