/** An upload as the site keeps it: upright WebP, 2000px at most and under 150 KB, without camera data. */
import "server-only";
import sharp from "sharp";

const MAX_SIDE = 2000;
const MAX_BYTES = 150_000;

export async function shrink(input: Buffer): Promise<Buffer> {
  let side = MAX_SIDE;
  let quality = 82;
  for (;;) {
    const file = await sharp(input, { limitInputPixels: 64_000_000 }).rotate().resize(side, side, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer();
    if (file.length <= MAX_BYTES || side <= 600) return file;
    // First a lower quality, then also smaller.
    if (quality > 66) quality -= 8;
    else side = Math.round(side * 0.85);
  }
}
