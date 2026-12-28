import { DocsLayout } from "@/components/fuma/fuma-layout";
import { DocsBody, DocsPage } from "@/components/fuma/fuma-page";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import AiSnippetSourceLink from "@/features/ai-snippets/components/AiSnippetSourceLink";
import AiSnippetsAnalytics from "@/features/ai-snippets/components/AiSnippetsAnalytics";
import RelatedLinks from "@/features/ai-snippets/components/RelatedLinks";
import SnippetBreadcrumbs from "@/features/ai-snippets/components/SnippetBreadcrumbs";
import SnippetProductsSection from "@/features/ai-snippets/components/SnippetProductsSection";
import {
  aiSnippetSource,
  getAiSnippetBySlug,
  getAiSnippetPageTree,
  getAiSnippets,
} from "@/features/ai-snippets/data/aiSnippetSource";
import {
  resolveRelatedBlog,
  resolveRelatedBlueprints,
  resolveRelatedSnippets,
} from "@/features/ai-snippets/lib/content-graph";
import {
  formatAiSnippetDifficulty,
  formatAiSnippetLanguage,
  formatAiSnippetTopic,
} from "@/features/ai-snippets/lib/labels";
import {
  getAiSnippetBreadcrumbJsonLd,
  getAiSnippetJsonLd,
  getAiSnippetMetadata,
} from "@/features/ai-snippets/lib/seo";
import BlogPostNavigation from "@/features/blog/components/BlogPostNavigation";
import BlogPostTitle from "@/features/blog/components/BlogPostTitle";
import { getBlogPosts } from "@/features/blog/data/blogSource";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import { formatDate } from "@/lib/helpers";
import { getMDXComponents } from "@/mdx-components";
import type { MDXComponents } from "mdx/types";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getAiSnippets().map((snippet) => ({ slug: snippet.slug }));
}

interface SnippetPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: SnippetPageProps): Promise<Metadata> {
  const { slug } = await params;
  const snippet = getAiSnippetBySlug(slug);
  if (!snippet) return notFound();
  return getAiSnippetMetadata(snippet);
}

export default async function AiSnippetPage({ params }: SnippetPageProps) {
  const { slug } = await params;
  const snippet = getAiSnippetBySlug(slug);
  if (!snippet) notFound();

  const allSnippets = getAiSnippets();
  const snippetIndex = allSnippets.findIndex(
    (item) => item.slug === snippet.slug,
  );
  const newerSnippet = allSnippets[snippetIndex - 1];
  const olderSnippet = allSnippets[snippetIndex + 1];
  const blogPosts = getBlogPosts();
  const blueprints = getBlueprints();
  const relatedSnippets = resolveRelatedSnippets(snippet, allSnippets);
  const relatedBlog = resolveRelatedBlog(snippet, blogPosts);
  const relatedBlueprints = resolveRelatedBlueprints(snippet, blueprints);

  const sourcePage = aiSnippetSource.getPage([slug]);
  const MDXContent = snippet.body as React.FC<{ components: MDXComponents }>;
  const labels = [
    ...new Set([
      formatAiSnippetLanguage(snippet.language),
      formatAiSnippetDifficulty(snippet.difficulty),
      ...snippet.frameworks,
      ...snippet.topics.map(formatAiSnippetTopic),
    ]),
  ];
  const toNavigationItem = (item: typeof snippet) => ({
    slug: item.slug,
    title: item.title,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getAiSnippetJsonLd(snippet)).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getAiSnippetBreadcrumbJsonLd(snippet)).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />
      <AiSnippetsAnalytics
        type="snippet"
        slug={snippet.slug}
        title={snippet.title}
        language={snippet.language}
        topics={snippet.topics}
      />
      <SeparatorHorizontal borderTop={false} short={true} />
      <main className="mx-auto flex w-full flex-col">
        <BlogPostNavigation
          post={toNavigationItem(snippet)}
          previous={olderSnippet ? toNavigationItem(olderSnippet) : undefined}
          next={newerSnippet ? toNavigationItem(newerSnippet) : undefined}
          basePath="/ai-snippets"
        />
        <SeparatorHorizontal short={true} />
        <SnippetBreadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "AI Snippets", href: "/ai-snippets" },
            { label: snippet.title },
          ]}
        />
        <div className="mx-auto w-full max-w-5xl px-6 pt-4 text-left">
          <div className="flex flex-wrap items-center gap-2">
            {labels.map((label) => (
              <span
                key={label}
                className="rounded-md border border-border/70 px-2 py-0.5 font-mono text-xs text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>
          <div className="mt-4">
            <BlogPostTitle
              title={snippet.title}
              textStyleClassName="text-2xl font-semibold tracking-tight md:text-3xl"
              gridId="grid-ai-snippet-heading"
            />
          </div>
          <p className="mt-2 max-w-3xl text-base leading-7 text-foreground/80">
            {snippet.description}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>{snippet.author}</span>
            <span aria-hidden="true">·</span>
            <span>
              Published{" "}
              <time dateTime={snippet.date}>{formatDate(snippet.date)}</time>
            </span>
            {snippet.updatedAt && snippet.updatedAt !== snippet.date ? (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Updated{" "}
                  <time dateTime={snippet.updatedAt}>
                    {formatDate(snippet.updatedAt)}
                  </time>
                </span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{snippet.readingTimeMinutes} min read</span>
          </div>
          {snippet.testedVersions?.length ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Tested with: {snippet.testedVersions.join(" · ")}
            </p>
          ) : null}
          {snippet.source?.url ? (
            <div className="mt-4">
              <AiSnippetSourceLink
                href={snippet.source.url}
                label={snippet.source.label ?? "View source on GitHub"}
                slug={snippet.slug}
              />
            </div>
          ) : null}
        </div>
        <SeparatorHorizontal short={true} />
        <div className="mx-auto w-full max-w-5xl">
          <DocsLayout tree={getAiSnippetPageTree()}>
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <DocsPage toc={(sourcePage?.data as any)?.toc ?? []}>
              <DocsBody>
                <div className="ai-snippet-content">
                  <MDXContent components={getMDXComponents()} />
                </div>
              </DocsBody>
            </DocsPage>
          </DocsLayout>
        </div>
      </main>
      <RelatedLinks
        title="Related snippets"
        source={`snippet:${snippet.slug}`}
        items={relatedSnippets.map((item) => ({
          title: item.title,
          href: `/ai-snippets/${item.slug}`,
          description: item.description,
          type: "snippet",
        }))}
      />
      <RelatedLinks
        title="Related articles"
        source={`snippet:${snippet.slug}`}
        items={relatedBlog.map((item) => ({
          title: item.title,
          href: `/blog/${item.slug}`,
          description: item.description,
          type: "blog",
        }))}
      />
      <RelatedLinks
        title="Related blueprints"
        source={`snippet:${snippet.slug}`}
        items={relatedBlueprints.map((item) => ({
          title: item.title,
          href: `/ai-blueprints/${item.slug}`,
          description: item.description,
          type: "blueprint",
        }))}
      />
      <SeparatorHorizontal short={true} />
      <SnippetProductsSection snippet={snippet} />
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
