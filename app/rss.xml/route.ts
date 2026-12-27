import { getAiSnippets } from "@/features/ai-snippets/data/aiSnippetSource";
import { getBlogPosts } from "@/features/blog/data/blogSource";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import { getProducts } from "@/features/shop/data/shopSource";
import { getBaseUrl } from "@/lib/helpers";
import { Feed } from "feed";

// Content changes require a redeploy, so the feed is only built at
// deploy time. No time-based revalidation means no ISR reads.
export const dynamic = "force-static";

// Fixed date to avoid non-deterministic static output
const BUILD_DATE = new Date("2026-09-27");

export async function GET() {
  const posts = getBlogPosts().sort(
    (a, b) => new Date(b.created).getTime() - new Date(a.created).getTime(),
  );

  const blueprints = getBlueprints();
  const snippets = getAiSnippets();

  // Feed-level date tracks the newest published content, not the build.
  const latestDates = [
    posts[0]?.created,
    blueprints[0]?.created,
    snippets.reduce((latest, snippet) => {
      const date = snippet.updatedAt ?? snippet.date;
      return !latest || new Date(date).getTime() > new Date(latest).getTime()
        ? date
        : latest;
    }, ""),
  ]
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value).getTime());
  const latestPostDate = latestDates.length
    ? new Date(Math.max(...latestDates))
    : BUILD_DATE;

  const feed = new Feed({
    title: "Pantaleone.net AI Product, Blog, and Snippet RSS Feed",
    description:
      "Latest products, posts, AI blueprints, and AI snippets from Pantaleone.net",
    id: getBaseUrl(),
    link: getBaseUrl(),
    language: "en",
    image: getBaseUrl("/favicons/favicon-32x32.png"),
    favicon: getBaseUrl("/favicons/favicon.ico"),
    copyright: `All rights reserved ${BUILD_DATE.getFullYear()}`,
    updated: latestPostDate,
  });

  posts.forEach((post) => {
    feed.addItem({
      title: post.title,
      id: getBaseUrl(`/blog/${post.slug}`),
      link: getBaseUrl(`/blog/${post.slug}`),
      description: post.description,
      content: post.description,
      author: [
        {
          name: post.author ?? "Matt Pantaleone",
        },
      ],
      category: [
        ...(post.category ? [{ name: post.category }] : []),
        ...(post.tags ?? []).map((t) => ({ name: t })),
      ],
      date: new Date(post.lastUpdated || post.created),
      published: new Date(post.created),
    });
  });

  // Add AI blueprints to RSS feed
  blueprints.forEach((blueprint) => {
    feed.addItem({
      title: blueprint.title,
      id: getBaseUrl(`/ai-blueprints/${blueprint.slug}`),
      link: getBaseUrl(`/ai-blueprints/${blueprint.slug}`),
      description: blueprint.description,
      content: blueprint.description,
      author: [
        {
          name: blueprint.author ?? "Matt Pantaleone",
        },
      ],
      category: [
        ...(blueprint.category ? [{ name: blueprint.category }] : []),
        ...(blueprint.tags ?? []).map((t) => ({ name: t })),
      ],
      date: new Date(blueprint.lastUpdated || blueprint.created),
      published: new Date(blueprint.created),
    });
  });

  // Add AI snippets to RSS feed
  snippets.forEach((snippet) => {
    feed.addItem({
      title: snippet.title,
      id: getBaseUrl(`/ai-snippets/${snippet.slug}`),
      link: getBaseUrl(`/ai-snippets/${snippet.slug}`),
      description: snippet.description,
      content: snippet.description,
      author: [{ name: snippet.author }],
      category: [
        ...snippet.frameworks.map((name) => ({ name })),
        ...snippet.topics.map((name) => ({ name })),
      ],
      date: new Date(snippet.updatedAt ?? snippet.date),
      published: new Date(snippet.date),
    });
  });

  // Add shop products to RSS feed
  const products = getProducts();
  products.forEach((product) => {
    // Map category names to directory-based URLs
    const categorySlug = product.category === "Apps" ? "ai-apps" :
                        product.category === "Ai Workflows" ? "ai-workflows" :
                        product.category.toLowerCase().replace(/\s+/g, '-');
    feed.addItem({
      title: product.title,
      id: getBaseUrl(`/shop/${categorySlug}/${product.slug}`),
      link: getBaseUrl(`/shop/${categorySlug}/${product.slug}`),
      description: product.description,
      content: product.description,
      date: BUILD_DATE,
    });
  });

  return new Response(feed.rss2(), {
    headers: {
      "Content-Type": "application/xml",
      // Deploy-time static (force-static, redeploy on content change;
      // Vercel purges CDN on deploy) => 1yr CDN pin stops weekly
      // crawler waves re-pulling identical bytes from origin. Zero ISR.
      "Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000",
      "Vercel-CDN-Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
    },
  });
}
