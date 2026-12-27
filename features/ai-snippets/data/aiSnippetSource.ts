import { aiSnippets } from "@/.source/server";
import { AI_SNIPPET_TOPICS, type AiSnippetTopic } from "@/config/aiSnippets";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import { getBlogPosts } from "@/features/blog/data/blogSource";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";
import type { Source, SourceConfig } from "fumadocs-core/source";
import { loader } from "fumadocs-core/source";
import fs from "fs";
import path from "path";
import { cache } from "react";
import readingTime from "reading-time";

import { validateAiSnippetContent } from "../lib/content-graph";
import type { AiSnippetFrontmatter } from "../types/AiSnippetFrontmatter";
import type { AiSnippetType } from "../types/AiSnippetType";

const aiSnippetDocs = aiSnippets as unknown as {
  toFumadocsSource: () => unknown;
};

export const aiSnippetSource = loader({
  baseUrl: "/ai-snippets",
  source: aiSnippetDocs.toFumadocsSource() as Source<SourceConfig>,
});

type SnippetPage = ReturnType<typeof aiSnippetSource.getPages>[number];

function unique(values: string[] | undefined): string[] {
  return [...new Set(values ?? [])];
}

function toSnippet(page: SnippetPage): AiSnippetType | null {
  const data = page.data as unknown as AiSnippetFrontmatter & {
    body: React.ComponentType<object>;
  };

  // Drafts and unpublished entries never reach public listings or routes.
  if (data.status !== undefined && data.status !== "published") {
    return null;
  }

  const pageWithFile = page as SnippetPage & { file?: { path?: string } };
  const slug = page.slugs.join("/");

  let filePath = "";
  if (pageWithFile.file?.path) {
    filePath = path.join(
      process.cwd(),
      "features/ai-snippets/content",
      pageWithFile.file.path,
    );
  } else if (slug) {
    filePath = path.join(
      process.cwd(),
      "features/ai-snippets/content",
      `${slug}.mdx`,
    );
  }

  const contentStr =
    filePath && fs.existsSync(filePath)
      ? fs.readFileSync(filePath, "utf-8")
      : "";
  const stats = readingTime(contentStr);

  return {
    title: data.title,
    description: data.description,
    date: data.date,
    updatedAt: data.updatedAt,
    status: "published",
    author: data.author ?? "Matt Pantaleone",
    language: data.language,
    frameworks: unique(data.frameworks),
    topics: unique(data.topics),
    difficulty: data.difficulty ?? "intermediate",
    featured: data.featured ?? false,
    related: {
      blog: unique(data.related?.blog),
      snippets: unique(data.related?.snippets),
      blueprints: unique(data.related?.blueprints),
    },
    source: data.source,
    testedVersions: data.testedVersions,
    keywords: data.keywords,
    seo: data.seo,
    image: data.image,
    imageAlt: data.imageAlt,
    body: data.body,
    content: contentStr,
    readingTime: stats.text,
    readingTimeMinutes: Math.round(stats.minutes),
    slug,
  };
}

export const getAiSnippets = cache(function getAiSnippets(): AiSnippetType[] {
  const snippets = aiSnippetSource
    .getPages()
    .map(toSnippet)
    .filter((snippet): snippet is AiSnippetType => snippet !== null)
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  const errors = validateAiSnippetContent({
    snippets: snippets.map((snippet) => ({
      slug: snippet.slug,
      related: snippet.related,
      topics: snippet.topics,
    })),
    blog: getBlogPosts().map((post) => ({
      slug: post.slug,
      relatedSnippets: post.relatedSnippets,
    })),
    blueprints: getBlueprints().map((blueprint) => ({
      slug: blueprint.slug,
      relatedBlog: blueprint.relatedBlog,
      relatedSnippets: blueprint.relatedSnippets,
    })),
  });

  if (errors.length > 0) {
    throw new Error(
      `AI Snippets content validation failed:\n${errors.join("\n")}`,
    );
  }

  return snippets;
});

export const getAiSnippetBySlug = cache(function getAiSnippetBySlug(
  slug: string,
): AiSnippetType | null {
  return getAiSnippets().find((snippet) => snippet.slug === slug) ?? null;
});

export type AiSnippetTopicWithContent = AiSnippetTopic & {
  snippets: AiSnippetType[];
  latestDate: string;
};

export function getAiSnippetTopics(): AiSnippetTopicWithContent[] {
  const snippets = getAiSnippets();
  return AI_SNIPPET_TOPICS.map((topic) => {
    const topicSnippets = snippets.filter((snippet) =>
      snippet.topics.includes(topic.slug),
    );
    const latestDate = topicSnippets.reduce(
      (latest, snippet) =>
        new Date(snippet.updatedAt ?? snippet.date).getTime() >
        new Date(latest).getTime()
          ? (snippet.updatedAt ?? snippet.date)
          : latest,
      topicSnippets[0]?.updatedAt ?? topicSnippets[0]?.date ?? "",
    );
    return { ...topic, snippets: topicSnippets, latestDate };
  }).filter((topic) => topic.snippets.length > 0);
}

export function getAiSnippetTopicBySlug(
  slug: string,
): AiSnippetTopicWithContent | undefined {
  return getAiSnippetTopics().find((topic) => topic.slug === slug);
}

/**
 * Page tree for the docs layout. The raw Fumadocs tree includes draft files,
 * and it is serialized into the public RSC payload, so filter to published
 * URLs before passing it to DocsLayout.
 */
export function getAiSnippetPageTree(): PageTreeRoot {
  const publishedUrls = new Set(
    getAiSnippets().map((snippet) => `/ai-snippets/${snippet.slug}`),
  );
  return {
    ...aiSnippetSource.pageTree,
    children: aiSnippetSource.pageTree.children.filter(
      (node) => node.type !== "page" || publishedUrls.has(node.url),
    ),
  };
}
