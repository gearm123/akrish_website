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
};

export const heroVideo = { mp4: "", webm: "", poster: "" };

export const installVideos: InstallVideo[] = [];

export const realInstalls: RealInstall[] = [];

/** Full https:// URLs. For WhatsApp use https://wa.me/<number>. */
export const social = { facebook: "", instagram: "", tiktok: "", youtube: "", whatsapp: "" };
