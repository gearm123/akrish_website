import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

// Hebrew has no URL prefix: unprefixed paths are served by app/[lang] with lang="he".
const nextConfig: NextConfig = {
  // Send metadata in <head> to everyone: filtered pages render per request, and a
  // canonical streamed into <body> is ignored.
  htmlLimitedBots: /.*/,
  images: { formats: ["image/webp"] },
  // Hero videos and posters carry a content hash in their name. netlify.toml repeats this.
  async headers() {
    return [{ source: "/videos/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  async redirects() {
    return [
      { source: "/he", destination: "/", permanent: true },
      { source: "/he/:path*", destination: "/:path*", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      // afterFiles: public files, robots.txt and sitemap.xml win over these.
      afterFiles: [
        { source: "/", destination: "/he" },
        { source: "/:first((?!(?:en|he|_next)(?:/|$))[^/]+)/:rest*", destination: "/he/:first/:rest*" },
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

export default function config(phase: string): NextConfig {
  // Canonicals, hreflang and the sitemap would silently point at localhost.
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.NEXT_PUBLIC_SITE_URL) {
    throw new Error("NEXT_PUBLIC_SITE_URL is missing. Set it before running a production build (see .env.example).");
  }
  return nextConfig;
}
