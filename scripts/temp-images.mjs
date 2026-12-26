// Temporary photos for the home page until the business's own replace them.
//   npm run temp-images -- search   candidates from Pexels, with a contact sheet per query
//   npm run temp-images -- save     writes the photos chosen in data/temp-picks.json (no key needed)
// A pick is { "id": <Pexels id> } or { "screen": "<file in media-source/screens>",
// "box": [left, top, width, height] }, either with an optional "position" for the crop.
// "zoom" (above 1) moves in on a small vehicle, around "focus": [x, y] as fractions.
// The key is read from PEXELS_API_KEY (.env.local) and is used only by search.
// "shows" names the vehicle model in the photo; its kit card may then keep the model's name.
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("..", import.meta.url));
const cache = join(root, "media-source", "pexels");
const out = join(root, "public", "images", "temp");
const json = async (file, empty) => (existsSync(file) ? JSON.parse(await readFile(file, "utf8")) : empty);

/** Slot → [queries, width, height]. Width over height is also the crop. */
const slots = {};
const add = (slot, width, height, ...queries) => (slots[slot] = [queries, width, height]);
add("category-off-road", 900, 1200, "can-am maverick", "polaris rzr");
add("category-atv", 900, 1200, "atv quad");
add("category-jet-skis", 900, 1200, "jet ski");
add("category-motorcycles", 900, 1200, "motocross", "sport motorcycle");
add("custom", 1440, 1200, "vinyl wrap car");
const work = ["polaris rzr", "can-am maverick", "jet ski", "motocross", "atv quad", "polaris rzr", "sport motorcycle", "sport motorcycle"];
work.forEach((query, i) => add(`work-${i + 1}`, 900, 675, query));
const kits = {
  "off-road": ["can-am maverick", "polaris rzr"],
  atv: ["atv quad"],
  motorcycles: ["sport motorcycle", "motocross"],
  scooters: ["scooter"],
  "e-scooters": ["electric scooter"],
  "jet-skis": ["jet ski"],
  kids: ["kids ride on atv", "kids dirt bike"],
  "vehicle-branding": ["white delivery van"],
  "boat-mats": ["teak boat deck"],
  accessories: ["heat gun car wrapping tools"],
};
// One slot per sample kit of the type, in design code order.
const kitCount = { "off-road": 7, atv: 5, "vehicle-branding": 2, "boat-mats": 2, accessories: 2 };
for (const [type, queries] of Object.entries(kits)) for (let n = 1; n <= (kitCount[type] ?? 4); n++) add(`kit-${type}-${n}`, 800, 600, ...queries);
add("kit-electric-atvs-1", 800, 600, "atv quad");
// A model's own picture, for its tile and page head.
add("model-maverick-r", 1600, 1200, "can-am maverick");
// Page banners of the category pages.
for (const [type, queries] of Object.entries(kits)) add(`banner-${type}`, 1920, 640, ...queries);
// Brand tiles of the category pages, also the banners of brand and model pages.
const brands = {
  "off-road": ["can-am", "polaris", "arctic-cat", "cfmoto", "yamaha", "kawasaki"],
  atv: ["yamaha", "polaris", "suzuki"],
  "electric-atvs": ["tom-ride"],
  motorcycles: ["kawasaki", "yamaha", "ktm", "suzuki", "husqvarna", "gasgas", "surron", "talaria"],
  scooters: ["yamaha", "honda", "vespa"],
  "jet-skis": ["sea-doo", "yamaha", "kawasaki"],
};
for (const [type, list] of Object.entries(brands)) for (const brand of list) add(`brand-${type}-${brand}`, 1600, 1200, `${brand.replace("-", " ")} ${type}`);
// The sixth is the cover of the general video, the first card.
for (let n = 1; n <= 6; n++) add(`guide-${n}`, 960, 540, "car wrapping vinyl");
// In the order of realInstalls in data/site-media.ts.
["jet ski", "jet ski", "atv quad", "atv quad", "jet ski", "motocross", "can-am maverick", "jet ski"].forEach((query, i) =>
  add(`install-${i + 1}`, 540, 960, query),
);

/** Slots that already have the business's own photo. */
async function own() {
  const media = await json(join(root, "data", "home-media.json"), { categories: {}, work: {} });
  return new Set([
    ...Object.keys(media.categories).map((slug) => `category-${slug}`),
    ...Object.keys(media.work).map((n) => `work-${n}`),
    ...(media.custom ? ["custom"] : []),
  ]);
}

async function get(url, headers) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`);
  return response;
}

async function search() {
  const key = process.env.PEXELS_API_KEY;
  if (!key) throw new Error("PEXELS_API_KEY is not set. Add it to .env.local.");
  await mkdir(cache, { recursive: true });
  const index = await json(join(cache, "index.json"), {});
  for (const query of new Set(Object.values(slots).flatMap(([queries]) => queries))) {
    const url = `https://api.pexels.com/v1/search?per_page=40&query=${encodeURIComponent(query)}`;
    const { photos } = await (await get(url, { Authorization: key })).json();
    const cells = [];
    for (const [i, photo] of photos.entries()) {
      index[photo.id] = { url: photo.url, photographer: photo.photographer, file: photo.src.original };
      const thumb = Buffer.from(await (await get(photo.src.medium)).arrayBuffer());
      const label = `<svg width="300" height="24"><rect width="300" height="24" fill="#000"/><text x="6" y="17" font-size="15" fill="#fff">${photo.id}</text></svg>`;
      const input = await sharp(thumb)
        .resize(300, 300, { fit: "contain", background: "#888" })
        .composite([{ input: Buffer.from(label), gravity: "south" }])
        .toBuffer();
      cells.push({ input, left: (i % 5) * 304, top: Math.floor(i / 5) * 304 });
    }
    if (!cells.length) continue;
    const sheet = join(cache, `${query.replaceAll(" ", "-")}.jpg`);
    await sharp({ create: { width: 1516, height: Math.ceil(cells.length / 5) * 304, channels: 3, background: "#fff" } })
      .composite(cells)
      .jpeg({ quality: 85 })
      .toFile(sheet);
    console.log(`${sheet}: ${photos.length} photos`);
  }
  await writeFile(join(cache, "index.json"), JSON.stringify(index));
}

async function save() {
  const picks = await json(join(root, "data", "temp-picks.json"), {});
  const index = await json(join(cache, "index.json"), {});
  const skip = await own();
  const images = {};
  const used = new Map();
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const [slot, pick] of Object.entries(picks)) {
    if (!slots[slot]) throw new Error(`Unknown slot ${slot}`);
    if (skip.has(slot)) continue;
    // A closer crop of a photo used elsewhere counts as another picture.
    const from = pick.id ? `${pick.id} ${pick.zoom ?? 1}` : `${pick.screen} ${pick.box}`;
    if (used.has(from)) throw new Error(`${slot} repeats the photo of ${used.get(from)}`);
    used.set(from, slot);
    // A photo of a named model also heads that model's page, so it is kept larger.
    const [, width, height] = pick.shows ? [null, 1600, 1200] : slots[slot];
    let input, source, photographer, licence;
    if (pick.screen) {
      const [left, top, w, h] = pick.box;
      input = await sharp(join(root, "media-source", "screens", pick.screen)).extract({ left, top, width: w, height: h }).toBuffer();
      [source, photographer, licence] = [`screenshot ${pick.screen}`, "the business", "own"];
    } else {
      // A photo picked by hand is fetched by its id; only search results know the photographer.
      const photo = index[pick.id] ?? {
        url: `https://www.pexels.com/photo/${pick.id}/`,
        file: `https://images.pexels.com/photos/${pick.id}/pexels-photo-${pick.id}.jpeg`,
      };
      input = Buffer.from(await (await get(`${photo.file}?auto=compress&cs=tinysrgb&w=2000`)).arrayBuffer());
      [source, photographer, licence] = [photo.url, photo.photographer, "Pexels License (https://www.pexels.com/license/)"];
    }
    if (pick.zoom) {
      const full = await sharp(input).metadata();
      const [x, y] = pick.focus ?? [0.5, 0.5];
      const w = Math.floor(full.width / pick.zoom);
      const h = Math.floor(full.height / pick.zoom);
      const inside = (value, max) => Math.max(0, Math.min(max, Math.round(value)));
      input = await sharp(input)
        .extract({ left: inside(x * full.width - w / 2, full.width - w), top: inside(y * full.height - h / 2, full.height - h), width: w, height: h })
        .toBuffer();
    }
    // Crop to the slot's shape at the size the photo allows: never enlarged.
    const meta = await sharp(input).metadata();
    const scale = Math.min(1, meta.width / width, meta.height / height);
    await sharp(input)
      .resize(Math.floor(width * scale), Math.floor(height * scale), { fit: "cover", position: pick.position ?? "centre" })
      .webp({ quality: 80 })
      .toFile(join(out, `${slot}.webp`));
    images[slot] = { src: `/images/temp/${slot}.webp`, source, licence, ...(photographer ? { photographer } : {}), ...(pick.shows ? { shows: pick.shows } : {}) };
  }
  await writeFile(join(root, "data", "temp-images.json"), `${JSON.stringify(images, null, 2)}\n`);
  const rows = Object.entries(images).map(([slot, i]) => `| ${slot} | ${i.source} | ${i.licence} |`);
  // The demo kit renders are made by another script; their entry is kept.
  const log = join(root, "TEMP_IMAGES.md");
  const demo = existsSync(log) ? ((await readFile(log, "utf8")).match(/\r?\n## Demo kit renders[\s\S]*$/)?.[0] ?? "") : "";
  await writeFile(
    log,
    `# Temporary images\n\nTo be replaced by the business's own photos. The live build fails while any is in use.\n\n| Slot | Source | Licence |\n| --- | --- | --- |\n${rows.join("\n")}\n${demo}`,
  );
  const empty = Object.keys(slots).filter((slot) => !images[slot] && !skip.has(slot));
  console.log(`Saved ${rows.length}.${empty.length ? ` Without a photo: ${empty.join(", ")}` : ""}`);
}

const command = { search, save }[process.argv[2]];
if (!command) throw new Error("Use: search or save");
await command();
