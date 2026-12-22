import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { importKits } from "./import-kits.mjs";

let dir: string;
const source = () => join(dir, "media-source");
const catalogPath = () => join(dir, "data", "imported-kits.json");

async function add(path: string, content?: Buffer) {
  const file = join(source(), path);
  await mkdir(dirname(file), { recursive: true });
  const picture = sharp({ create: { width: 3000, height: 1000, channels: 3, background: "red" } });
  // A camera photo with a location in it.
  await writeFile(file, content ?? (await picture.jpeg().withExif({ IFD3: { GPSLatitudeRef: "N" } }).toBuffer()));
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "import-kits-"));
  await add("kits/yfz-450r/אדום/YFZ450R-14-16300.jpg");
  await add("kits/no-such-model/red/X-1.jpg");
  await add("kits/yfz-450r/red/notes.txt", Buffer.from("x"));
  await add("installed/yfz-450r/IMG_1.jpg");
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("import-kits", () => {
  it("changes nothing on a dry run", async () => {
    const result = await importKits({ source: source(), target: dir });
    expect(result.added).toEqual(["YFZ450R-14-16300"]);
    expect(result.unmatched.map((u) => u.file).sort()).toEqual(["kits/no-such-model/red/X-1.jpg", "kits/yfz-450r/red/notes.txt"]);
    expect(existsSync(catalogPath())).toBe(false);
    expect(existsSync(join(dir, "public"))).toBe(false);
  });

  it("writes resized WebP files without metadata, and can run twice", async () => {
    await importKits({ source: source(), target: dir, write: true });
    const second = await importKits({ source: source(), target: dir, write: true });
    expect(second.updated).toEqual(["YFZ450R-14-16300"]);

    const catalog = JSON.parse(await readFile(catalogPath(), "utf8"));
    expect(catalog.kits).toHaveLength(1);
    expect(catalog.kits[0]).toMatchObject({ model: "yfz-450r", colorGroup: "red", style: "regular" });
    expect(catalog.installed["yfz-450r"]).toHaveLength(1);

    for (const url of [catalog.kits[0].flatImage, catalog.installed["yfz-450r"][0].src]) {
      const meta = await sharp(await readFile(join(dir, "public", url))).metadata();
      expect(meta).toMatchObject({ format: "webp", width: 2000 });
      expect(meta.exif).toBeUndefined();
    }
  });
});
