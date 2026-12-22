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

/** Written by scripts/home-media.mjs from media-source/home/hero.mp4. */
export const heroVideo = {
  desktop: { mp4: "/videos/hero-desktop.mp4", webm: "/videos/hero-desktop.webm", poster: "/images/home/hero-desktop.webp", width: 1600, height: 900 },
  mobile: { mp4: "/videos/hero-mobile.mp4", webm: "/videos/hero-mobile.webm", poster: "/images/home/hero-mobile.webp", width: 720, height: 900 },
};

export const installVideos: InstallVideo[] = [];

// TikTok's oEmbed returns no cover for these videos, so they show a plain brand card.
// To add one, save a WebP under public/images/installs/ and set `thumbnail` to its path.
export const realInstalls: RealInstall[] = [
  ["7662074785580518663", "מהפך ל-Sea-Doo RXT 2006", "Sea-Doo RXT 2006 makeover"],
  ["7643475822489242898", "סט הולוגרמה ל-Sea-Doo", "Holographic Sea-Doo kit"],
  ["7428671640147414279", "טרקטורון ימאהה בהולוגרמה", "Holographic Yamaha ATV"],
  ["7683610277367008519", "ימאהה YFZ מחליף צבע", "Colour-shifting Yamaha YFZ"],
  ["7676182089011858695", "עיצוב אישי לאופנוע ים", "Custom jet ski design"],
  ["7548483530804841735", "סט בגימור כרום כחול", "Blue chrome kit"],
  ["7402257729407945991", "עיצוב חופשי לפי הזמנה", "Free-hand custom design"],
  ["7646054985859403015", "אופנוע ים בהולוגרמה", "Holographic jet ski"],
].map(([id, he, en]) => ({
  url: `https://www.tiktok.com/@akrish.1/video/${id}`,
  thumbnail: "",
  handle: "@akrish.1",
  title: { he, en },
}));

/** Full https:// URLs. For WhatsApp use https://wa.me/<number>. */
export const social = {
  facebook: "",
  instagram: "",
  tiktok: "https://www.tiktok.com/@akrish.1",
  youtube: "",
  whatsapp: "https://wa.link/oca7jx",
};
