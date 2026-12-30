import { SITE_INFO } from "@/config/seo/site";
import { siteConfig } from "@/config/site";
import { USER } from "@/config/user";
import { getBaseUrl } from "@/lib/helpers";
import type { Metadata } from "next";
import type {
  BreadcrumbList,
  CollectionPage,
  ItemList,
  TechArticle,
  WithContext,
} from "schema-dts";

import type { AiSnippetType } from "../types/AiSnippetType";

type TopicSeoInput = {
  slug: string;
  name: string;
  description: string;
};

type SnippetSeoInput = Pick<
  AiSnippetType,
  | "slug"
  | "title"
  | "description"
  | "date"
  | "updatedAt"
  | "language"
  | "frameworks"
  | "topics"
  | "difficulty"
  | "keywords"
  | "seo"
  | "image"
  | "imageAlt"
  | "author"
  | "testedVersions"
>;

export function getAiSnippetCanonicalUrl(slug: string): string {
  return `${SITE_INFO.url}/ai-snippets/${slug}`;
}

export function getAiSnippetTopicCanonicalUrl(slug: string): string {
  return `${SITE_INFO.url}/ai-snippets/topics/${slug}`;
}

function getSnippetImage(snippet: SnippetSeoInput): {
  url: string;
  alt: string;
} {
  if (!snippet.image) {
    return { url: siteConfig.ogImage, alt: snippet.title };
  }
  return {
    url: snippet.image.startsWith("http")
      ? snippet.image
      : getBaseUrl(snippet.image),
    alt: snippet.imageAlt ?? snippet.title,
  };
}

export function getAiSnippetMetadata(snippet: SnippetSeoInput): Metadata {
  const description = snippet.description.trim().slice(0, 160);
  const canonical = getAiSnippetCanonicalUrl(snippet.slug);
  const image = getSnippetImage(snippet);
  const keywords =
    snippet.keywords?.join(", ") ||
    snippet.seo?.join(", ") ||
    [snippet.language, ...snippet.frameworks, ...snippet.topics].join(", ");

  return {
    title: snippet.title,
    description,
    keywords,
    alternates: {
      canonical: getBaseUrl(`ai-snippets/${snippet.slug}`),
      types: {
        "text/markdown": getBaseUrl(`ai-snippets.mdx/${snippet.slug}`),
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: snippet.title,
      description,
      images: [
        {
          url: image.url,
          width: 1200,
          height: 630,
          alt: image.alt,
          type: "image/png",
        },
      ],
      type: "article",
      url: canonical,
      siteName: siteConfig.shortName,
      publishedTime: new Date(snippet.date).toISOString(),
      modifiedTime: new Date(snippet.updatedAt ?? snippet.date).toISOString(),
      authors: [snippet.author],
    },
    twitter: {
      card: "summary_large_image",
      title: snippet.title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
    other: {
      "og:logo": "summary_large_image.png",
    },
  };
}

export function getAiSnippetTopicMetadata(topic: TopicSeoInput): Metadata {
  const title = `${topic.name} AI Snippets`;
  const canonical = getAiSnippetTopicCanonicalUrl(topic.slug);
  return {
    title,
    description: topic.description.slice(0, 160),
    alternates: {
      canonical: getBaseUrl(`ai-snippets/topics/${topic.slug}`),
      types: {
        "text/markdown": getBaseUrl(
          `ai-snippets/topics/${topic.slug}/index.md`,
        ),
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description: topic.description.slice(0, 160),
      images: [
        {
          url: siteConfig.ogImage,
          width: 1200,
          height: 630,
          alt: title,
          type: "image/png",
        },
      ],
      type: "website",
      url: canonical,
      siteName: siteConfig.shortName,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: topic.description.slice(0, 160),
      images: [{ url: siteConfig.ogImage, alt: title }],
    },
    other: {
      "og:logo": "summary_large_image.png",
    },
  };
}

export function getAiSnippetJsonLd(
  snippet: SnippetSeoInput,
): WithContext<TechArticle> {
  const canonicalUrl = getAiSnippetCanonicalUrl(snippet.slug);
  const image = getSnippetImage(snippet);
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${canonicalUrl}#article`,
    headline: snippet.title,
    description: snippet.description,
    image: image.url,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    isPartOf: {
      "@type": "CollectionPage",
      "@id": `${SITE_INFO.url}/ai-snippets#collection`,
      name: "AI Snippets",
      url: `${SITE_INFO.url}/ai-snippets`,
    },
    datePublished: new Date(snippet.date).toISOString(),
    dateModified: new Date(snippet.updatedAt ?? snippet.date).toISOString(),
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
    keywords:
      snippet.keywords?.join(", ") || snippet.seo?.join(", ") || undefined,
    proficiencyLevel: snippet.difficulty,
    dependencies: snippet.testedVersions?.join(", "),
  };
}

export function getAiSnippetBreadcrumbJsonLd(
  snippet: Pick<SnippetSeoInput, "slug" | "title">,
): WithContext<BreadcrumbList> {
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
        name: "AI Snippets",
        item: `${SITE_INFO.url}/ai-snippets`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: snippet.title,
        item: getAiSnippetCanonicalUrl(snippet.slug),
      },
    ],
  };
}

export function getAiSnippetListJsonLd(
  snippets: Array<Pick<SnippetSeoInput, "slug" | "title">>,
): WithContext<ItemList> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "AI Snippets",
    description:
      "Short, reusable code examples and engineering patterns for TypeScript, Python, SQL, Cloudflare, Next.js, and AI systems.",
    url: `${SITE_INFO.url}/ai-snippets`,
    numberOfItems: snippets.length,
    itemListElement: snippets.map((snippet, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: getAiSnippetCanonicalUrl(snippet.slug),
      name: snippet.title,
    })),
  };
}

export function getAiSnippetTopicJsonLd(
  topic: TopicSeoInput,
  snippets: Array<Pick<SnippetSeoInput, "slug" | "title">>,
): WithContext<CollectionPage> {
  const canonicalUrl = getAiSnippetTopicCanonicalUrl(topic.slug);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#collection`,
    name: `${topic.name} AI Snippets`,
    description: topic.description,
    url: canonicalUrl,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: snippets.length,
      itemListElement: snippets.map((snippet, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: getAiSnippetCanonicalUrl(snippet.slug),
        name: snippet.title,
      })),
    },
  };
}

export function getAiSnippetTopicBreadcrumbJsonLd(
  topic: TopicSeoInput,
): WithContext<BreadcrumbList> {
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
        name: "AI Snippets",
        item: `${SITE_INFO.url}/ai-snippets`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: topic.name,
        item: getAiSnippetTopicCanonicalUrl(topic.slug),
      },
    ],
  };
}
