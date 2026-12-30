import { DocsLayout } from "@/components/fuma/fuma-layout";
import { DocsBody, DocsPage } from "@/components/fuma/fuma-page";
import LastModified from "@/components/LastModified";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import { SITE_INFO } from "@/config/seo/site";
import { USER } from "@/config/user";
import BlogPostMetaData from "@/features/blog/components/BlogPostMetaData";
import BlogPostNavigation from "@/features/blog/components/BlogPostNavigation";
import BlogPostTitle from "@/features/blog/components/BlogPostTitle";
import BlogPostAnalytics from "@/features/blog/components/BlogPostAnalytics";
import CampaignBanner from "@/components/CampaignBanner";
import { CHATBOT_BANNER_SLUGS } from "@/config/campaign-banners";
import RelatedLinks from "@/features/ai-snippets/components/RelatedLinks";
import { getAiSnippets } from "@/features/ai-snippets/data/aiSnippetSource";
import { resolveBlogRelatedSnippets } from "@/features/ai-snippets/lib/content-graph";
import {
  getContinueReading,
  getRelatedPosts,
} from "@/features/blog/lib/content-graph";
import RelatedArticles, {
  hubLabelFor,
} from "@/features/blog/components/RelatedArticles";
import { blogSource, getBlogPosts } from "@/features/blog/data/blogSource";
import FeaturedProductsSectionAsync from "@/features/shop/components/FeaturedProductsSectionAsync";
import { ConsultationCTA } from "@/components/mdx/ConsultationCTA";
import type { BlogPostFrontmatter } from "@/features/blog/types/BlogPostFrontmatter";
import type { BlogPostType } from "@/features/blog/types/BlogPostType";
import { getBaseUrl } from "@/lib/helpers";
import { getBlogKeywords } from "@/lib/seo/blog-metadata";
import { getMDXComponents } from "@/mdx-components";
import type { MDXComponents } from "mdx/types";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { BlogPosting, WithContext } from "schema-dts";

// Only pre-render slugs that exist in the repo; anything else 404s
// statically instead of triggering on-demand ISR generation.
export const dynamic = "force-static";
export const dynamicParams = false;

// Fallback only: the last 6 posts hard-code this in frontmatter.
const BLOG_PLACEHOLDER_IMAGE = "/images/logo.png";

export async function generateStaticParams() {
  const posts = getBlogPosts();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

interface BlogPostPageProps {
  params: Promise<{
    slug: string;
  }>;
}

function getPageJsonLd(post: BlogPostType): WithContext<BlogPosting> {
  const canonicalUrl = `${SITE_INFO.url}/blog/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${canonicalUrl}#article`,
    headline: post.title,
    description: post.description,
    image: post.image || BLOG_PLACEHOLDER_IMAGE,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    isPartOf: {
      "@type": "Blog",
      "@id": `${SITE_INFO.url}/blog#blog`,
      name: "Pantaleone Blog",
      url: `${SITE_INFO.url}/blog`,
    },
    datePublished: new Date(post.created).toISOString(),
    dateModified: new Date(post.lastUpdated || post.created).toISOString(),
    articleSection: post.category,
    keywords: getBlogKeywords(post),
    author: {
      "@type": "Person",
      "@id": `${SITE_INFO.url}/#person`,
      name: USER.displayName,
      identifier: USER.username,
      image: USER.avatar,
    },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_INFO.url}/#organization`,
      name: "Pantaleone Digital Services LLC",
      url: SITE_INFO.url,
    },
  };
}

function getBreadcrumbJsonLd(post: BlogPostType) {
  const canonicalUrl = `${SITE_INFO.url}/blog/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_INFO.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_INFO.url}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: canonicalUrl,
      },
    ],
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = blogSource.getPage([slug]);
  if (!post) {
    return notFound();
  }
  const data = post.data as unknown as BlogPostFrontmatter;
  const description = data.description?.trim()
    ? `${data.description.slice(0, 150)}${data.description.length > 150 ? "..." : ""}`
    : "Practical notes on building production AI systems.";
  const imageUrl = data.image?.startsWith("http")
    ? data.image
    : getBaseUrl(data.image || BLOG_PLACEHOLDER_IMAGE);

  const publishedTime = new Date(data.created).toISOString();
  const modifiedTime = new Date(data.lastUpdated || data.created).toISOString();
  const author = data.author || USER.displayName;

  return {
    title: data.title || "Blog Post",
    description,
    keywords: getBlogKeywords(data),
    alternates: {
      canonical: getBaseUrl(`blog/${slug}`),
      types: {
        "text/markdown": getBaseUrl(`blog.mdx/${slug}`),
      },
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: data.title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: data.title,
          type: "image/png",
        },
      ],
      type: "article",
      url: getBaseUrl(`blog/${slug}`),
      publishedTime,
      modifiedTime,
      authors: [author],
      section: data.category,
      tags: data.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: data.title,
      description,
      images: [{ url: imageUrl, alt: data.title }],
    },
    other: {
      "og:logo": "summary_large_image.png",
    },
  };
}

export default async function BlogPost({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const posts = getBlogPosts().sort(
    (a, b) => new Date(b.created).getTime() - new Date(a.created).getTime(),
  );
  const postIndex = posts.findIndex((p) => p.slug === slug);
  const post = posts[postIndex];
  const page = blogSource.getPage([slug]);

  if (!post || !page) {
    return notFound();
  }

  const nextPost = posts[postIndex - 1]; // Newer
  const prevPost = posts[postIndex + 1]; // Older

  const authorImage = post.authorAvatar ?? "";
  const authorName = post.author ?? "Pantaleone.net";
  const date = post.created;
  const category = post.category ?? "General";
  const readTime = post.readingTimeMinutes;

  const MDXContent = post.body as React.FC<{ components: MDXComponents }>;
  const relatedSnippets = resolveBlogRelatedSnippets(post, getAiSnippets());
  const relatedPosts = getRelatedPosts(post, posts, 4);
  const continueReading = getContinueReading(
    post,
    posts,
    relatedPosts.map((related) => related.slug),
  );

  // Remove the body function from the post object to avoid serialization errors
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { body: _body, ...postWithoutBody } = post;

  const prevPostWithoutBody = prevPost
    ? // eslint-disable-next-line @typescript-eslint/no-unused-vars
      (({ body: _b, ...rest }) => rest)(prevPost)
    : undefined;

  const nextPostWithoutBody = nextPost
    ? // eslint-disable-next-line @typescript-eslint/no-unused-vars
      (({ body: _b, ...rest }) => rest)(nextPost)
    : undefined;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getPageJsonLd(post)).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd(post)).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />
      <BlogPostAnalytics
        slug={post.slug}
        title={post.title}
        category={post.category}
        author={post.author}
        created={post.created}
        readingTimeMinutes={post.readingTimeMinutes}
        seo={post.seo}
      />
      <SeparatorHorizontal borderTop={false} short={true} />
      <main className="mx-auto flex flex-col">
        <BlogPostNavigation
          post={postWithoutBody}
          previous={prevPostWithoutBody}
          next={nextPostWithoutBody}
        />
        <SeparatorHorizontal short={true} />
        <Image
          alt={post.title}
          src={post.image || BLOG_PLACEHOLDER_IMAGE}
          width={1000}
          height={500}
          className="h-auto max-h-96 w-full object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 1000px"
          priority
        />
        <SeparatorHorizontal short={true} />
        <BlogPostMetaData
          authorImage={authorImage}
          authorName={authorName}
          date={date}
          category={category}
          readTime={readTime}
        />
        <SeparatorHorizontal short={true} />
        <BlogPostTitle
          title={post.title}
          textStyleClassName="text-2xl font-semibold md:text-3xl"
          gridId="grid-blog-post-heading"
        />
        <SeparatorHorizontal short={true} />
        <div className="mx-auto w-full max-w-5xl">
          <DocsLayout tree={blogSource.pageTree}>
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <DocsPage toc={(page.data as any).toc ?? []}>
              <DocsBody>
                <MDXContent components={getMDXComponents()} />
              </DocsBody>
            </DocsPage>
          </DocsLayout>
          <RelatedArticles
            related={relatedPosts}
            continueReading={continueReading}
            hubLabel={hubLabelFor(slug)}
          />
          <RelatedLinks
            title="Related AI Snippets"
            source={`blog:${post.slug}`}
            items={relatedSnippets.map((snippet) => ({
              title: snippet.title,
              href: `/ai-snippets/${snippet.slug}`,
              description: snippet.description,
              type: "snippet",
            }))}
          />
          <div className="mx-auto w-full max-w-3xl px-6 py-8">
            <ConsultationCTA />
          </div>
          {CHATBOT_BANNER_SLUGS.has(slug) ? (
            <div className="mx-auto w-full max-w-5xl pb-8">
              <CampaignBanner
                bannerId="business-chatbot"
                variant="compact"
                placement={`blog-${slug}`}
              />
            </div>
          ) : null}
        </div>
      </main>
      <SeparatorHorizontal short={true} />
      <LastModified
        lastModified={post.lastUpdated ?? post.created ?? "2026-07-29"}
      />
      <SeparatorHorizontal short={true} />
      <Suspense>
        <FeaturedProductsSectionAsync />
      </Suspense>
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
