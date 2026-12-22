// Turns media-source/home/ into the home page's files. Run it again after adding files:
//   logo.(svg|png)            header and footer logo
//   category-<slug>.jpg       vehicle type tiles, e.g. category-atv.jpg
//   work-1.jpg ... work-8.jpg "Recent work" (work-7 also illustrates hologram)
//   custom.jpg, 3d.jpg        "Custom design" and "Design in 3D" tiles
//   hero-1.* ... hero-4.*     hero slides, photo or video (video needs ffmpeg):
//                             one vehicle, large and close, filling the frame
// Photos become WebP and videos lose their metadata, so no location data is published.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { categories } from "../data/categories.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, "media-source", "home");
const out = join(root, "public", "images", "home");
const videos = join(root, "public", "videos");
const names = existsSync(source) ? await readdir(source) : [];
const IMAGE = /\.(svg|png|jpe?g|webp|tiff?|avif)$/i;
const VIDEO = /\.(mp4|mov|m4v|webm)$/i;
const find = (name, type = IMAGE) => names.find((f) => f.slice(0, -extname(f).length).toLowerCase() === name && type.test(f));
const missing = [];

await mkdir(out, { recursive: true });

async function photo(name, size = 2000) {
  const file = find(name);
  if (!file) return void missing.push(name);
  const info = await sharp(join(source, file))
    .rotate()
    .resize(size, size, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(join(out, `${name}.webp`));
  return { src: `/images/home/${name}.webp`, width: info.width, height: info.height };
}

const media = { logo: (await photo("logo", 800)) ?? null, categories: {}, work: {}, custom: null, threeD: null, hero: [] };
for (const { slug } of categories) {
  const image = await photo(`category-${slug}`, 1200);
  if (image) media.categories[slug] = image.src;
}
for (let n = 1; n <= 8; n++) {
  const image = await photo(`work-${n}`);
  if (image) media.work[n] = image.src;
}
media.custom = (await photo("custom"))?.src ?? null;
media.threeD = (await photo("3d"))?.src ?? null;

// Hero slides, in number order. A video keeps its first 8 seconds, without sound.
for (let n = 1; n <= 4; n++) {
  const name = `hero-${n}`;
  const clip = find(name, VIDEO);
  if (!clip) {
    if (!find(name)) continue;
    const image = await photo(name, 2400);
    media.hero.push({ type: "photo", src: image.src });
    continue;
  }
  await mkdir(videos, { recursive: true });
  const ffmpeg = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
  const file = join(videos, `${name}.mp4`);
  ffmpeg([
    "-i", join(source, clip), "-t", "8", "-an", "-map_metadata", "-1",
    "-vf", "scale='min(1920,iw)':-2", "-c:v", "libx264", "-preset", "slow", "-crf", "26",
    "-maxrate", "3M", "-bufsize", "6M", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file,
  ]);
  const frame = join(tmpdir(), `${name}.png`);
  ffmpeg(["-i", file, "-frames:v", "1", frame]);
  await sharp(frame).webp({ quality: 80 }).toFile(join(out, `${name}.webp`));
  console.log(`videos/${name}.mp4: ${((await stat(file)).size / 1e6).toFixed(2)} MB`);
  media.hero.push({ type: "video", src: `/videos/${name}.mp4`, poster: `/images/home/${name}.webp` });
}
if (!media.hero.length) missing.push("hero-1");

await writeFile(join(root, "data", "home-media.json"), `${JSON.stringify(media, null, 2)}\n`);
console.log(missing.length ? `Missing in media-source/home: ${missing.join(", ")}` : "All home media found.");
