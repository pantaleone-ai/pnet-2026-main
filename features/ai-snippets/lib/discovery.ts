import { SITE_INFO } from "@/config/seo/site";
import { Feed } from "feed";

import type { AiSnippetDifficulty } from "../types/AiSnippetFrontmatter";

export const AI_SNIPPETS_FEED_TITLE = "Pantaleone AI Snippets";
export const AI_SNIPPETS_DESCRIPTION =
  "Short, reusable code examples and engineering patterns for TypeScript, Python, SQL, Cloudflare Workers, Next.js, automation, and AI systems.";

const FALLBACK_DATE = "2026-12-27";

export type DiscoverySnippet = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updatedAt?: string;
  author: string;
  language: string;
  frameworks: string[];
  topics: string[];
  difficulty?: AiSnippetDifficulty;
  source?: { url?: string };
};

export function getLatestSnippetDate(snippets: DiscoverySnippet[]): string {
  return snippets.reduce((latest, snippet) => {
    const date = snippet.updatedAt ?? snippet.date;
    return !latest || new Date(date).getTime() > new Date(latest).getTime()
      ? date
      : latest;
  }, "");
}

export function buildAiSnippetsFeed(snippets: DiscoverySnippet[]): string {
  const latestDate = getLatestSnippetDate(snippets) || FALLBACK_DATE;
  const updated = new Date(latestDate);

  const feed = new Feed({
    title: AI_SNIPPETS_FEED_TITLE,
    description: AI_SNIPPETS_DESCRIPTION,
    id: `${SITE_INFO.url}/ai-snippets`,
    link: `${SITE_INFO.url}/ai-snippets`,
    language: "en",
    image: `${SITE_INFO.url}/favicons/favicon-32x32.png`,
    favicon: `${SITE_INFO.url}/favicons/favicon.ico`,
    copyright: `All rights reserved ${updated.getFullYear()}`,
    updated,
  });

  for (const snippet of snippets) {
    const link = `${SITE_INFO.url}/ai-snippets/${snippet.slug}`;
    feed.addItem({
      title: snippet.title,
      id: link,
      link,
      description: snippet.description,
      content: snippet.description,
      author: [{ name: snippet.author }],
      category: [
        { name: snippet.language },
        ...snippet.frameworks.map((name) => ({ name })),
        ...snippet.topics.map((name) => ({ name })),
      ],
      date: new Date(snippet.updatedAt ?? snippet.date),
      published: new Date(snippet.date),
    });
  }

  return feed.rss2();
}

export function buildAiSnippetsIndexPayload(snippets: DiscoverySnippet[]) {
  return {
    title: AI_SNIPPETS_FEED_TITLE,
    description: AI_SNIPPETS_DESCRIPTION,
    url: `${SITE_INFO.url}/ai-snippets`,
    updated: getLatestSnippetDate(snippets) || FALLBACK_DATE,
    snippets: snippets.map((snippet) => ({
      title: snippet.title,
      description: snippet.description,
      url: `${SITE_INFO.url}/ai-snippets/${snippet.slug}`,
      date: snippet.date,
      updatedAt: snippet.updatedAt ?? snippet.date,
      language: snippet.language,
      frameworks: snippet.frameworks,
      topics: snippet.topics,
      sourceUrl: snippet.source?.url,
    })),
  };
}

export function buildAiSnippetSitemapEntries(
  snippets: DiscoverySnippet[],
  topics: Array<{ slug: string; latestDate?: string }>,
  baseUrl: (path?: string) => string,
  fallbackDate: string,
) {
  return [
    {
      url: baseUrl("/ai-snippets"),
      lastModified: getLatestSnippetDate(snippets) || fallbackDate,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    ...topics.map((topic) => ({
      url: baseUrl(`/ai-snippets/topics/${topic.slug}`),
      lastModified: topic.latestDate || fallbackDate,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...snippets.map((snippet) => ({
      url: baseUrl(`/ai-snippets/${snippet.slug}`),
      lastModified: snippet.updatedAt ?? snippet.date,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
