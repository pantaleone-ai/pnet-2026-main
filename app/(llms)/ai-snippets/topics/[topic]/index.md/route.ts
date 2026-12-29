import { notFound } from "next/navigation";

import {
  getAiSnippetTopicBySlug,
  getAiSnippetTopics,
} from "@/features/ai-snippets/data/aiSnippetSource";
import {
  formatAiSnippetLanguage,
  formatAiSnippetTopic,
} from "@/features/ai-snippets/lib/labels";
import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getAiSnippetTopics().map((topic) => ({ topic: topic.slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ topic: string }> },
) {
  const { topic: slug } = await params;
  const topic = getAiSnippetTopicBySlug(slug);
  if (!topic) notFound();

  const snippets = topic.snippets
    .map((snippet) => {
      const frameworks = snippet.frameworks.length
        ? snippet.frameworks.join(", ")
        : "None";
      return `### ${snippet.title}

${snippet.description}

- URL: ${CANONICAL_ORIGIN}/ai-snippets/${snippet.slug}
- Markdown: ${CANONICAL_ORIGIN}/ai-snippets.mdx/${snippet.slug}
- Language: ${formatAiSnippetLanguage(snippet.language)}
- Frameworks: ${frameworks}
- Topics: ${snippet.topics.map(formatAiSnippetTopic).join(", ")}`;
    })
    .join("\n\n");

  const content = `# ${topic.name}

> Canonical URL: ${CANONICAL_ORIGIN}/ai-snippets/topics/${topic.slug}
> AI Snippets index: ${CANONICAL_ORIGIN}/ai-snippets
> Full Markdown index: ${CANONICAL_ORIGIN}/ai-snippets.md

${topic.intro}

## Snippets

${snippets}
`;

  return new Response(content, {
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
