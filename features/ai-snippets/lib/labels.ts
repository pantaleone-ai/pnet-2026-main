import { AI_SNIPPET_TOPICS } from "@/config/aiSnippets";

const LANGUAGE_LABELS: Record<string, string> = {
  typescript: "TypeScript",
  javascript: "JavaScript",
  python: "Python",
  sql: "SQL",
  json: "JSON",
  bash: "Bash",
};

const TOPIC_LABELS = new Map<string, string>(
  AI_SNIPPET_TOPICS.map((topic) => [topic.slug, topic.name]),
);

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatAiSnippetLanguage(language: string): string {
  return (
    LANGUAGE_LABELS[language.toLowerCase()] ?? titleCase(language.toLowerCase())
  );
}

export function formatAiSnippetTopic(topic: string): string {
  return TOPIC_LABELS.get(topic) ?? titleCase(topic.replace(/-/g, " "));
}

export function formatAiSnippetDifficulty(difficulty: string): string {
  return titleCase(difficulty.toLowerCase());
}
