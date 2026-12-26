/**
 * Videos and social links. Empty entries show as placeholders until
 * NEXT_PUBLIC_SITE_LIVE is "true", and are hidden after that.
 *
 * Image paths are files under /public ("/images/installs/x.webp"), so
 * nothing is requested from another site before a visitor clicks.
 */
import type { Localized } from "@/lib/types";

export type RealInstall = {
  /** TikTok, Instagram or YouTube URL of one video. */
  url: string;
  thumbnail: string;
  handle: string;
  title: Localized;
};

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

/**
 * The video in the install guides (home page card and product pages), a YouTube link.
 * Not the business's own yet: replace it with theirs. Empty hides it.
 */
export const guideVideo: string = "https://www.youtube.com/watch?v=DOJZ2WbediY&start=12";

/**
 * One video for each guide, in the order of `guides.items` in the dictionaries. Other channels'
 * videos, named under the player. Replace them with the business's own. Empty shows the steps only.
 */
export const stepVideos: { url: string; by: string }[] = [
  ["QMsVyOwh_rA", "Avery Dennison"],
  ["U4j36g0iAwI", "The Crafty Blog Stalker"],
  ["8-zNxbWBsLU", "Arlon Graphics"],
  ["lGVoBJ2i-fM", "Greg Hitchko"],
  ["XNFcraxMFm4", "Wrap Institute"],
].map(([id, by]) => ({ url: `https://www.youtube.com/watch?v=${id}`, by }));

/** One installation video (TikTok, Instagram or YouTube URL). The home page's install banner shows only once this is set. */
export const installVideo: string = "";

/** Full https:// URLs. For WhatsApp use https://wa.me/<number>. */
export const social = {
  facebook: "https://www.facebook.com/profile.php?id=100042845113978",
  instagram: "",
  tiktok: "https://www.tiktok.com/@akrish.1",
  youtube: "",
  whatsapp: "https://wa.link/oca7jx",
};

/** For links that fill in a message, which the short wa.link above cannot do. Digits only, with country code. */
export const whatsappNumber = "972523965752";
