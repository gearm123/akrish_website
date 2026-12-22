/**
 * Videos and social links. Empty entries show as placeholders until
 * NEXT_PUBLIC_SITE_LIVE is "true", and are hidden after that.
 *
 * Image and hero video paths are files under /public ("/videos/hero.mp4"), so
 * nothing is requested from another site before a visitor clicks.
 */
import type { Localized } from "@/lib/types";

export type InstallVideo = {
  /** YouTube URL. */
  url: string;
  title: Localized;
  /** Category slug from data/categories.ts. */
  category: string;
  thumbnail?: string;
};

export type RealInstall = {
  /** TikTok, Instagram or YouTube URL of one video. */
  url: string;
  thumbnail: string;
  handle: string;
  title: Localized;
};

export const heroVideo = { mp4: "", webm: "", poster: "" };

export const installVideos: InstallVideo[] = [];

// TikTok's oEmbed returns no cover for these videos, so they show a plain brand card.
// To add one, save a WebP under public/images/installs/ and set `thumbnail` to its path.
export const realInstalls: RealInstall[] = [
  "7662074785580518663",
  "7643475822489242898",
  "7428671640147414279",
  "7683610277367008519",
  "7676182089011858695",
  "7548483530804841735",
  "7402257729407945991",
  "7646054985859403015",
].map((id, i) => ({
  url: `https://www.tiktok.com/@akrish.1/video/${id}`,
  thumbnail: "",
  handle: "@akrish.1",
  // Numbered until someone who can watch the videos names them.
  title: { he: `התקנה מהשטח ${i + 1}`, en: `Real install ${i + 1}` },
}));

/** Full https:// URLs. For WhatsApp use https://wa.me/<number>. */
export const social = {
  facebook: "",
  instagram: "",
  tiktok: "https://www.tiktok.com/@akrish.1",
  youtube: "",
  whatsapp: "https://wa.link/oca7jx",
};
