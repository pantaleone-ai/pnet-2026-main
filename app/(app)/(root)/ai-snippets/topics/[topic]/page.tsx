import HeadingTitle from "@/components/HeadingTitle";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import AiSnippetCard from "@/features/ai-snippets/components/AiSnippetCard";
import RelatedLinks from "@/features/ai-snippets/components/RelatedLinks";
import SnippetBreadcrumbs from "@/features/ai-snippets/components/SnippetBreadcrumbs";
import {
  getAiSnippetTopicBySlug,
  getAiSnippetTopics,
} from "@/features/ai-snippets/data/aiSnippetSource";
import {
  getAiSnippetTopicBreadcrumbJsonLd,
  getAiSnippetTopicJsonLd,
  getAiSnippetTopicMetadata,
} from "@/features/ai-snippets/lib/seo";
import type { SnippetSearchRecord } from "@/features/ai-snippets/lib/search";
import { getBlogPosts } from "@/features/blog/data/blogSource";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getAiSnippetTopics().map((topic) => ({ topic: topic.slug }));
}

interface TopicPageProps {
  params: Promise<{ topic: string }>;
}

export async function generateMetadata({
  params,
}: TopicPageProps): Promise<Metadata> {
  const { topic: slug } = await params;
  const topic = getAiSnippetTopicBySlug(slug);
  if (!topic) return notFound();
  return getAiSnippetTopicMetadata(topic);
}

export default async function AiSnippetTopicPage({ params }: TopicPageProps) {
  const { topic: slug } = await params;
  const topic = getAiSnippetTopicBySlug(slug);
  if (!topic) notFound();

  const posts = getBlogPosts();
  const blueprints = getBlueprints();
  const blogSlugs = new Set(
    topic.snippets.flatMap((snippet) => snippet.related.blog),
  );
  const blueprintSlugs = new Set(
    topic.snippets.flatMap((snippet) => snippet.related.blueprints),
  );
  const relatedBlog = posts.filter((post) => blogSlugs.has(post.slug));
  const relatedBlueprints = blueprints.filter((item) =>
    blueprintSlugs.has(item.slug),
  );

  const records: SnippetSearchRecord[] = topic.snippets.map((snippet) => ({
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

  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getAiSnippetTopicJsonLd(topic, topic.snippets),
          ).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getAiSnippetTopicBreadcrumbJsonLd(topic),
          ).replace(/</g, "\\u003c"),
        }}
      />
      <SnippetBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "AI Snippets", href: "/ai-snippets" },
          { label: topic.name },
        ]}
        className="pt-6"
      />
      <SeparatorHorizontal short={true} />
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        AI Snippets topic
      </p>
      <HeadingTitle
        title={topic.name}
        textStyleClassName="text-2xl font-bold sm:text-3xl"
        as="h1"
      />
      <p className="mx-auto max-w-2xl px-6 pt-6 text-center text-base leading-7 text-foreground/80">
        {topic.intro}
      </p>
      <p className="mx-auto mt-3 max-w-2xl px-6 text-center text-sm text-muted-foreground">
        {topic.snippets.length}{" "}
        {topic.snippets.length === 1 ? "snippet" : "snippets"} in this
        collection.
      </p>
      <SeparatorHorizontal short={true} />
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 px-6 md:grid-cols-2">
        {records.map((snippet) => (
          <AiSnippetCard key={snippet.slug} snippet={snippet} />
        ))}
      </div>
      <RelatedLinks
        title="Related articles"
        source={`topic:${topic.slug}`}
        items={relatedBlog.map((post) => ({
          title: post.title,
          href: `/blog/${post.slug}`,
          description: post.description,
          type: "blog",
        }))}
      />
      <RelatedLinks
        title="Related blueprints"
        source={`topic:${topic.slug}`}
        items={relatedBlueprints.map((item) => ({
          title: item.title,
          href: `/ai-blueprints/${item.slug}`,
          description: item.description,
          type: "blueprint",
        }))}
      />
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
