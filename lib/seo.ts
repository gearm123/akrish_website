import type { Metadata } from "next";
import { versioned } from "./asset";
import { localePath } from "./i18n";
import { getDictionary } from "./dictionary";
import type { Lang } from "./types";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
export const siteLive = process.env.NEXT_PUBLIC_SITE_LIVE === "true";

/** Stands in for a missing photo until the site is live. After that the space stays, plain: "". */
export const placeholderFor = (path: string) => (siteLive ? "" : path);

export const absoluteUrl = (lang: Lang, path: string) => {
  const local = localePath(lang, path);
  return local === "/" ? siteUrl : `${siteUrl}${local}`;
};

/** hreflang map; English is left out when its translation is missing. */
export const languageAlternates = (path: string, english: boolean) => ({
  he: absoluteUrl("he", path),
  ...(english ? { en: absoluteUrl("en", path) } : {}),
  "x-default": absoluteUrl("he", path),
});

export const ogImage = (name: string, lang: Lang) => versioned(`/images/og/${name}-${lang}.png`);

/**
 * A page that stays hidden after launch says so to every robot. Until launch the other pages
 * say it only to search engines, by name, so that our chat bot can still read them.
 */
function robotsRules(hidden: boolean): Metadata {
  if (hidden) return { robots: { index: false, follow: true } };
  if (siteLive) return { robots: { index: true, follow: true } };
  const rule = "noindex, follow";
  return { other: { googlebot: rule, bingbot: rule, yandex: rule } };
}

export function buildMetadata(options: {
  lang: Lang;
  path: string;
  title: string;
  description: string;
  english?: boolean;
  noindex?: boolean;
  /** Which card of public/images/og to share (scripts/og-images.mjs). */
  image?: string;
}): Metadata {
  const { lang, path, title, description, english = true, noindex = false, image = "page" } = options;
  const missingTranslation = lang === "en" && !english;
  const url = absoluteUrl(lang, path);
  const locales = { he: "he_IL", en: "en_US" };

  const card = { url: ogImage(image, lang), width: 1200, height: 630, alt: title };

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: missingTranslation ? undefined : languageAlternates(path, english),
    },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: getDictionary(lang).brand,
      locale: locales[lang],
      alternateLocale: english ? [locales[lang === "he" ? "en" : "he"]] : undefined,
      images: [card],
    },
    twitter: { card: "summary_large_image", title, description, images: [card] },
    ...robotsRules(noindex || missingTranslation),
  };
}
