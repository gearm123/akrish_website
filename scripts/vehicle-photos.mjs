/**
 * The vehicle photos of data/vehicle-picks.json: downloads what media-source/vehicles lacks
 * (originals never go to public/ or git), crops, and writes public/images/vehicles, data/vehicle-photos.json and their table in
 * TEMP_IMAGES.md. A pick names a Wikimedia Commons `file` or a `flickr` photo id, or is
 * `demo` photo of media-source/demo (the one a design is drawn on, shown here without it), or is
 * `like` another pick whose photo stands in for a similar model (`similar` marks a file of its own). `vehicle` is where the vehicle is, [left, top, right, bottom]
 * as fractions of the photo. `width` narrows a photo so detailed that it would be served too heavy.
 *
 *   npm run vehicle-photos
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const originals = new URL("media-source/vehicles/", root);
const output = new URL("public/images/vehicles/", root);
mkdirSync(originals, { recursive: true });
mkdirSync(output, { recursive: true });

const agent = "AkrishVehiclePhotos/1.0 (one-off download of openly licensed vehicle photos; Node fetch)";
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
let refused = 0;

/** One request at a time, 3 seconds apart. Stops after 5 refusals in a row. */
async function get(url) {
  for (;;) {
    await wait(3);
    const response = await fetch(url, { headers: { "User-Agent": agent } });
    if (response.status === 429) {
      if (++refused >= 5) throw new Error("Stopped: 5 answers of 429 in a row");
      const pause = Number(response.headers.get("retry-after")) || 60;
      console.log(`429, waiting ${pause}s`);
      await wait(pause);
      continue;
    }
    refused = 0;
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return response;
  }
}

const plain = (html = "") => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

const free = /creativecommons\.org\/(licenses\/(by|by-sa)\/|publicdomain\/)/;

/** Title, author, licence and picture as the photo's own Flickr page states them. */
async function flickr(id) {
  // The first answer only sets a cookie and sends the same address back.
  let cookie = "";
  let url = `https://www.flickr.com/photo.gne?id=${id}`;
  let response;
  for (let hop = 0; hop < 6; hop++) {
    await wait(3);
    response = await fetch(url, { redirect: "manual", headers: { "User-Agent": agent, ...(cookie && { Cookie: cookie }) } });
    cookie = [cookie, ...response.headers.getSetCookie().map((c) => c.split(";")[0])].filter(Boolean).join("; ");
    if (response.status < 300 || response.status > 399) break;
    url = new URL(response.headers.get("location"), url).href;
  }
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const html = await response.text();
  const rel = /<a href="([^"]*creativecommons[^"]*)"[^>]*rel="license[^"]*"[^>]*title="([^"]+)"/.exec(html);
  if (!rel || !free.test(rel[1])) throw new Error(`licence not accepted: ${rel?.[2] ?? "all rights reserved"}`);
  const [title, user] = plain(/<title>([^<]*)<\/title>/.exec(html)?.[1]).split(" | ");
  const name = /"realname":"([^"]*)"/.exec(html)?.[1] || /"username":"([^"]*)"/.exec(html)?.[1] || user;
  const files = new Set([...html.replaceAll("\\/", "/").matchAll(new RegExp(`live\\.staticflickr\\.com/\\d+/${id}_[0-9a-f]+(?:_[a-z0-9]+)?\\.jpg`, "g"))].map((m) => m[0]));
  const picture = ["_k", "_h", "_b", "_c", ""].map((size) => [...files].find((file) => (size ? file.endsWith(`${size}.jpg`) : true))).find(Boolean);
  if (!picture) throw new Error("no picture on the page");
  return { url: `https://${picture}`, title, author: name, licence: rel[2], licenceUrl: rel[1], link: url.split("?")[0] };
}

const demoCredits = JSON.parse(readFileSync(new URL("data/demo-sources.json", root), "utf8"));

async function download(key, pick) {
  if (pick.demo) return demoCredits[pick.demo];
  const meta = new URL(`${key}.json`, originals);
  if (existsSync(meta)) {
    const saved = JSON.parse(readFileSync(meta, "utf8"));
    if (saved.of === (pick.file ?? pick.flickr)) return saved;
  }
  let info;
  if (pick.flickr) info = await flickr(pick.flickr);
  else {
    const api = new URL("https://commons.wikimedia.org/w/api.php");
    api.search = new URLSearchParams({ action: "query", format: "json", titles: `File:${pick.file}`, prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1280" });
    const page = Object.values((await (await get(api)).json()).query.pages)[0];
    const image = page.imageinfo?.[0];
    if (!image) throw new Error("not on Commons");
    const data = image.extmetadata;
    info = {
      url: image.thumburl || image.url,
      title: pick.file.replace(/\.\w+$/, ""),
      author: plain(data.Artist?.value) || plain(data.Credit?.value),
      licence: plain(data.LicenseShortName?.value),
      licenceUrl: data.LicenseUrl?.value ?? "",
      link: image.descriptionurl,
    };
  }
  writeFileSync(new URL(`${key}.img`, originals), Buffer.from(await (await get(info.url)).arrayBuffer()));
  const saved = { of: pick.file ?? pick.flickr, title: info.title, author: info.author, licence: info.licence, licenceUrl: info.licenceUrl, link: info.link };
  writeFileSync(meta, JSON.stringify(saved, null, 1));
  console.log(`${key}: ${saved.licence} | ${saved.author}`);
  return saved;
}

/** The smallest 4:3 frame holding the vehicle with a little around it, as far as the photo allows. */
function frame([x0, y0, x1, y1], width, height) {
  const margin = 0.03;
  const w = Math.min(width, height * (4 / 3), Math.max((x1 - x0) * width, (y1 - y0) * height * (4 / 3)) * (1 + 2 * margin));
  const h = w * 0.75;
  const inside = (start, size, limit) => Math.round(Math.min(Math.max(0, start), limit - size));
  const size = { width: Math.floor(w), height: Math.floor(h) };
  return { left: inside(((x0 + x1) / 2) * width - w / 2, size.width, width), top: inside(((y0 + y1) / 2) * height - h / 2, size.height, height), ...size };
}

const picks = JSON.parse(readFileSync(new URL("data/vehicle-picks.json", root), "utf8"));
const photos = {};
const failed = [];
for (const [key, pick] of Object.entries(picks)) {
  if (pick.like) continue;
  try {
    const { of, ...credit } = await download(key, pick);
    void of;
    // Turned upright first, so the crop is of the picture as seen.
    const original = pick.demo ? new URL(`media-source/demo/${pick.demo}`, root) : new URL(`${key}.img`, originals);
    const upright = await sharp(readFileSync(original)).rotate().toBuffer({ resolveWithObject: true });
    const { width, height } = upright.info;
    const area = frame(pick.vehicle ?? [0, 0, 1, 1], width, height);
    // Under 150 KB: first at a lower quality, and a very detailed photo also narrower.
    let file;
    for (const [wide, quality] of [[1280, 78], [1280, 68], [1280, 58], [1100, 58], [960, 56], [960, 44], [800, 44], [800, 32]]) {
      file = await sharp(upright.data).extract(area).resize({ width: Math.min(wide, pick.width ?? wide), withoutEnlargement: true }).flatten({ background: "#fff" }).webp({ quality }).toBuffer();
      if (file.length < 150_000) break;
    }
    if (file.length >= 150_000) throw new Error(`still ${file.length} bytes`);
    writeFileSync(new URL(`${key}.webp`, output), file);
    photos[key] = { src: `/images/vehicles/${key}.webp`, ...credit, cropped: area.width < width || area.height < height, ...(pick.similar && { similar: true }) };
  } catch (error) {
    failed.push(`${key}: ${error.message}`);
    if (error.message.startsWith("Stopped")) break;
  }
}
// A similar model is shown with another's photo, and says so.
for (const [key, pick] of Object.entries(picks)) {
  if (!pick.like) continue;
  if (photos[pick.like]) photos[key] = { ...photos[pick.like], similar: true };
  else failed.push(`${key}: no photo of ${pick.like}`);
}
writeFileSync(new URL("data/vehicle-photos.json", root), JSON.stringify(photos, null, 1) + "\n");

const cell = (text) => text.replaceAll("|", "/");
const heading = "## Vehicle photos";
const file = new URL("TEMP_IMAGES.md", root);
const above = readFileSync(file, "utf8").split(heading)[0].trimEnd();
const rows = Object.entries(photos).map(([key, p]) => `| ${key} | ${p.link} | ${cell(p.author)} | ${p.licence}${p.cropped ? ", cropped" : ""} |`);
writeFileSync(file, `${above}\n\n${heading}\n\nOpenly licensed photos of the vehicle models, written by scripts/vehicle-photos.mjs and credited on /photo-credits.\nUnlike the temporary images above they may stay on the live site.\n\n| Key | Source | Author | Licence |\n| --- | --- | --- | --- |\n${rows.join("\n")}\n`);
console.log(`${Object.keys(photos).length} photos, ${failed.length} failed`);
for (const line of failed) console.log(line);
