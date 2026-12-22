import type { NextConfig } from "next";

// Hebrew has no URL prefix: unprefixed paths are served by app/[lang] with lang="he".
const nextConfig: NextConfig = {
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
        { source: "/:first((?!(?:en|he|_next)(?:/|$))[^/.]+)/:rest*", destination: "/he/:first/:rest*" },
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

export default nextConfig;
