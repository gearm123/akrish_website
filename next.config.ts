import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import doorPairs from "./data/doors.json";
import homeMedia from "./data/home-media.json";
import kitSlugs from "./data/kit-slugs.json";
import tempImages from "./data/temp-images.json";
import { imageVersions } from "./lib/image-versions";

/** The sample kits that were removed, by number, under the category each was in. */
const removedSamples: Record<string, number[]> = {
  "off-road": [3, 4, 5, 6, 7],
  atv: [8, 9, 10, 11, 12],
  "electric-atvs": [13],
  motorcycles: [14, 15, 16, 17],
  scooters: [18, 19, 33, 34],
  "jet-skis": [20, 21, 22, 39],
  kids: [23, 24, 37, 38],
  "e-scooters": [25, 26, 35, 36],
  "vehicle-branding": [27, 28],
  "boat-mats": [29, 30],
  accessories: [31, 32],
};
const sampleRedirects = Object.entries(removedSamples).flatMap(([category, numbers]) =>
  numbers.flatMap((n) =>
    ["", "/en"].map((prefix) => ({ source: `${prefix}/kits/sample-${String(n).padStart(3, "0")}`, destination: `${prefix}/${category}`, permanent: true })),
  ),
);

const slugs: Record<string, string> = kitSlugs;
/** Product pages were at /kits/<code> before their addresses got readable names. */
const slugRedirects = Object.entries(slugs).flatMap(([id, slug]) =>
  ["", "/en"].map((prefix) => ({ source: `${prefix}/kits/${id}`, destination: `${prefix}/kits/${slug}`, permanent: true })),
);

// A set with door completion is a choice on the page of the set without it.
const doorRedirects = doorPairs.flatMap((pair) =>
  ["", "/en"].map((prefix) => ({ source: `${prefix}/kits/akr-${pair.with}`, destination: `${prefix}/kits/${slugs[`akr-${pair.without}`]}?doors=with`, permanent: true })),
);

// Hebrew has no URL prefix: unprefixed paths are served by app/[lang] with lang="he".
const nextConfig: NextConfig = {
  // Send metadata in <head> to everyone: filtered pages render per request, and a
  // canonical streamed into <body> is ignored.
  htmlLimitedBots: /.*/,
  // The dev badge sits on top of the page.
  devIndicators: false,
  // The content copy taken before the build (lib/content/store.ts) goes with the server.
  outputFileTracingIncludes: { "/**": ["./.content/build.json"] },
  // Pictures carry their content hash as ?v=, which the optimizer only takes where listed here.
  images: { formats: ["image/avif", "image/webp"], qualities: [60, 75], localPatterns: [{ pathname: "/images/**" }] },
  // Hero videos and posters carry a content hash in their name. netlify.toml repeats this.
  async headers() {
    return [
      { source: "/videos/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // The private pages: never stored, never indexed, and a password link is not passed on.
      ...["/login", "/set-password", "/supplier", "/admin/:path*", "/api/auth/:path*"].map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Netlify-CDN-Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      })),
    ];
  },
  async redirects() {
    return [
      { source: "/he", destination: "/", permanent: true },
      { source: "/he/:path*", destination: "/:path*", permanent: true },
      ...sampleRedirects,
      ...doorRedirects,
      ...slugRedirects,
      // The old jet ski mats entry, priced on request, is the priced product now.
      { source: "/kits/mat-jetski", destination: `/kits/${slugs["akr-95"]}`, permanent: true },
      { source: "/en/kits/mat-jetski", destination: `/en/kits/${slugs["akr-95"]}`, permanent: true },
      // Tom Ride is electric and moved out of ATVs.
      { source: "/atv/tom-ride/:path*", destination: "/electric-atvs/tom-ride/:path*", permanent: true },
      { source: "/en/atv/tom-ride/:path*", destination: "/en/electric-atvs/tom-ride/:path*", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      // afterFiles: public files, robots.txt and sitemap.xml win over these.
      afterFiles: [
        { source: "/", destination: "/he" },
        { source: "/:first((?!(?:en|he|api|_next|login|set-password|admin|supplier)(?:/|$))[^/]+)/:rest*", destination: "/he/:first/:rest*" },
      ],
      fallback: [],
    };
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

/** Temporary stock photos the site would show: those not yet replaced from media-source/home. */
function tempImagesInUse() {
  const own = [
    ...Object.keys(homeMedia.categories).map((slug) => `category-${slug}`),
    ...Object.keys(homeMedia.work).map((n) => `work-${n}`),
    ...(homeMedia.custom ? ["custom"] : []),
  ];
  return Object.keys(tempImages).filter((slot) => !own.includes(slot));
}

export default function config(phase: string): NextConfig {
  // Canonicals, hreflang and the sitemap would silently point at localhost.
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.NEXT_PUBLIC_SITE_URL) {
    throw new Error("NEXT_PUBLIC_SITE_URL is missing. Set it before running a production build (see .env.example).");
  }
  const temp = tempImagesInUse();
  if (phase === PHASE_PRODUCTION_BUILD && process.env.NEXT_PUBLIC_SITE_LIVE === "true" && temp.length > 0) {
    throw new Error(`The site is live but still uses ${temp.length} temporary images (${temp.slice(0, 5).join(", ")}…). See TEMP_IMAGES.md.`);
  }
  return { ...nextConfig, env: { IMAGE_VERSIONS: JSON.stringify(imageVersions()), CONTENT_CONTEXT: process.env.CONTEXT ?? "" } };
}
