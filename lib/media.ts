/** What the site shows from data/site-media.ts, following the live flag. */
import { guideVideo, realInstalls, social, stepVideos } from "@/data/site-media";
import { toEmbed } from "./embed";
import { fill, getDictionary, tr } from "./i18n";
import { tempImage } from "./temp";
import { placeholderFor, siteLive } from "./seo";
import type { Lang } from "./types";

/** An empty `thumbnail` renders a plain brand card. */
/** `isStock` marks a thumbnail that is a temporary photo, not a frame of the video. */
export type VideoCard = { title: string; label?: string; thumbnail: string; link?: { href: string; tiktok: boolean; player?: string }; steps?: string[]; note?: string; isStock?: boolean };
export type SocialId = keyof typeof social;
export type SocialItem = { id: SocialId; name: string; href?: string };

const names: Record<SocialId, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", whatsapp: "WhatsApp" };
const socialUrl = (id: SocialId) => (social[id].startsWith("https://") ? social[id] : undefined);

export const socialItems = (): SocialItem[] =>
  (Object.keys(names) as SocialId[])
    .map((id) => ({ id, name: names[id], href: socialUrl(id) }))
    .filter((item) => item.href);

export const sameAs = () => (Object.keys(names) as SocialId[]).map(socialUrl).filter((url) => url !== undefined);

/** The install guides' video, if one is set. */
export function getGuideVideo(lang: Lang) {
  const embed = toEmbed(guideVideo);
  const { title, note } = getDictionary(lang).guides.video;
  return embed && { src: embed.src, tall: embed.tall, title, note };
}

/** The video of one guide, by its place in the dictionary's list. */
export function getStepVideo(i: number, lang: Lang) {
  const video = stepVideos[i];
  const embed = video && toEmbed(video.url);
  const t = getDictionary(lang).guides;
  return embed ? { src: embed.src, tall: embed.tall, title: t.items[i], note: fill(t.videoBy, { channel: video.by }) } : undefined;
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
        link: { href: video.url, tiktok: !!embed.tiktok, player: embed.tiktok ? embed.src : undefined },
      },
    ];
  });
  if (cards.length || siteLive) return cards;
  const { placeholder } = getDictionary(lang).media;
  return Array.from({ length: 6 }, (_, i) => ({ title: `${placeholder} ${i + 1}`, thumbnail: "/images/vehicle.jpg" }));
}
