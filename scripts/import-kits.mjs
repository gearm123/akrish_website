// Turns media-source/ into WebP files under public/images and entries in
// data/imported-kits.json. Without --write it only reports what it would do.
//
//   media-source/kits/<model>/<designCode>_<colour>_<full|partial>.<ext>   a finished picture of one
//                                             colour and coverage; one design code is one kit
//   media-source/kits/<model>/<color>/<designCode>.<ext>   the flat artwork of a kit in one colour
//   media-source/installed/<model>/*                       photos of installed kits
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

// The data files import each other without ".ts", as the site's bundler allows; plain Node needs telling.
registerHooks?.({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (!specifier.startsWith(".")) throw error;
      return next(`${specifier}.ts`, context);
    }
  },
});
const { categories } = await import("../data/categories.ts");
const { colors } = await import("../data/options.ts");
const { models } = await import("../data/vehicles.ts");

const root = fileURLToPath(new URL("..", import.meta.url));
const MAX = 2000;
const images = new Set([".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".avif"]);

const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const slug = (code) => code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A folder names a model, or a category that has no models (kids). */
function findOwner(folder) {
  const wanted = normalize(folder);
  const model = models.find((m) => normalize(m.slug) === wanted || normalize(m.name.en) === wanted);
  if (model) return { folder: model.id, model: model.id };
  const category = categories.find((c) => normalize(c.slug) === wanted && !models.some((m) => m.categoryId === c.id));
  return category && { folder: category.id, category: category.id };
}

const findColor = (folder) =>
  colors.find((c) => [c.id, c.name.he, c.name.en].some((name) => normalize(name) === normalize(folder)));

async function files(dir) {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && !e.name.startsWith(".") && !["thumbs.db", "desktop.ini"].includes(e.name.toLowerCase()))
    .map((e) => join(e.parentPath, e.name))
    .sort();
}

/** Upright, at most MAX pixels a side. sharp writes no EXIF or GPS data unless asked to. */
const toWebp = (input) =>
  sharp(input).rotate().resize(MAX, MAX, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();

export async function importKits({ source = join(root, "media-source"), target = root, write = false, today = new Date().toISOString().slice(0, 10) } = {}) {
  const catalogPath = join(target, "data", "imported-kits.json");
  const catalog = existsSync(catalogPath) ? JSON.parse(await readFile(catalogPath, "utf8")) : { kits: [], installed: {} };
  const added = [];
  const updated = [];
  const photos = [];
  const unmatched = [];
  const skip = (file, reason) => unmatched.push({ file: relative(source, file).replaceAll("\\", "/"), reason });

  async function convert(file, url) {
    try {
      const webp = await toWebp(await readFile(file));
      if (write) {
        const out = join(target, "public", url);
        await mkdir(dirname(out), { recursive: true });
        await writeFile(out, webp);
      }
      return true;
    } catch (error) {
      skip(file, `cannot read the image (${error.message.split("\n")[0]})`);
      return false;
    }
  }

  /** What a file's place and name say, or why it cannot be used. */
  function read(file) {
    if (!images.has(extname(file).toLowerCase())) return { reason: "unsupported file type" };
    const parts = relative(join(source, "kits"), file).split(/[\\/]/);
    const name = basename(file, extname(file));
    const finished = parts.length === 2 ? name.match(/^(.+)_([^_]+)_(full|partial)$/i) : null;
    if (!finished && parts.length !== 3) return { reason: "expected kits/<model>/<designCode>_<colour>_<full|partial>" };
    const code = finished ? finished[1] : name;
    const colorName = finished ? finished[2] : parts[1];
    const coverage = finished?.[3].toLowerCase();
    const owner = findOwner(parts[0]);
    const color = findColor(colorName);
    if (!owner) return { reason: `unknown model "${parts[0]}"` };
    if (!color) return { reason: `unknown colour "${colorName}"` };
    if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]*$/.test(code)) return { reason: "design code must use English letters, digits, - _ ." };
    if (/^sample-/.test(slug(code))) return { reason: "design codes starting with SAMPLE are reserved" };
    return { code, owner, color: color.id, coverage };
  }

  // One design code is one kit: it may repeat only as other colours or coverages of the same model.
  const kitFiles = (await files(join(source, "kits"))).map((file) => ({ file, ...read(file) }));
  const designs = new Map();
  for (const entry of kitFiles.filter((e) => !e.reason)) {
    const list = designs.get(slug(entry.code)) ?? [];
    designs.set(slug(entry.code), [...list, entry]);
  }
  const clashes = (list) =>
    new Set(list.map((e) => e.owner.folder)).size > 1 ||
    (list.length > 1 && list.some((e) => !e.coverage)) ||
    new Set(list.map((e) => `${e.color} ${e.coverage}`)).size < list.length;

  for (const { file, reason } of kitFiles) if (reason) skip(file, reason);

  for (const [key, list] of designs) {
    if (clashes(list)) {
      for (const { file, code } of list) skip(file, `design code "${code}" is used by more than one file`);
      continue;
    }
    const index = catalog.kits.findIndex((kit) => slug(kit.designCode) === key);
    const before = catalog.kits[index];
    const variants = [...(before?.variants ?? [])];
    let changed = false;
    for (const { file, owner, color, coverage } of list) {
      const url = `/images/kits/${owner.folder}/${[key, ...(coverage ? [color, coverage] : [])].join("_")}.webp`;
      if (!(await convert(file, url))) continue;
      const variant = { color, ...(coverage ? { coverage } : {}), image: url };
      // A kit in one flat colour is replaced by its picture, not joined by it.
      const at = variants.findIndex((v) => !coverage || !v.coverage || (v.color === color && v.coverage === coverage));
      if (at < 0) variants.push(variant);
      else variants[at] = variant;
      changed = true;
    }
    if (!changed) continue;
    const { code, owner } = list[0];
    // Full before partial, so a full set is what a kit shows first. The first colour stays first.
    const order = [...new Set(variants.map((v) => v.color))];
    variants.sort((a, b) => order.indexOf(a.color) - order.indexOf(b.color) || (a.coverage ?? "").localeCompare(b.coverage ?? ""));
    // A hand-edited style and the first import date survive a second import.
    const entry = {
      designCode: code,
      ...(owner.model ? { model: owner.model } : { category: owner.category }),
      style: before?.style ?? "regular",
      variants,
      createdAt: before?.createdAt ?? today,
    };
    if (before) { catalog.kits[index] = entry; updated.push(code); }
    else { catalog.kits.push(entry); added.push(code); }
  }

  for (const file of await files(join(source, "installed"))) {
    const parts = relative(join(source, "installed"), file).split(/[\\/]/);
    if (!images.has(extname(file).toLowerCase())) { skip(file, "unsupported file type"); continue; }
    const owner = parts.length > 1 ? findOwner(parts[0]) : undefined;
    if (!owner) { skip(file, parts.length > 1 ? `unknown model "${parts[0]}"` : "expected installed/<model>/<photo>"); continue; }

    // Named by content, so camera file names (which can carry names or dates) are not published.
    const hash = createHash("sha256").update(await readFile(file)).digest("hex").slice(0, 12);
    const url = `/images/installed/${owner.folder}/${hash}.webp`;
    if (!(await convert(file, url))) continue;
    // The longest code wins, so "A-10" is not taken for "A-1".
    const name = normalize(basename(file, extname(file)));
    const kit = catalog.kits
      .filter((k) => (k.model ?? k.category) === owner.folder && name.includes(normalize(k.designCode)))
      .sort((a, b) => b.designCode.length - a.designCode.length)[0];
    const list = (catalog.installed[owner.folder] ??= []);
    const photo = { src: url, ...(kit ? { designCode: kit.designCode } : {}) };
    const index = list.findIndex((p) => p.src === url);
    if (index < 0) list.push(photo);
    else list[index] = photo;
    photos.push(url);
  }

  if (write && (added.length || updated.length || photos.length)) {
    await mkdir(dirname(catalogPath), { recursive: true });
    await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
  }
  return { added, updated, photos, unmatched };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const unknown = process.argv.slice(2).filter((arg) => arg !== "--write");
  if (unknown.length) {
    console.error(`Unknown option: ${unknown.join(" ")}. The only option is --write.`);
    process.exit(1);
  }
  const write = process.argv.includes("--write");
  const { added, updated, photos, unmatched } = await importKits({ write });
  console.log(write ? "Import written." : "Dry run: nothing was changed. Add --write to apply.");
  console.log(`New kits: ${added.length}${added.length ? ` (${added.join(", ")})` : ""}`);
  console.log(`Updated kits: ${updated.length}`);
  console.log(`Installed photos: ${photos.length}`);
  console.log(`Did not match: ${unmatched.length}`);
  for (const { file, reason } of unmatched) console.log(`  ${file}: ${reason}`);
}
