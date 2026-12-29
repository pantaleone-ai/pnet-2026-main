import {
  getAiSnippetTopics,
  getAiSnippets,
} from "@/features/ai-snippets/data/aiSnippetSource";
import {
  formatAiSnippetLanguage,
  formatAiSnippetTopic,
} from "@/features/ai-snippets/lib/labels";
import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

function buildContent(): string {
  const topics = getAiSnippetTopics();
  const snippets = getAiSnippets();

  const topicLines = topics
    .map(
      (topic) =>
        `- [${topic.name}](${CANONICAL_ORIGIN}/ai-snippets/topics/${topic.slug}): ${topic.description}\n  Markdown: ${CANONICAL_ORIGIN}/ai-snippets/topics/${topic.slug}/index.md`,
    )
    .join("\n");

  const snippetSections = snippets
    .map((snippet) => {
      const updated =
        snippet.updatedAt && snippet.updatedAt !== snippet.date
          ? `; Updated: ${snippet.updatedAt}`
          : "";
      const frameworks = snippet.frameworks.length
        ? snippet.frameworks.join(", ")
        : "None";
      const topicsList = snippet.topics.map(formatAiSnippetTopic).join(", ");
      return `### ${snippet.title}

${snippet.description}

- URL: ${CANONICAL_ORIGIN}/ai-snippets/${snippet.slug}
- Markdown: ${CANONICAL_ORIGIN}/ai-snippets.mdx/${snippet.slug}
- Language: ${formatAiSnippetLanguage(snippet.language)}
- Frameworks: ${frameworks}
- Topics: ${topicsList}
- Difficulty: ${snippet.difficulty}
- Published: ${snippet.date}${updated}`;
    })
    .join("\n\n");

  return `# AI Snippets

> Canonical URL: ${CANONICAL_ORIGIN}/ai-snippets
> Machine-readable index: ${CANONICAL_ORIGIN}/ai-snippets/index.json
> RSS: ${CANONICAL_ORIGIN}/ai-snippets/feed.xml

Short, reusable code examples and engineering patterns for TypeScript, Python, SQL, Cloudflare Workers, Next.js, automation, and AI systems.

## Topics

${topicLines}

## Snippets

${snippetSections}
`;
}

export const dynamic = "force-static";

export async function GET() {
  return new Response(buildContent(), {
    headers: {
      "Content-Type": "text/markdown;charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000",
      "Vercel-CDN-Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
    },
  });
}
