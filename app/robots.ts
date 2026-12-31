import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Crawler AI diizinkan secara eksplisit (GEO), sesuai PRD. */
const AI_CRAWLERS = ["GPTBot", "PerplexityBot", "Google-Extended", "ClaudeBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /admin adalah panel CMS Strapi; /api/generate-article & /api/health endpoint internal.
        disallow: ["/admin", "/admin/", "/api/"],
      },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/"],
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
