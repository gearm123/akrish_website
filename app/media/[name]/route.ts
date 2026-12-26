import { mediaTypes, readMedia, type MediaKind } from "@/lib/media-store";

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const file = await readMedia(name);
  if (!file) return new Response(null, { status: 404 });
  const forever = "public, max-age=31536000, immutable";
  const headers: Record<string, string> = { "Content-Type": mediaTypes[name.split(".")[1] as MediaKind], "Cache-Control": forever, "Netlify-CDN-Cache-Control": forever, "Accept-Ranges": "bytes" };
  // Safari plays a video only from a server that gives it in parts.
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range || (!range[1] && !range[2])) return new Response(file as BodyInit, { headers });
  const start = range[1] ? Number(range[1]) : Math.max(0, file.length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), file.length - 1) : file.length - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.length}` } });
  // Never cached as the whole file.
  delete headers["Netlify-CDN-Cache-Control"];
  return new Response(file.slice(start, end + 1) as BodyInit, { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${file.length}` } });
}
