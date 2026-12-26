/** Everything on the site that a person may want to edit, in one object. */
import type { Dictionary } from "@/dictionaries/he";
import type { Brand, Category, Finish, Kit, KitColor, KitStyle, Localized, Material, Model } from "@/lib/types";

type BothLanguages<T> = { he: T; en: T };
export type Faq = [question: string, answer: string];
export type CategoryContent = { heading: string; text: string[]; faq: Faq[] };
export type TermsSection = { title: string; paragraphs: string[] };
export type Credit = { title: string; author: string; licence: string; licenceUrl: string; link: string };
export type Photo = Credit & { src: string; cropped?: boolean; similar?: boolean };
export type HeroSource = { mp4: string; webm: string; poster: string; width: number; height: number };
export type HeroSlide = { type: "photo"; src: string } | { type: "video"; mirror: boolean; desktop: HeroSource; mobile: HeroSource };
export type SocialId = "facebook" | "instagram" | "tiktok" | "youtube" | "whatsapp";

export type Content = {
  categories: Category[];
  brands: Brand[];
  models: Model[];
  kits: Kit[];
  materials: Material[];
  finishes: Finish[];
  styles: { id: KitStyle; name: Localized }[];
  /** `bodyOnly` is a body colour of two-colour versions that is not sold alone. */
  colors: (KitColor & { bodyOnly?: boolean })[];
  spellings: Record<string, string[]>;
  featuredProducts: number[];
  navGroups: { id: string; name: Localized; categoryIds: string[]; footerOrder: number }[];
  homeTiles: { link: string; name: Localized; models: Localized; categories: string[] }[];
  /** The home page's parts that show, in order. Absent: all of them, in the first order. */
  homeSections?: string[];
  recentWork: { n: number; vehicle: string; category: string; model?: string }[];
  homeMedia: { categories: Record<string, string>; work: Record<string, string>; custom: string | null; hero: HeroSlide[] };
  /** `fitting`: the kit's own instructions cover this guide. */
  guides: { title: Localized; steps: BothLanguages<string[]>; video?: { url: string; by: string }; fitting: boolean }[];
  videos: { installs: { url: string; thumbnail: string; handle: string; title: Localized }[]; guide: string; install: string };
  categoryContent: Record<string, BothLanguages<CategoryContent>>;
  /** The /faq page: its groups, each naming questions of the category pages by category and place. */
  faqPage: { id: string; items: [categoryId: string, index: number][] }[];
  categoryText: Record<string, BothLanguages<string>>;
  brandText: Record<string, BothLanguages<string>>;
  modelContent: Record<string, BothLanguages<string>>;
  terms: BothLanguages<TermsSection[]>;
  business: { phone: string; street: Localized; city: Localized; postalCode: string; country: string };
  social: Record<SocialId, string>;
  /** Digits only, with country code, for links that fill in a message. */
  whatsappNumber: string;
  dictionaries: BothLanguages<Dictionary>;
  partPhotos: Record<string, Photo>;
  /** The part a product sells, by design code. */
  partPicks: Record<string, string>;
  vehiclePhotos: Record<string, Photo>;
  tempImages: Record<string, { src: string; source: string; licence: string; shows?: string }>;
  demoRenders: Record<string, { credit?: string; doorsAddOn?: number; frame: [number, number, number, number] }>;
  demoSources: Record<string, Credit>;
};

/** Raised when the content object changes shape, so that an older copy is not read by newer code. */
export const SHAPE = 1;
/** A saved copy of the content. `savedAt`: when the database was read, in milliseconds. */
export type Snapshot = { shape: number; savedAt: number; source: "database" | "published"; content: Content };
