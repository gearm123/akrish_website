import { readMedia } from "@/lib/media-store";

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const file = await readMedia((await params).name);
  if (!file) return new Response(null, { status: 404 });
  const forever = "public, max-age=31536000, immutable";
  return new Response(file as BodyInit, { headers: { "Content-Type": "image/webp", "Cache-Control": forever, "Netlify-CDN-Cache-Control": forever } });
}
