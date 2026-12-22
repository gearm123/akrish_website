import type { Metadata } from "next";
import { getDictionary, localePath } from "./i18n";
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

export function buildMetadata(options: {
  lang: Lang;
  path: string;
  title: string;
  description: string;
  english?: boolean;
  noindex?: boolean;
}): Metadata {
  const { lang, path, title, description, english = true, noindex = false } = options;
  const missingTranslation = lang === "en" && !english;
  const url = absoluteUrl(lang, path);
  const locales = { he: "he_IL", en: "en_US" };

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
    },
    robots: { index: siteLive && !noindex && !missingTranslation, follow: true },
  };
}
