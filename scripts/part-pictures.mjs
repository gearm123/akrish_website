/**
 * The pictures of the parts in data/part-picks.json: close crops of the licensed photos in
 * media-source/, written to public/images/parts and data/part-photos.json with their credit.
 * A crop is keyed "<category or model>/<part>"; `at` is [left, top, width] in thousandths of the
 * photo's width, always 4:3. `like` reuses another crop.
 *
 *   npm run part-pictures
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const output = new URL("public/images/parts/", root);
mkdirSync(output, { recursive: true });

const demo = json("data/demo-sources.json");

function source(from) {
  const [folder, name] = from.split("/");
  if (folder === "demo") return { file: `media-source/demo/${name}`, credit: demo[name] };
  const { title, author, licence, licenceUrl, link } = json(`media-source/vehicles/${name}.json`);
  return { file: `media-source/vehicles/${name}.img`, credit: { title, author, licence, licenceUrl, link } };
}

const { crops } = json("data/part-picks.json");
const photos = {};
for (const [key, crop] of Object.entries(crops)) {
  if (crop.like) continue;
  const { file, credit } = source(crop.from);
  const upright = await sharp(readFileSync(new URL(file, root))).rotate().toBuffer({ resolveWithObject: true });
  const [left, top, wide] = crop.at.map((n) => Math.round((n / 1000) * upright.info.width));
  const area = { left, top, width: wide, height: Math.round(wide * 0.75) };
  let picture;
  for (const quality of [80, 70, 60, 48]) {
    picture = await sharp(upright.data).extract(area).resize({ width: 1200, withoutEnlargement: true }).webp({ quality }).toBuffer();
    if (picture.length < 150_000) break;
  }
  if (picture.length >= 150_000) throw new Error(`${key}: still ${picture.length} bytes`);
  const name = `${key.replace("/", "-")}.webp`;
  writeFileSync(new URL(name, output), picture);
  photos[key] = { src: `/images/parts/${name}`, ...credit };
}
for (const [key, crop] of Object.entries(crops)) if (crop.like) photos[key] = photos[crop.like];
writeFileSync(new URL("data/part-photos.json", root), JSON.stringify(photos, null, 1) + "\n");
console.log(`${Object.keys(photos).length} part pictures`);
