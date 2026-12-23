/** What the site shows from data/site-media.ts, following the live flag. */
import { installVideos, realInstalls, social } from "@/data/site-media";
import { getCategory } from "./catalog";
import { toEmbed } from "./embed";
import { fill, getDictionary, tr } from "./i18n";
import { tempImage } from "./temp";
import { placeholderFor, siteLive } from "./seo";
import type { Lang } from "./types";

/** An empty `thumbnail` renders a plain brand card. */
/** `isStock` marks a thumbnail that is a temporary photo, not a frame of the video. */
export type VideoCard = { title: string; label?: string; thumbnail: string; link?: { href: string; tiktok: boolean }; steps?: string[]; note?: string; isStock?: boolean };
export type SocialId = keyof typeof social;
export type SocialItem = { id: SocialId; name: string; href?: string };

const names: Record<SocialId, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", whatsapp: "WhatsApp" };
const socialUrl = (id: SocialId) => (social[id].startsWith("https://") ? social[id] : undefined);

export const socialItems = (): SocialItem[] =>
  (Object.keys(names) as SocialId[])
    .map((id) => ({ id, name: names[id], href: socialUrl(id) }))
    .filter((item) => item.href || !siteLive);

export const sameAs = () => (Object.keys(names) as SocialId[]).map(socialUrl).filter((url) => url !== undefined);

/** Until there are videos, placeholder cards stand in; once live, an empty list hides the section. */
export async function getInstallCards(lang: Lang): Promise<VideoCard[]> {
  const cards: VideoCard[] = [];
  for (const [i, video] of installVideos.entries()) {
    const embed = toEmbed(video.url);
    if (!embed) continue;
    const category = await getCategory(video.category);
    cards.push({ title: tr(video.title, lang), label: category && tr(category.name, lang), thumbnail: video.thumbnail || (tempImage(`guide-${i + 1}`) ?? placeholderFor("/images/guide.jpg")), link: { href: video.url, tiktok: !!embed.tiktok } });
  }
  if (cards.length || siteLive) return cards;
  const t = getDictionary(lang);
  return t.guides.items.map((title, i) => {
    const photo = tempImage(`guide-${i + 1}`);
    return { title, label: photo ? undefined : t.media.placeholder, thumbnail: photo ?? "/images/guide.jpg", steps: t.guides.steps[i], note: t.guides.note };
  });
}

export function getRealInstallCards(lang: Lang): VideoCard[] {
  const cards = realInstalls.flatMap((video, i) => {
    const embed = toEmbed(video.url);
    if (!embed) return [];
    const stock = video.thumbnail ? undefined : tempImage(`install-${i + 1}`);
    return [
      {
        // A stock picture may show another vehicle, so the title names none.
        title: stock ? fill(getDictionary(lang).media.stockVideo, { number: String(i + 1) }) : tr(video.title, lang),
        label: video.handle,
        thumbnail: video.thumbnail || (stock ?? placeholderFor("/images/vehicle.jpg")),
        isStock: !!stock,
        link: { href: video.url, tiktok: !!embed.tiktok },
      },
    ];
  });
  if (cards.length || siteLive) return cards;
  const { placeholder } = getDictionary(lang).media;
  return Array.from({ length: 6 }, (_, i) => ({ title: `${placeholder} ${i + 1}`, thumbnail: "/images/vehicle.jpg" }));
}
