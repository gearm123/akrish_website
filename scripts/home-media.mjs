// Turns media-source/home/ into the home page's files. Run it again after adding files:
//   logo.(svg|png)            header and footer logo
//   category-<slug>.jpg       vehicle type tiles, e.g. category-atv.jpg
//   work-1.jpg ... work-8.jpg "Recent work" 
//   custom.jpg                "Custom design" tile
//   hero-1.* ... hero-4.*     hero slides, photo or video (video needs ffmpeg):
//                             one vehicle, large and close, filling the frame
//                             A video plays whole, up to 30 s; its phone crop is set in CLIPS below.
// Photos become WebP and videos lose their metadata, so no location data is published.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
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
// Per video: the phone crop as [width, height, x, y] of the source (the middle without one), and
// whether English desktop mirrors the picture. Never mirror a clip with readable text.
// Desktop always gets the whole frame; the page crops it only as far as filling the hero takes.
const CLIPS = {
  "hero-1": { mobile: [1152, 1440, 720, 0] },
};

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

const media = { logo: (await photo("logo", 800)) ?? null, categories: {}, work: {}, custom: null, hero: [] };
for (const { slug } of categories) {
  const image = await photo(`category-${slug}`, 1200);
  if (image) media.categories[slug] = image.src;
}
for (let n = 1; n <= 8; n++) {
  const image = await photo(`work-${n}`);
  if (image) media.work[n] = image.src;
}
media.custom = (await photo("custom"))?.src ?? null;

// Hero slides, in number order. Their old files go first, so none linger.
for (const dir of [out, videos]) {
  for (const file of existsSync(dir) ? await readdir(dir) : []) if (file.startsWith("hero-")) await rm(join(dir, file));
}
for (let n = 1; n <= 4; n++) {
  const name = `hero-${n}`;
  const clip = find(name, VIDEO);
  if (clip) media.hero.push(await video(name, join(source, clip)));
  else if (find(name)) media.hero.push({ type: "photo", src: (await photo(name, 2400)).src });
}

// A looping, silent video for desktop and one cropped for phones, with a poster each.
// The source plays once through at its own speed; only its last half second fades into its first.
async function video(name, input) {
  const probe = (entries) => execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", entries, "-of", "csv=p=0", input]).toString().trim();
  const [width, height] = probe("stream=width,height").split(",").map(Number);
  if (height > width) throw new Error(`${name} is vertical. Decide how to crop it for desktop first.`);
  const ffmpeg = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });

  const settings = CLIPS[name] ?? {};
  const fps = 24;
  const fade = 0.5;
  // In whole frames, so the fade ends exactly where the loop starts again.
  const frames = Math.floor(Math.min(Number(probe("format=duration")), 30 + fade) * fps + 0.01);
  const total = frames / fps - fade;
  const result = { type: "video", mirror: settings.mirror ?? false };

  await mkdir(videos, { recursive: true });
  // The whole frame for desktop, a tall cut for phones. Never wider than the source.
  const phone = Math.min(width, Math.round((height * 4) / 5));
  for (const { device, widest, limit, crop } of [
    { device: "desktop", widest: 1600, limit: 4e6, crop: [width, height, 0, 0] },
    { device: "mobile", widest: 720, limit: 2e6, crop: settings.mobile ?? [phone, height, Math.floor((width - phone) / 2), 0] },
  ]) {
    const even = (value) => Math.floor(value / 2) * 2;
    const size = [even(Math.min(widest, crop[0]))];
    size.push(even((size[0] * crop[1]) / crop[0]));
    const temp = (ext) => join(tmpdir(), `${name}-${device}.${ext}`);
    const filter =
      `[0:v]fps=${fps},trim=end_frame=${frames},crop=${crop.join(":")},scale=${size.join(":")}:flags=lanczos,setsar=1,format=yuv420p,split[a][b];` +
      `[a]trim=start=${fade},setpts=PTS-STARTPTS[main];[b]trim=end=${fade},setpts=PTS-STARTPTS[head];` +
      `[main][head]xfade=transition=fade:duration=${fade}:offset=${(total - fade).toFixed(4)}[v]`;
    ffmpeg([
      "-i", input, "-an", "-filter_complex", filter,
      "-map", "[v]", "-c:v", "ffv1", temp("mkv"),
    ]);
    const bitrate = Math.floor((limit * 8 * 0.92) / total);
    const files = {};
    for (const [ext, codec] of [["mp4", ["-c:v", "libx264", "-preset", "veryslow", "-movflags", "+faststart"]], ["webm", ["-c:v", "libvpx-vp9", "-row-mt", "1"]]]) {
      const common = ["-i", temp("mkv"), "-an", "-map_metadata", "-1", ...codec, "-pix_fmt", "yuv420p", "-b:v", String(bitrate), "-passlogfile", temp(`${ext}-log`)];
      ffmpeg([...common, "-pass", "1", "-f", "null", "-"]);
      ffmpeg([...common, "-pass", "2", temp(ext)]);
      const { size: bytes } = await stat(temp(ext));
      if (bytes > limit) throw new Error(`${temp(ext)} is ${bytes} bytes, over ${limit}`);
      files[ext] = temp(ext);
    }
    ffmpeg(["-i", files.mp4, "-frames:v", "1", temp("png")]);
    await sharp(temp("png")).webp({ quality: 80 }).toFile(temp("webp"));
    files.poster = temp("webp");

    // The content hash in the name lets browsers keep each file for a year.
    result[device] = { width: size[0], height: size[1] };
    for (const [key, file] of Object.entries(files)) {
      const hash = createHash("sha256").update(await readFile(file)).digest("hex").slice(0, 8);
      const published = `${name}-${device}.${hash}${extname(file)}`;
      await writeFile(join(videos, published), await readFile(file));
      result[device][key] = `/videos/${published}`;
      console.log(`videos/${published}: ${((await stat(file)).size / 1e3).toFixed(0)} KB`);
    }
  }
  return result;
}
if (!media.hero.length) missing.push("hero-1");

await writeFile(join(root, "data", "home-media.json"), `${JSON.stringify(media, null, 2)}\n`);
console.log(missing.length ? `Missing in media-source/home: ${missing.join(", ")}` : "All home media found.");
