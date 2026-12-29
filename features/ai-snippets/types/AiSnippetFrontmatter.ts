export type AiSnippetStatus = "published" | "draft";
export type AiSnippetDifficulty = "beginner" | "intermediate" | "advanced";

export type AiSnippetRelated = {
  blog?: string[];
  snippets?: string[];
  blueprints?: string[];
};

export type AiSnippetFrontmatter = {
  title: string;
  description: string;
  date: string;
  updatedAt?: string;
  status?: AiSnippetStatus;
  socialCards?: boolean;
  author?: string;
  language: string;
  frameworks?: string[];
  topics: string[];
  difficulty?: AiSnippetDifficulty;
  featured?: boolean;
  related?: AiSnippetRelated;
  source?: {
    url?: string;
    label?: string;
  };
  testedVersions?: string[];
  keywords?: string[];
  seo?: string[];
  image?: string;
  imageAlt?: string;
};
