/**
 * Reads every page of a running site and lists missing or repeated titles, descriptions and
 * H1s, wrong lengths, and text that is nearly the same on different pages. Also checks the
 * product addresses and their old ones, the brand in model titles, the structured data, and
 * that a model with no product and no text of its own is noindex and out of the sitemap.
 *
 * Until launch every page must be closed to search engines: by the general noindex tag if it
 * stays hidden after launch, and otherwise by name, so that the chat bot can read it. For a
 * launched site run it with NEXT_PUBLIC_SITE_LIVE=true.
 *
 *   npm run dev            (in one window)
 *   npm run seo-check      (or: node scripts/seo-check.mjs http://localhost:3000)
 *
 * Text marked `data-shared` is left out: the same product facts on every product page, and
 * the one-line templates of brand and model pages.
 */
import { readFileSync } from "node:fs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/+$/, "");
const MIN_WORDS = 12;
/** Share of three-word runs two paragraphs have in common before they count as the same. */
const SIMILAR = 0.5;

const live = process.env.NEXT_PUBLIC_SITE_LIVE === "true";
/** Told by name. Google is told by date instead: our chat bot skips a googlebot noindex. */
const ENGINES = ["bingbot", "yandex"];
const GOOGLE = '<meta name="robots" content="unavailable_after: 2020-01-01"';
/** Stay hidden after launch too. */
const PRIVATE = ["/cart", "/checkout", "/checkout/confirmation", "/search", "/photo-credits"];

function robotTags(html) {
  const general = /<meta name="robots" content="noindex/.test(html);
  const named = ENGINES.filter((name) => html.includes(`<meta name="${name}" content="noindex, follow"`));
  const closed = named.length === ENGINES.length && html.includes(GOOGLE);
  return { general, named: closed, noindex: general || named.length > 0 || html.includes(GOOGLE) };
}

const decode = (s) =>
  s.replace(/<!--.*?-->/gs, "").replace(/<[^>]+>/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const pages = new Map();
const queue = ["/", "/en", ...["/cart", "/checkout", "/search", "/terms", "/photo-credits"].flatMap((p) => [p, `/en${p}`])];
const seen = new Set(queue);
const broken = [];

/** The sitemap's pages are read too, linked or not. */
const xml = await (await fetch(`${base}/sitemap.xml`)).text();
const sitemap = new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
for (const path of sitemap) if (!seen.has(path)) queue.push((seen.add(path), path));

async function read(path) {
  const response = await fetch(base + path);
  if (!response.ok) return broken.push(`${response.status} ${path}`);
  const source = await response.text();
  const data = [...source.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
    .map((m) => JSON.parse(m[1]))
    .flatMap((item) => item["@graph"] ?? [item]);
  const html = source.replace(/<script\b.*?<\/script>/gs, "");
  for (const [, href] of html.matchAll(/<a\b[^>]*?href="(\/[^"#?]*)"/g)) {
    if (!seen.has(href) && !href.startsWith("/images")) queue.push((seen.add(href), href));
  }
  const main = /<main\b[^>]*>(.*)<\/main>/s.exec(html)?.[1] ?? "";
  const own = main.replace(/<(p|div|section)\b[^>]*\bdata-shared\b[^>]*>.*?<\/\1>/gs, "");
  const link = (rel, lang) => new RegExp(`<link rel="${rel}"${lang ? ` hrefLang="${lang}"` : ""} href="(.*?)"`, "i").exec(html)?.[1];
  const pathOf = (url) => url && new URL(url).pathname;
  pages.set(path, {
    data,
    canonical: pathOf(link("canonical")),
    he: pathOf(link("alternate", "he")),
    en: pathOf(link("alternate", "en")),
    ...robotTags(html),
    links: [...html.matchAll(/<a\b[^>]*?href="(\/[^"#?]*)/g)].map((m) => m[1]),
    noProduct: html.includes("data-no-product"),
    main: decode(main) + decode(/<meta name="description" content="(.*?)"/s.exec(html)?.[1] ?? ""),
    ownText: html.includes("data-page-text"),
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

const kind = (path) => path.replace(/^\/en(?=\/|$)/, "");
const slugs = JSON.parse(readFileSync(new URL("../data/kit-slugs.json", import.meta.url), "utf8"));

// Product addresses: readable, with their own canonical and language links.
const oldPaths = new Set(Object.keys(slugs).flatMap((id) => [`/kits/${id}`, `/en/kits/${id}`]));
for (const [path, page] of pages) {
  for (const href of page.links) if (oldPaths.has(href)) problems.push(`link to an old address on ${path}: ${href}`);
  const own = kind(path);
  if (!own.startsWith("/kits/")) continue;
  if (!/^\/kits\/[a-z0-9-]+-(\d+|sample-\d+|acc-[a-z0-9-]+)$/.test(own)) problems.push(`product address is not readable: ${path}`);
  if (page.canonical !== path) problems.push(`canonical is ${page.canonical}: ${path}`);
  if (page.he !== own || (page.en && page.en !== `/en${own}`)) problems.push(`wrong language links: ${path}`);
  if (!own.includes("-sample-") && !sitemap.has(path)) problems.push(`product not in the sitemap: ${path}`);
}
for (const path of sitemap) if (oldPaths.has(path)) problems.push(`old address in the sitemap: ${path}`);
for (const [id, slug] of Object.entries(slugs)) {
  for (const prefix of ["", "/en"]) {
    const response = await fetch(`${base}${prefix}/kits/${id}`, { redirect: "manual" });
    const to = response.headers.get("location");
    if (response.status !== 308 || new URL(to ?? "", base).pathname !== `${prefix}/kits/${slug}`) {
      problems.push(`no permanent redirect from ${prefix}/kits/${id}: ${response.status} ${to}`);
    } else if (!pages.has(`${prefix}/kits/${slug}`) && !(await fetch(`${base}${prefix}/kits/${slug}`)).ok) {
      problems.push(`redirect to a missing page: ${prefix}/kits/${slug}`);
    }
  }
}

// Model pages: the brand once in each language's spelling, and the noindex rule.
const HEBREW_ALIASES = { "Sea-Doo": "סידו" };
const times = (text, part) => text.split(part).length - 1;
const crumbs = (page) => page?.data.find((item) => item["@type"] === "BreadcrumbList")?.itemListElement ?? [];
let modelPages = 0;
for (const [path, page] of pages) {
  const trail = crumbs(page);
  if (kind(path).startsWith("/kits/") || trail.length !== 4) continue;
  modelPages++;
  const brand = trail[2].name;
  const latin = crumbs(pages.get(`/en${kind(path)}`))[2]?.name;
  if (!latin) problems.push(`no English page to take the brand from: ${path}`);
  const hebrew = path.startsWith("/en/") ? undefined : (HEBREW_ALIASES[latin] ?? (brand === latin ? undefined : brand));
  const h1 = page.h1[0] ?? "";
  for (const [where, text] of [["title", page.title], ["H1", h1]]) {
    if (times(text, latin) !== 1) problems.push(`${where} names ${latin} ${times(text, latin)} times: ${path}`);
  }
  if (hebrew && !page.title.includes(`(${hebrew})`)) problems.push(`title lacks (${hebrew}): ${path}`);
  if (hebrew && h1.includes(hebrew)) problems.push(`H1 has the Hebrew brand: ${path}`);
  const empty = page.noProduct && !page.ownText;
  if (empty && !page.general) problems.push(`empty model page is indexable: ${path}`);
  if (empty && sitemap.has(path)) problems.push(`empty model page is in the sitemap: ${path}`);
  if (!empty && !sitemap.has(path)) problems.push(`model page is not in the sitemap: ${path}`);
  if (!empty && live && page.noindex) problems.push(`model page is noindex: ${path}`);
}
if (!modelPages) problems.push("no model pages found");

// Robots tags: see the top of this file. The confirmation page is linked from nowhere.
const confirmation = await Promise.all(
  ["/checkout/confirmation", "/en/checkout/confirmation"].map(async (path) => [path, robotTags(await (await fetch(base + path)).text())]),
);
for (const [path, tags] of [...pages, ...confirmation]) {
  if (PRIVATE.includes(path.replace(/^\/en(?=\/)/, ""))) {
    if (!tags.general) problems.push(`private page lacks the general noindex tag: ${path}`);
  } else if (!live && !tags.general && !tags.named) {
    problems.push(`draft page can be indexed: ${path}`);
  }
  if (!live && sitemap.has(path) && tags.general) problems.push(`the chat bot is turned away: ${path}`);
}

// What the chat bot's website sync skips: noindex in the header, or in the robots or googlebot tag.
for (const path of live ? [] : sitemap) {
  const response = await fetch(base + path);
  const html = await response.text();
  const told = [response.headers.get("x-robots-tag") ?? "", ...[...html.matchAll(/<meta name="(?:robots|googlebot)" content="([^"]*)"/g)].map((m) => m[1])];
  if (told.some((value) => /\b(noindex|none)\b/i.test(value))) problems.push(`the chat bot skips: ${path}`);
}

// The login and admin pages: never indexed, stored or listed, and without the chat or WhatsApp.
for (const path of ["/login", "/set-password", "/supplier", "/admin", "/admin/users", "/admin/activity", "/admin/setup"]) {
  const response = await fetch(base + path, { redirect: "manual" });
  const html = await response.text();
  if (!response.headers.get("x-robots-tag")?.includes("noindex")) problems.push(`no X-Robots-Tag: ${path}`);
  if (!response.headers.get("cache-control")?.includes("no-store")) problems.push(`may be cached: ${path}`);
  if (/widget\.js|whatsapp|wa\.me/i.test(html)) problems.push(`chat or WhatsApp on: ${path}`);
  if (sitemap.has(path)) problems.push(`private page in the sitemap: ${path}`);
}

// Services offered by quote are indexed, and promise no supply time.
for (const slug of ["vehicle-branding", "scooters", "e-scooters", "kids", "accessories"]) {
  for (const path of [`/${slug}`, `/en/${slug}`]) {
    if (!sitemap.has(path)) problems.push(`not in the sitemap: ${path}`);
    if (live && pages.get(path)?.noindex) problems.push(`service page is noindex: ${path}`);
    if (/1-4/.test(pages.get(path)?.main ?? "1-4")) problems.push(`quoted service promises 1-4 days: ${path}`);
  }
}

// Structured data: the business is a store, and products are made to order.
for (const path of ["/", "/en"]) {
  const store = pages.get(path)?.data.find((item) => item["@type"] === "Store");
  const missing = ["telephone", "address", "logo", "sameAs", "areaServed"].filter((key) => !store?.[key]?.length && !store?.[key]?.["@type"]);
  if (missing.length) problems.push(`store data is missing ${missing.join(", ")}: ${path}`);
}
for (const [path, page] of pages) {
  const product = page.data.find((item) => item["@type"] === "Product");
  if (!product) {
    if (kind(path).startsWith("/kits/")) problems.push(`no product data: ${path}`);
    continue;
  }
  if ("image" in product && !product.image.length) problems.push(`product data has an empty image: ${path}`);
  if (product.offers && product.offers.availability !== "https://schema.org/MadeToOrder") problems.push(`product is not made to order: ${path}`);
}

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
