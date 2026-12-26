/**
 * The content as the files under /data and /dictionaries have it: what the database was first
 * filled from, and what the site shows when neither it nor a published copy can be read.
 */
import { address, phone } from "@/data/business";
import { categories } from "@/data/categories";
import { demoRenders } from "@/data/demo-renders";
import demoSources from "@/data/demo-sources.json";
import { faqGroups } from "@/data/faq";
import { featuredProducts } from "@/data/featured";
import homeMedia from "@/data/home-media.json";
import { homeTiles } from "@/data/home-tiles";
import { kits } from "@/data/kits";
import { footerGroups, navGroups } from "@/data/nav";
import { colors, finishes, materials, styles, tones } from "@/data/options";
import { brandText, categoryText } from "@/data/page-text";
import partPhotos from "@/data/part-photos.json";
import partPicks from "@/data/part-picks.json";
import { recentWork } from "@/data/recent-work";
import { hebrewSpellings } from "@/data/search-spellings";
import { categoryContent, modelContent } from "@/data/seo-content";
import { guideVideo, installVideo, realInstalls, social, stepVideos, whatsappNumber } from "@/data/site-media";
import tempImages from "@/data/temp-images.json";
import { terms } from "@/data/terms";
import vehiclePhotos from "@/data/vehicle-photos.json";
import { brands, models } from "@/data/vehicles";
import { en } from "@/dictionaries/en";
import { he } from "@/dictionaries/he";
import type { Content } from "./types";

export const backupContent: Content = {
  categories,
  brands,
  models,
  kits,
  materials,
  finishes,
  styles,
  colors: tones.map((tone) => (colors.some((c) => c.id === tone.id) ? tone : { ...tone, bodyOnly: true })),
  spellings: hebrewSpellings,
  featuredProducts,
  navGroups: navGroups.map((group) => ({ ...group, footerOrder: footerGroups.indexOf(group) })),
  homeTiles,
  recentWork,
  homeMedia: homeMedia as Content["homeMedia"],
  guides: he.guides.items.map((title, i) => ({
    title: { he: title, en: en.guides.items[i] },
    steps: { he: he.guides.steps[i], en: en.guides.steps[i] },
    video: stepVideos[i],
    fitting: i < 3,
  })),
  videos: { installs: realInstalls, guide: guideVideo, install: installVideo },
  categoryContent: Object.fromEntries(
    Object.entries(categoryContent).map(([id, { he, en }]) => [
      id,
      { he: { heading: he.heading, text: he.text, faq: he.faq }, en: { heading: en.heading, text: en.text, faq: en.faq } },
    ]),
  ),
  faqPage: Object.entries(faqGroups).map(([id, items]) => ({ id, items: items as [string, number][] })),
  categoryText,
  brandText,
  modelContent,
  terms,
  business: { phone, ...address },
  social,
  whatsappNumber,
  dictionaries: { he, en },
  partPhotos,
  partPicks: partPicks.items,
  vehiclePhotos,
  tempImages,
  demoRenders,
  demoSources,
};
