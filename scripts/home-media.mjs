// Turns media-source/home/ into the home page's files. Run it again after adding files:
//   logo.(svg|png)            header and footer logo
//   category-<slug>.jpg       vehicle type tiles, e.g. category-atv.jpg
//   work-1.jpg ... work-8.jpg "Recent work" (work-7 also illustrates hologram)
//   tiktok.jpg                photo of the TikTok band
//   hero.mp4                  hero video, needs ffmpeg
// Photos become WebP without any metadata, so no location data is published.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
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
const find = (name) => names.find((f) => f.slice(0, -extname(f).length).toLowerCase() === name && /\.(svg|png|jpe?g|webp|tiff?|avif)$/i.test(f));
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

const media = { logo: (await photo("logo", 800)) ?? null, categories: {}, work: {}, tiktok: null };
for (const { slug } of categories) {
  const image = await photo(`category-${slug}`, 1200);
  if (image) media.categories[slug] = image.src;
}
for (let n = 1; n <= 8; n++) {
  const image = await photo(`work-${n}`);
  if (image) media.work[n] = image.src;
}
media.tiktok = (await photo("tiktok"))?.src ?? null;

// Hero: half speed, last second crossfaded into the first, no audio.
const hero = join(source, "hero.mp4");
if (existsSync(hero)) {
  await mkdir(videos, { recursive: true });
  const ffmpeg = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
  // The buggy drives out of the picture after this many seconds of the current clip.
  const usable = 3.43;
  const duration = Math.min(usable, Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", hero])));
  const fade = 1;
  // The clip is 60 frames a second, so at half speed every output frame is a real one.
  // minterpolate only fills in if a clip with a lower frame rate replaces it.
  const rate = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", hero])
    .toString().trim().split("/").map(Number);
  const smooth = rate[0] / (rate[1] || 1) >= 59 ? "fps=30" : "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1";
  const length = duration * 2;
  // Source pixels of the 2704x2028 clip: little sky, the whole buggy and its flags.
  const cuts = [
    { name: "desktop", crop: "2400:1350:0:300", size: "1600:900", bitrate: 3000, limit: 3 },
    { name: "mobile", crop: "1320:1650:1100:240", size: "720:900", bitrate: 1450, limit: 1.5 },
  ];
  for (const { name, crop, size, bitrate, limit } of cuts) {
    const master = join(tmpdir(), `hero-${name}.mkv`);
    ffmpeg([
      "-i", hero, "-an", "-filter_complex",
      `[0:v]trim=end=${duration},crop=${crop},scale=${size}:flags=lanczos,setpts=2*PTS,${smooth},format=yuv420p,split[a][b];` +
        `[a]trim=start=${fade},setpts=PTS-STARTPTS[main];[b]trim=end=${fade},setpts=PTS-STARTPTS[head];` +
        // The frame count of the slowed clip is rounded down slightly, so fade a little early.
        `[main][head]xfade=transition=fade:duration=${fade}:offset=${(length - 2 * fade - 0.15).toFixed(3)}[v]`,
      "-map", "[v]", "-c:v", "ffv1", master,
    ]);
    for (const [ext, codec] of [["mp4", ["-c:v", "libx264", "-preset", "slow", "-movflags", "+faststart"]], ["webm", ["-c:v", "libvpx-vp9", "-row-mt", "1"]]]) {
      const log = join(tmpdir(), `hero-${name}-${ext}`);
      const common = ["-i", master, "-an", "-map_metadata", "-1", ...codec, "-pix_fmt", "yuv420p", "-b:v", `${bitrate}k`, "-passlogfile", log];
      const file = join(videos, `hero-${name}.${ext}`);
      ffmpeg([...common, "-pass", "1", "-f", "null", "-"]);
      ffmpeg([...common, "-pass", "2", file]);
      const { size: bytes } = await stat(file);
      if (bytes > limit * 1e6) throw new Error(`${file} is over ${limit} MB; lower its bitrate`);
      console.log(`videos/hero-${name}.${ext}: ${(bytes / 1e6).toFixed(2)} MB`);
    }
    const frame = join(tmpdir(), `hero-${name}.png`);
    ffmpeg(["-i", join(videos, `hero-${name}.mp4`), "-frames:v", "1", frame]);
    await sharp(frame).webp({ quality: 78 }).toFile(join(out, `hero-${name}.webp`));
    // Stands in on the TikTok band until there is a photo for it.
    if (name === "desktop") await copyFile(join(out, `hero-${name}.webp`), join(out, "still.webp"));
    await rm(master);
  }
} else missing.push("hero.mp4");

await writeFile(join(root, "data", "home-media.json"), `${JSON.stringify(media, null, 2)}\n`);
console.log(missing.length ? `Missing in media-source/home: ${missing.join(", ")}` : "All home media found.");
