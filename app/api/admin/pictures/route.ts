/** One picture or short video per request, from an admin on this site. */
import { viewer } from "@/lib/admin/session";
import { shrink } from "@/lib/admin/picture";
import { saveMedia } from "@/lib/media-store";

// Netlify refuses more than about 4.4MB of file; the browser sends 4MB at most (components/panel/upload.ts).
const MAX_UPLOAD = 4_500_000;
const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || new URL(origin).host !== host || (await viewer())?.role !== "admin") return reply(403, { error: "אין הרשאה. היכנסו שוב." });
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || !file.size) return reply(400, { error: "לא נבחרה תמונה." });
  if (file.size > MAX_UPLOAD) return reply(413, { error: "התמונה גדולה מדי. נסו תמונה אחרת." });
  if (file.type.startsWith("video/")) {
    const video = Buffer.from(await file.arrayBuffer());
    // By its first bytes, not by the name it came with.
    const kind = video.subarray(4, 8).toString() === "ftyp" ? "mp4" : video.readUInt32BE(0) === 0x1a45dfa3 ? "webm" : undefined;
    if (!kind) return reply(400, { error: "אפשר להעלות רק סרטון MP4 או WebM." });
    return reply(200, { src: await saveMedia(video, kind) });
  }
  let small: Buffer;
  try {
    small = await shrink(Buffer.from(await file.arrayBuffer()));
  } catch {
    return reply(400, { error: "הקובץ הזה אינו תמונה שאפשר לקרוא. נסו קובץ JPG או PNG." });
  }
  return reply(200, { src: await saveMedia(small) });
}
