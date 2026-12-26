/** The videos and social links as the site shows them, following the live flag. */
import { content } from "./content/store";
import type { SocialId } from "./content/types";
import { toEmbed } from "./embed";
import { fill, tr } from "./i18n";
import { getDictionary } from "./dictionary";
import { tempImage } from "./temp";
import { placeholderFor, siteLive } from "./seo";
import type { Lang } from "./types";

/** An empty `thumbnail` renders a plain brand card. */
/** `isStock` marks a thumbnail that is a temporary photo, not a frame of the video. */
export type VideoCard = { title: string; label?: string; thumbnail: string; link?: { href: string; tiktok: boolean; player?: string }; steps?: string[]; note?: string; isStock?: boolean };
export type { SocialId };
export type SocialItem = { id: SocialId; name: string; href?: string };

const names: Record<SocialId, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", whatsapp: "WhatsApp" };
const socialUrl = (id: SocialId) => {
  const url = content().social[id];
  return url.startsWith("https://") ? url : undefined;
};

export const socialItems = (): SocialItem[] =>
  (Object.keys(names) as SocialId[])
    .map((id) => ({ id, name: names[id], href: socialUrl(id) }))
    .filter((item) => item.href);

export const sameAs = () => (Object.keys(names) as SocialId[]).map(socialUrl).filter((url) => url !== undefined);

/** The install guides' video, if one is set. */
export function getGuideVideo(lang: Lang) {
  const embed = toEmbed(content().videos.guide);
  const { title, note } = getDictionary(lang).guides.video;
  return embed && { src: embed.src, tall: embed.tall, title, note };
}

/** The video of one guide, by its place in the dictionary's list. */
export function getStepVideo(i: number, lang: Lang) {
  const video = content().guides[i]?.video;
  const embed = video && toEmbed(video.url);
  const t = getDictionary(lang).guides;
  return embed ? { src: embed.src, tall: embed.tall, title: t.items[i], note: fill(t.videoBy, { channel: video.by }) } : undefined;
}

export function getRealInstallCards(lang: Lang): VideoCard[] {
  const cards = content().videos.installs.flatMap((video, i) => {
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
