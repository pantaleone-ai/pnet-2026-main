import type React from "react";

import type {
  AiSnippetDifficulty,
  AiSnippetFrontmatter,
  AiSnippetRelated,
} from "./AiSnippetFrontmatter";

export type NormalizedAiSnippetRelated = {
  blog: string[];
  snippets: string[];
  blueprints: string[];
};

export type AiSnippetType = Omit<
  AiSnippetFrontmatter,
  "related" | "status" | "author" | "frameworks" | "difficulty" | "featured"
> & {
  status: "published";
  author: string;
  frameworks: string[];
  difficulty: AiSnippetDifficulty;
  featured: boolean;
  related: NormalizedAiSnippetRelated;
  body: React.ComponentType<object>;
  content: string;
  readingTime: string;
  readingTimeMinutes: number;
  slug: string;
};

export type { AiSnippetRelated };
