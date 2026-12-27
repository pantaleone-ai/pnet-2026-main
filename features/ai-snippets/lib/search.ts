import type { AiSnippetType } from "../types/AiSnippetType";
import {
  formatAiSnippetLanguage,
  formatAiSnippetTopic,
} from "./labels";

export type SnippetSearchRecord = Pick<
  AiSnippetType,
  | "slug"
  | "title"
  | "description"
  | "language"
  | "frameworks"
  | "topics"
  | "keywords"
  | "difficulty"
  | "date"
  | "updatedAt"
  | "featured"
  | "readingTimeMinutes"
>;

export type SnippetFilterOption = {
  value: string;
  label: string;
};

const PREFERRED_FILTERS = [
  "TypeScript",
  "JavaScript",
  "Python",
  "SQL",
  "JSON",
  "Bash",
  "Cloudflare",
  "Next.js",
  "AI Engineering",
  "Automation",
];

function filterValue(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function getSnippetFilterOptions(
  snippets: SnippetSearchRecord[],
): SnippetFilterOption[] {
  const labels = new Set<string>();
  for (const snippet of snippets) {
    labels.add(formatAiSnippetLanguage(snippet.language));
    for (const framework of snippet.frameworks) labels.add(framework);
    for (const topic of snippet.topics) {
      labels.add(formatAiSnippetTopic(topic));
    }
  }

  const ordered = [
    ...PREFERRED_FILTERS.filter((label) => labels.has(label)),
    ...[...labels].filter((label) => !PREFERRED_FILTERS.includes(label)).sort(),
  ];

  return ordered.map((label) => ({ value: filterValue(label), label }));
}

function matchesFilter(snippet: SnippetSearchRecord, filter: string): boolean {
  const target = filter.toLowerCase();
  const candidates = [
    formatAiSnippetLanguage(snippet.language),
    snippet.language,
    ...snippet.frameworks,
    ...snippet.topics,
    ...snippet.topics.map(formatAiSnippetTopic),
  ];
  return candidates.some(
    (candidate) =>
      filterValue(candidate) === target || candidate.toLowerCase() === target,
  );
}

export function filterAiSnippets(
  snippets: SnippetSearchRecord[],
  options: { query?: string; filter?: string | null },
): SnippetSearchRecord[] {
  const query = (options.query ?? "").trim().toLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);
  const filter = options.filter?.trim();

  return snippets.filter((snippet) => {
    if (filter && !matchesFilter(snippet, filter)) return false;
    if (terms.length === 0) return true;

    const haystack = [
      snippet.title,
      snippet.description,
      snippet.language,
      formatAiSnippetLanguage(snippet.language),
      ...snippet.frameworks,
      ...snippet.topics,
      ...snippet.topics.map(formatAiSnippetTopic),
      ...(snippet.keywords ?? []),
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}

export { filterValue as toSnippetFilterValue };
