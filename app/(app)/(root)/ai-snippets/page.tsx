import HeadingTitle from "@/components/HeadingTitle";
import LinkWrapper from "@/components/LinkWrapper";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import HEAD from "@/config/seo/head";
import AiSnippetsAnalytics from "@/features/ai-snippets/components/AiSnippetsAnalytics";
import AiSnippetsExplorer from "@/features/ai-snippets/components/AiSnippetsExplorer";
import CrossDiscoveryTile from "@/features/ai-snippets/components/CrossDiscoveryTile";
import {
  getAiSnippetTopics,
  getAiSnippets,
} from "@/features/ai-snippets/data/aiSnippetSource";
import { getAiSnippetListJsonLd } from "@/features/ai-snippets/lib/seo";
import type { SnippetSearchRecord } from "@/features/ai-snippets/lib/search";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import type { HeadType } from "@/types";
import type { Metadata } from "next";

export const dynamic = "force-static";

const PAGE = "AI Snippets";
const page = HEAD.find((item: HeadType) => item.page === PAGE) as HeadType;

export const metadata: Metadata = getPageMetadata(page);

export default function AiSnippetsPage() {
  const snippets = getAiSnippets();
  const topics = getAiSnippetTopics();

  const searchRecords: SnippetSearchRecord[] = snippets.map((snippet) => ({
    slug: snippet.slug,
    title: snippet.title,
    description: snippet.description,
    language: snippet.language,
    frameworks: snippet.frameworks,
    topics: snippet.topics,
    keywords: snippet.keywords,
    difficulty: snippet.difficulty,
    date: snippet.date,
    updatedAt: snippet.updatedAt,
    featured: snippet.featured,
    readingTimeMinutes: snippet.readingTimeMinutes,
  }));

  const jsonLd = getAiSnippetListJsonLd(searchRecords);

  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <AiSnippetsAnalytics type="index" />
      <HeadingTitle
        title="AI Snippets"
        textStyleClassName="text-2xl font-bold sm:text-3xl"
        as="h1"
      />
      <p className="mx-auto max-w-2xl px-6 pt-6 text-center text-lg/8 text-foreground/80">
        Short, reusable code examples and engineering patterns. Copy the
        implementation, adapt the boundary conditions, and skip the setup.
      </p>
      <SeparatorHorizontal short={true} />
      <div className="mx-auto w-full max-w-5xl px-6">
        <CrossDiscoveryTile
          title="Want the bigger picture?"
          description="Explore the Blog for deeper technical articles, architecture decisions, implementation guides and research."
          href="/blog"
          linkLabel="Explore the Blog"
          eventName="ai_snippets_to_blog_tile_clicked"
          location="ai-snippets-index"
        />
      </div>
      {topics.length > 0 ? (
        <nav
          aria-label="AI Snippet topics"
          className="mx-auto mt-6 w-full max-w-5xl px-6 text-left"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Topics
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {topics.map((topic) => (
              <li key={topic.slug}>
                <LinkWrapper
                  href={`/ai-snippets/topics/${topic.slug}`}
                  className="inline-flex rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:bg-accent hover:text-foreground hover:underline"
                >
                  {topic.name}
                </LinkWrapper>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <SeparatorHorizontal short={true} />
      <AiSnippetsExplorer snippets={searchRecords} />
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
