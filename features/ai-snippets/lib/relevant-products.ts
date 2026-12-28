import type { ShopProduct } from "@/features/shop/types/ShopProduct";

import type { AiSnippetType } from "../types/AiSnippetType";

export type SnippetProductSignalInput = Pick<
  AiSnippetType,
  | "slug"
  | "title"
  | "description"
  | "language"
  | "frameworks"
  | "topics"
  | "keywords"
>;

export type SnippetProductCandidate = Pick<
  ShopProduct,
  "slug" | "title" | "description" | "category" | "featured"
> &
  Partial<
    Pick<
      ShopProduct,
      | "productType"
      | "techStacks"
      | "coreStack"
      | "primaryLibraries"
      | "infrastructureRequirements"
      | "targetKeywords"
    >
  >;

const STOPWORDS = new Set([
  "about",
  "after",
  "before",
  "between",
  "code",
  "data",
  "from",
  "have",
  "into",
  "only",
  "over",
  "same",
  "should",
  "that",
  "their",
  "then",
  "there",
  "these",
  "they",
  "this",
  "through",
  "using",
  "when",
  "where",
  "which",
  "while",
  "with",
  "without",
  "your",
]);

const TOPIC_SIGNALS: Record<string, { terms: string[]; weight: number }> = {
  cloudflare: {
    terms: ["cloudflare", "workers", "wrangler", "r2", "d1", "edge"],
    weight: 3,
  },
  "ai-engineering": {
    terms: [
      "ai agents",
      "ai agent",
      "agent",
      "llm",
      "rag",
      "prompt",
      "openai",
      "claude",
      "chatgpt",
      "langchain",
    ],
    weight: 3,
  },
  nextjs: {
    terms: ["next js", "nextjs", "react", "server components", "mdx"],
    weight: 3,
  },
  automation: {
    terms: ["n8n", "workflow", "automation"],
    weight: 4,
  },
  "data-engineering": {
    terms: ["sql", "database", "d1", "sqlite", "json"],
    weight: 2,
  },
  "developer-tooling": {
    terms: ["typescript", "next js", "mdx", "developer", "sdk"],
    weight: 2,
  },
};

const MIN_RELEVANCE_SCORE = 3;

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenSet(normalized: string): Set<string> {
  return new Set(normalized.split(/\s+/).filter(Boolean));
}

function productHaystack(product: SnippetProductCandidate): {
  normalized: string;
  tokens: Set<string>;
} {
  const normalized = normalize(
    [
      product.title,
      product.description,
      product.category,
      product.productType ?? "",
      ...(product.techStacks ?? []),
      ...(product.coreStack ?? []),
      ...(product.primaryLibraries ?? []),
      ...(product.infrastructureRequirements ?? []),
      ...(product.targetKeywords ?? []),
    ].join(" "),
  );
  return { normalized, tokens: tokenSet(normalized) };
}

export function getProductRelevanceScore(
  snippet: SnippetProductSignalInput,
  product: SnippetProductCandidate,
): number {
  const haystack = productHaystack(product);
  let score = 0;

  const addPhrase = (value: string, weight: number) => {
    const phrase = normalize(value);
    if (phrase.length < 2) return;
    if (haystack.normalized.includes(phrase)) score += weight;
  };

  for (const framework of snippet.frameworks) {
    addPhrase(framework, 5);
    for (const token of tokenSet(normalize(framework))) {
      if (token.length >= 3 && haystack.tokens.has(token)) score += 2;
    }
  }

  for (const keyword of snippet.keywords ?? []) {
    addPhrase(keyword, 4);
    const tokens = [...tokenSet(normalize(keyword))].filter(
      (token) => token.length >= 3 && !STOPWORDS.has(token),
    );
    for (const token of tokens) {
      if (haystack.tokens.has(token)) score += 1;
    }
  }

  for (const topic of snippet.topics) {
    const signals = TOPIC_SIGNALS[topic];
    if (!signals) continue;
    for (const term of signals.terms) {
      addPhrase(term, signals.weight);
    }
  }

  const language = normalize(snippet.language);
  if (language.length >= 2 && haystack.tokens.has(language)) score += 2;

  const proseTokens = new Set(
    normalize(`${snippet.title} ${snippet.description}`)
      .split(/\s+/)
      .filter((token) => token.length >= 5 && !STOPWORDS.has(token)),
  );
  for (const token of proseTokens) {
    if (haystack.tokens.has(token)) score += 1;
  }

  return score;
}

export function getRelevantProductsForSnippet<
  T extends SnippetProductCandidate,
>(snippet: SnippetProductSignalInput, products: T[], limit = 3): T[] {
  if (limit <= 0 || products.length === 0) return [];

  const ranked = products
    .map((product) => ({
      product,
      score: getProductRelevanceScore(snippet, product),
    }))
    .filter(({ score }) => score >= MIN_RELEVANCE_SCORE)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(Boolean(b.product.featured)) -
          Number(Boolean(a.product.featured)) ||
        a.product.title.localeCompare(b.product.title),
    );

  const selected = ranked.slice(0, limit).map(({ product }) => product);
  const selectedSlugs = new Set(selected.map((product) => product.slug));

  const fill = (candidates: T[]) => {
    for (const product of candidates) {
      if (selected.length >= limit) break;
      if (selectedSlugs.has(product.slug)) continue;
      selected.push(product);
      selectedSlugs.add(product.slug);
    }
  };

  fill(products.filter((product) => Boolean(product.featured)));
  fill(products);

  return selected;
}
