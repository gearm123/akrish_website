import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

// Crawling stays allowed even before launch, so the noindex tags can be read
// and the chat bot can read the pages.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${siteUrl}/sitemap.xml` };
}
