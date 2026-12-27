import type { AiSnippetType } from "../types/AiSnippetType";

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

const LANGUAGE_LABELS: Record<string, string> = {
  typescript: "TypeScript",
  javascript: "JavaScript",
  python: "Python",
  sql: "SQL",
  json: "JSON",
  bash: "Bash",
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

function languageLabel(language: string): string {
  return (
    LANGUAGE_LABELS[language.toLowerCase()] ??
    language.charAt(0).toUpperCase() + language.slice(1)
  );
}

function filterValue(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function getSnippetFilterOptions(
  snippets: SnippetSearchRecord[],
): SnippetFilterOption[] {
  const labels = new Set<string>();
  for (const snippet of snippets) {
    labels.add(languageLabel(snippet.language));
    for (const framework of snippet.frameworks) labels.add(framework);
    for (const topic of snippet.topics) {
      const topicLabel =
        {
          "ai-engineering": "AI Engineering",
          nextjs: "Next.js",
          "data-engineering": "Data Engineering",
          "developer-tooling": "Developer Tooling",
        }[topic] ?? topic.charAt(0).toUpperCase() + topic.slice(1);
      labels.add(topicLabel);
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
    languageLabel(snippet.language),
    snippet.language,
    ...snippet.frameworks,
    ...snippet.topics,
    ...(snippet.topics.includes("ai-engineering") ? ["AI Engineering"] : []),
    ...(snippet.topics.includes("nextjs") ? ["Next.js"] : []),
    ...(snippet.topics.includes("data-engineering")
      ? ["Data Engineering"]
      : []),
    ...(snippet.topics.includes("developer-tooling")
      ? ["Developer Tooling"]
      : []),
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
      languageLabel(snippet.language),
      ...snippet.frameworks,
      ...snippet.topics,
      ...(snippet.keywords ?? []),
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}

export { filterValue as toSnippetFilterValue };
