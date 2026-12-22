/** What the site shows from data/site-media.ts, following the live flag. */
import { heroVideo, installVideos, realInstalls, social } from "@/data/site-media";
import { getCategory } from "./catalog";
import { toEmbed, type Embed } from "./embed";
import { getDictionary, tr } from "./i18n";
import { siteLive } from "./seo";
import type { Lang } from "./types";

/** An empty `thumbnail` renders a plain brand card. */
export type VideoCard = { title: string; label?: string; thumbnail: string; embed?: Embed };
export type SocialId = keyof typeof social;
export type SocialItem = { id: SocialId; name: string; href?: string };

const names: Record<SocialId, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", whatsapp: "WhatsApp" };
const socialUrl = (id: SocialId) => (social[id].startsWith("https://") ? social[id] : undefined);

export const socialItems = (): SocialItem[] =>
  (Object.keys(names) as SocialId[])
    .map((id) => ({ id, name: names[id], href: socialUrl(id) }))
    .filter((item) => item.href || !siteLive);

export const sameAs = () => (Object.keys(names) as SocialId[]).map(socialUrl).filter((url) => url !== undefined);

export function getHeroVideo() {
  const { mp4, webm, poster } = heroVideo;
  return mp4 || webm ? { mp4, webm, poster } : undefined;
}

/** Cards without an `embed` are placeholders. An empty list hides the section. */
export async function getInstallCards(lang: Lang): Promise<VideoCard[]> {
  const cards: VideoCard[] = [];
  for (const video of installVideos) {
    const embed = toEmbed(video.url);
    if (!embed) continue;
    const category = await getCategory(video.category);
    cards.push({ title: tr(video.title, lang), label: category && tr(category.name, lang), thumbnail: video.thumbnail || "/images/guide.jpg", embed });
  }
  if (cards.length || siteLive) return cards;
  const t = getDictionary(lang);
  return t.guides.items.map((title) => ({ title, label: t.media.placeholder, thumbnail: "/images/guide.jpg" }));
}

export function getRealInstallCards(lang: Lang): VideoCard[] {
  const cards = realInstalls.flatMap((video) => {
    const embed = toEmbed(video.url);
    return embed ? [{ title: tr(video.title, lang), label: video.handle, thumbnail: video.thumbnail, embed }] : [];
  });
  if (cards.length || siteLive) return cards;
  const { placeholder } = getDictionary(lang).media;
  return Array.from({ length: 6 }, (_, i) => ({ title: `${placeholder} ${i + 1}`, thumbnail: "/images/vehicle.jpg" }));
}
