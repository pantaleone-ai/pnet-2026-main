import { AI_SNIPPET_TOPICS } from "@/config/aiSnippets";

import type { AiSnippetType } from "../types/AiSnippetType";
import type { BlueprintType } from "@/features/blueprints/types/BlueprintType";
import type { BlogPostType } from "@/features/blog/types/BlogPostType";

export type SnippetGraphNode = {
  slug: string;
  related: {
    blog: string[];
    snippets: string[];
    blueprints: string[];
  };
  topics: string[];
};

export type BlogGraphNode = {
  slug: string;
  relatedSnippets?: string[];
};

export type BlueprintGraphNode = {
  slug: string;
  relatedBlog?: string[];
  relatedSnippets?: string[];
};

type ValidationInput = {
  snippets: SnippetGraphNode[];
  blog: BlogGraphNode[];
  blueprints: BlueprintGraphNode[];
};

const CURATED_TOPIC_SLUGS = new Set<string>(
  AI_SNIPPET_TOPICS.map((topic) => topic.slug),
);

function duplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) dupes.add(value);
    seen.add(value);
  }
  return [...dupes];
}

/**
 * Validate the explicit relationship graph. Returns human-readable errors;
 * empty means every referenced slug exists and topics are curated.
 */
export function validateAiSnippetContent({
  snippets,
  blog,
  blueprints,
}: ValidationInput): string[] {
  const errors: string[] = [];
  const snippetSlugs = new Set(snippets.map((snippet) => snippet.slug));
  const blogSlugs = new Set(blog.map((post) => post.slug));
  const blueprintSlugs = new Set(blueprints.map((item) => item.slug));

  for (const slug of duplicates(snippets.map((snippet) => snippet.slug))) {
    errors.push(`Duplicate AI snippet slug: ${slug}`);
  }

  for (const snippet of snippets) {
    for (const slug of snippet.related.blog) {
      if (!blogSlugs.has(slug)) {
        errors.push(
          `Snippet ${snippet.slug} references missing blog post: ${slug}`,
        );
      }
    }
    for (const slug of snippet.related.snippets) {
      if (slug === snippet.slug) {
        errors.push(
          `Snippet ${snippet.slug} references itself in related.snippets`,
        );
      } else if (!snippetSlugs.has(slug)) {
        errors.push(
          `Snippet ${snippet.slug} references missing snippet: ${slug}`,
        );
      }
    }
    for (const slug of snippet.related.blueprints) {
      if (!blueprintSlugs.has(slug)) {
        errors.push(
          `Snippet ${snippet.slug} references missing blueprint: ${slug}`,
        );
      }
    }
    for (const topic of snippet.topics) {
      if (!CURATED_TOPIC_SLUGS.has(topic)) {
        errors.push(`Snippet ${snippet.slug} uses unknown topic: ${topic}`);
      }
    }
  }

  for (const post of blog) {
    for (const slug of post.relatedSnippets ?? []) {
      if (!snippetSlugs.has(slug)) {
        errors.push(
          `Blog post ${post.slug} references missing snippet: ${slug}`,
        );
      }
    }
  }

  for (const blueprint of blueprints) {
    for (const slug of blueprint.relatedSnippets ?? []) {
      if (!snippetSlugs.has(slug)) {
        errors.push(
          `Blueprint ${blueprint.slug} references missing snippet: ${slug}`,
        );
      }
    }
    for (const slug of blueprint.relatedBlog ?? []) {
      if (!blogSlugs.has(slug)) {
        errors.push(
          `Blueprint ${blueprint.slug} references missing blog post: ${slug}`,
        );
      }
    }
  }

  return errors;
}

export function resolveRelatedBlog(
  snippet: AiSnippetType,
  posts: BlogPostType[],
): BlogPostType[] {
  const bySlug = new Map(posts.map((post) => [post.slug, post]));
  return snippet.related.blog
    .map((slug) => bySlug.get(slug))
    .filter((post): post is BlogPostType => Boolean(post));
}

export function resolveRelatedSnippets(
  snippet: AiSnippetType,
  snippets: AiSnippetType[],
): AiSnippetType[] {
  const bySlug = new Map(snippets.map((item) => [item.slug, item]));
  return snippet.related.snippets
    .map((slug) => bySlug.get(slug))
    .filter((item): item is AiSnippetType => Boolean(item));
}

export function resolveRelatedBlueprints(
  snippet: AiSnippetType,
  blueprints: BlueprintType[],
): BlueprintType[] {
  const bySlug = new Map(blueprints.map((item) => [item.slug, item]));
  const fromSnippet = snippet.related.blueprints
    .map((slug) => bySlug.get(slug))
    .filter((item): item is BlueprintType => Boolean(item));
  const fromBlueprints = blueprints.filter((item) =>
    (item.relatedSnippets ?? []).includes(snippet.slug),
  );
  return [
    ...new Map(
      [...fromSnippet, ...fromBlueprints].map((item) => [item.slug, item]),
    ).values(),
  ];
}

export function resolveBlogRelatedSnippets(
  post: BlogPostType,
  snippets: AiSnippetType[],
): AiSnippetType[] {
  const explicit = new Set(post.relatedSnippets ?? []);
  const referenced = snippets.filter(
    (snippet) =>
      explicit.has(snippet.slug) || snippet.related.blog.includes(post.slug),
  );
  return referenced;
}

export function resolveBlueprintRelatedSnippets(
  blueprint: BlueprintType,
  snippets: AiSnippetType[],
): AiSnippetType[] {
  const explicit = new Set(blueprint.relatedSnippets ?? []);
  return snippets.filter(
    (snippet) =>
      explicit.has(snippet.slug) ||
      snippet.related.blueprints.includes(blueprint.slug),
  );
}

export function resolveBlueprintRelatedBlog(
  blueprint: BlueprintType,
  posts: BlogPostType[],
  snippets: AiSnippetType[],
): BlogPostType[] {
  const linkedSlugs = new Set(blueprint.relatedBlog ?? []);
  for (const snippet of snippets) {
    if (
      snippet.related.blueprints.includes(blueprint.slug) ||
      (blueprint.relatedSnippets ?? []).includes(snippet.slug)
    ) {
      for (const slug of snippet.related.blog) linkedSlugs.add(slug);
    }
  }
  return posts.filter((post) => linkedSlugs.has(post.slug));
}
