import type { MetadataRoute } from "next";

import { PORTFOLIO_APPS } from "@/config/portfolio";
import {
  getAiSnippetTopics,
  getAiSnippets,
} from "@/features/ai-snippets/data/aiSnippetSource";
import { buildAiSnippetSitemapEntries } from "@/features/ai-snippets/lib/discovery";
import { getBlogPosts } from "@/features/blog/data/blogSource";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import { WORK_EXAMPLES } from "@/features/services/data";
import { getCategories } from "@/features/shop/data/shopSource";
import {
  getBaseUrl,
  getProductCategorySlug,
  toAbsoluteImageUrl,
} from "@/lib/helpers";

// Deploy revision date for undated static pages (services, b2b, contact,
// privacy, changelog, shop hubs). Dated content (blog posts) uses real
// created/lastUpdated dates below. Static pages share the deploy date
// because they change only on redeploy — not per-URL freshness signals.
const LAST_MODIFIED = "2026-12-24";

// Content changes require a redeploy, so the sitemap is only built at
// deploy time. No time-based revalidation means no ISR reads.
export const revalidate = false;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();
  const appsImages = Array.from(
    new Set(
      PORTFOLIO_APPS.map((app) => toAbsoluteImageUrl(app.image.src, baseUrl)),
    ),
  );
  const servicesImages = Array.from(
    new Set(
      WORK_EXAMPLES.map((example) => example.image?.src)
        .filter((src): src is string => Boolean(src))
        .map((src) => toAbsoluteImageUrl(src, baseUrl)),
    ),
  );

  // Define static pages with their configurations
  const staticPages = [
    {
      url: getBaseUrl(),
      lastModified: LAST_MODIFIED,
      changeFrequency: "daily" as const,
      priority: 1.0,
    },
    {
      url: getBaseUrl("/apps"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly" as const,
      priority: 0.9,
      images: appsImages,
    },
    {
      url: getBaseUrl("/tools/cms-migration"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: getBaseUrl("/blog"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "daily" as const,
      priority: 0.9,
    },
    {
      url: getBaseUrl("/custom-business-chatbot"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: getBaseUrl("/contact"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: getBaseUrl("/services"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.9,
      images: servicesImages,
    },
    {
      url: getBaseUrl("/b2b"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: getBaseUrl("/resources/ai-readiness-guide"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: getBaseUrl("/ai-blueprints"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    {
      url: getBaseUrl("/chat"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    // NOTE: /about, /experience, and /education are intentionally absent.
    // middleware.ts permanently redirects them to the homepage, so they
    // are not indexable 200 pages. Removing those redirects (a public URL
    // behavior change) is a separate human decision; if they ever become
    // live pages, add them here with real lastModified dates.
    {
      url: getBaseUrl("/privacy"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: getBaseUrl("/changelog"),
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    },
  ];

  const blogPosts = getBlogPosts().map((post) => ({
    url: getBaseUrl(`/blog/${post.slug}`),
    lastModified: post.lastUpdated || post.created || LAST_MODIFIED,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const blueprintPages = getBlueprints().map((blueprint) => ({
    url: getBaseUrl(`/ai-blueprints/${blueprint.slug}`),
    lastModified: blueprint.lastUpdated || blueprint.created || LAST_MODIFIED,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const aiSnippetsEntries = buildAiSnippetSitemapEntries(
    getAiSnippets(),
    getAiSnippetTopics(),
    getBaseUrl,
    LAST_MODIFIED,
  );

  // Add shop main page
  const shopMainPage = {
    url: getBaseUrl("/shop"),
    lastModified: LAST_MODIFIED,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  };

  // Add shop category pages from the canonical shop data source so new
  // categories are picked up without hardcoding slugs here.
  const shopCategories = getCategories().map((category) => ({
    url: getBaseUrl(`/shop/${getProductCategorySlug(category)}`),
    lastModified: LAST_MODIFIED,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  // Product detail URLs live in /products/sitemap.xml
  // (app/products/sitemap.ts) so each URL appears in exactly one sitemap.
  return [
    ...staticPages,
    ...blogPosts,
    ...blueprintPages,
    ...aiSnippetsEntries,
    shopMainPage,
    ...shopCategories,
  ];
}
