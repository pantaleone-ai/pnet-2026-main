import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import matter from "gray-matter";
import { describe, expect, it } from "vitest";

import NAVIGATION_LINKS from "@/config/navigationLinks";
import { aiSnippetSchema } from "@/config/schemas/base-schemas";
import {
  resolveBlogRelatedSnippets,
  validateAiSnippetContent,
} from "@/features/ai-snippets/lib/content-graph";
import {
  buildAiSnippetSitemapEntries,
  buildAiSnippetsFeed,
  buildAiSnippetsIndexPayload,
  type DiscoverySnippet,
} from "@/features/ai-snippets/lib/discovery";
import {
  formatAiSnippetDifficulty,
  formatAiSnippetLanguage,
  formatAiSnippetTopic,
} from "@/features/ai-snippets/lib/labels";
import {
  getRelevantProductsForSnippet,
  type SnippetProductCandidate,
} from "@/features/ai-snippets/lib/relevant-products";
import {
  filterAiSnippets,
  getSnippetFilterOptions,
  type SnippetSearchRecord,
} from "@/features/ai-snippets/lib/search";
import {
  getAiSnippetBreadcrumbJsonLd,
  getAiSnippetJsonLd,
  getAiSnippetListJsonLd,
  getAiSnippetMetadata,
  getAiSnippetTopicJsonLd,
  getAiSnippetTopicMetadata,
} from "@/features/ai-snippets/lib/seo";
import robots from "@/app/robots";

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

type ParsedSnippet = {
  slug: string;
  data: ReturnType<typeof aiSnippetSchema.parse>;
  content: string;
  raw: string;
};

function parseSnippetFiles(): ParsedSnippet[] {
  const dir = join(ROOT, "features/ai-snippets/content");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".mdx"))
    .sort()
    .map((file) => {
      const raw = readFileSync(join(dir, file), "utf8");
      const parsed = matter(raw);
      return {
        slug: file.replace(/\.mdx$/, ""),
        data: aiSnippetSchema.parse(parsed.data),
        content: parsed.content,
        raw,
      };
    });
}

const allParsed = parseSnippetFiles();
const publishedParsed = allParsed.filter(
  (snippet) => snippet.data.status === "published",
);

function toDiscovery(snippet: ParsedSnippet): DiscoverySnippet {
  return {
    slug: snippet.slug,
    title: snippet.data.title,
    description: snippet.data.description,
    date: snippet.data.date,
    updatedAt: snippet.data.updatedAt,
    author: snippet.data.author,
    language: snippet.data.language,
    frameworks: snippet.data.frameworks ?? [],
    topics: snippet.data.topics,
    difficulty: snippet.data.difficulty,
    source: snippet.data.source,
  };
}

function toSearchRecord(snippet: ParsedSnippet): SnippetSearchRecord {
  return {
    slug: snippet.slug,
    title: snippet.data.title,
    description: snippet.data.description,
    language: snippet.data.language,
    frameworks: snippet.data.frameworks ?? [],
    topics: snippet.data.topics,
    keywords: snippet.data.keywords,
    difficulty: snippet.data.difficulty,
    date: snippet.data.date,
    updatedAt: snippet.data.updatedAt,
    featured: snippet.data.featured,
    readingTimeMinutes: 1,
  };
}

function toSeoInput(snippet: ParsedSnippet) {
  return {
    slug: snippet.slug,
    title: snippet.data.title,
    description: snippet.data.description,
    date: snippet.data.date,
    updatedAt: snippet.data.updatedAt,
    language: snippet.data.language,
    frameworks: snippet.data.frameworks ?? [],
    topics: snippet.data.topics,
    difficulty: snippet.data.difficulty,
    keywords: snippet.data.keywords,
    seo: snippet.data.seo,
    image: snippet.data.image,
    imageAlt: snippet.data.imageAlt,
    author: snippet.data.author,
    testedVersions: snippet.data.testedVersions,
  };
}

function frontmatterForDir(dir: string) {
  const fullDir = join(ROOT, dir);
  return readdirSync(fullDir)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => ({
      slug: file.replace(/\.mdx$/, ""),
      data: matter(readFileSync(join(fullDir, file), "utf8")).data as {
        relatedSnippets?: string[];
        relatedBlog?: string[];
      },
    }));
}

describe("AI Snippets frontmatter schema", () => {
  const base = {
    title: "Test snippet",
    description: "A short technical description.",
    date: "2026-12-27",
    language: "typescript",
    topics: ["cloudflare"],
  };

  it("accepts valid frontmatter and applies defaults", () => {
    const parsed = aiSnippetSchema.parse(base);
    expect(parsed.status).toBe("published");
    expect(parsed.author).toBe("Matt Pantaleone");
    expect(parsed.difficulty).toBe("intermediate");
    expect(parsed.featured).toBe(false);
  });

  it("accepts draft status", () => {
    expect(aiSnippetSchema.parse({ ...base, status: "draft" }).status).toBe(
      "draft",
    );
  });

  it("rejects missing metadata, invalid dates, empty topics, and unknown status", () => {
    expect(() => aiSnippetSchema.parse({ ...base, title: "" })).toThrow();
    expect(() => aiSnippetSchema.parse({ ...base, description: "" })).toThrow();
    expect(() =>
      aiSnippetSchema.parse({ ...base, date: "27-12-2026" }),
    ).toThrow();
    expect(() => aiSnippetSchema.parse({ ...base, topics: [] })).toThrow();
    expect(() => aiSnippetSchema.parse({ ...base, language: "" })).toThrow();
    expect(() =>
      aiSnippetSchema.parse({ ...base, status: "archived" }),
    ).toThrow();
  });
});

describe("AI Snippets content validation", () => {
  it("validates every content file and excludes drafts from the published set", () => {
    expect(allParsed.length).toBeGreaterThanOrEqual(7);
    expect(
      allParsed.find((snippet) => snippet.slug === "d1-batch-insert")?.data
        .status,
    ).toBe("draft");
    expect(
      publishedParsed.some((snippet) => snippet.slug === "d1-batch-insert"),
    ).toBe(false);
    expect(publishedParsed.length).toBeGreaterThanOrEqual(6);
    expect(new Set(publishedParsed.map((snippet) => snippet.slug)).size).toBe(
      publishedParsed.length,
    );
  });

  it("requires metadata on every published snippet", () => {
    for (const snippet of publishedParsed) {
      expect(snippet.data.title.length).toBeGreaterThan(0);
      expect(snippet.data.description.length).toBeGreaterThan(0);
      expect(snippet.data.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(snippet.data.language.length).toBeGreaterThan(0);
      expect(snippet.data.topics.length).toBeGreaterThan(0);
      expect(snippet.data.author.length).toBeGreaterThan(0);
      expect(snippet.content.trim().length).toBeGreaterThan(20);
    }
  });

  it("keeps the explicit relationship graph valid across snippets, blogs, and blueprints", () => {
    const errors = validateAiSnippetContent({
      snippets: publishedParsed.map((snippet) => ({
        slug: snippet.slug,
        related: {
          blog: snippet.data.related?.blog ?? [],
          snippets: snippet.data.related?.snippets ?? [],
          blueprints: snippet.data.related?.blueprints ?? [],
        },
        topics: snippet.data.topics,
      })),
      blog: frontmatterForDir("features/blog/content").map((post) => ({
        slug: post.slug,
        relatedSnippets: post.data.relatedSnippets,
      })),
      blueprints: frontmatterForDir("features/blueprints/content").map(
        (blueprint) => ({
          slug: blueprint.slug,
          relatedBlog: blueprint.data.relatedBlog,
          relatedSnippets: blueprint.data.relatedSnippets,
        }),
      ),
    });
    expect(errors).toEqual([]);
  });

  it("reports broken references, unknown topics, and duplicate slugs", () => {
    const errors = validateAiSnippetContent({
      snippets: [
        {
          slug: "one",
          related: {
            blog: ["missing-post"],
            snippets: ["missing-snippet"],
            blueprints: ["missing-blueprint"],
          },
          topics: ["unknown-topic"],
        },
        {
          slug: "one",
          related: { blog: [], snippets: [], blueprints: [] },
          topics: ["cloudflare"],
        },
      ],
      blog: [{ slug: "post", relatedSnippets: ["missing-snippet"] }],
      blueprints: [
        {
          slug: "blueprint",
          relatedBlog: ["missing-post"],
          relatedSnippets: ["missing-snippet"],
        },
      ],
    });
    const joined = errors.join("\n");
    expect(joined).toContain("Duplicate AI snippet slug: one");
    expect(joined).toContain("missing blog post: missing-post");
    expect(joined).toContain("missing snippet: missing-snippet");
    expect(joined).toContain("missing blueprint: missing-blueprint");
    expect(joined).toContain("unknown topic: unknown-topic");
    expect(joined).toContain("Blog post post references missing snippet");
    expect(joined).toContain(
      "Blueprint blueprint references missing blog post",
    );
  });

  it("excludes drafts at the data source and static route layer", () => {
    const source = read("features/ai-snippets/data/aiSnippetSource.ts");
    expect(source).toContain('data.status !== "published"');
    expect(source).toContain("return null");
    expect(source).toContain("validateAiSnippetContent");
    expect(read("app/(app)/(root)/ai-snippets/[slug]/page.tsx")).toContain(
      "getAiSnippets()",
    );
    expect(read("app/(app)/(root)/ai-snippets/[slug]/page.tsx")).toContain(
      "dynamicParams = false",
    );
    expect(read("app/(app)/(root)/ai-snippets/[slug]/page.tsx")).toContain(
      "getAiSnippetPageTree()",
    );
    expect(read("features/ai-snippets/data/aiSnippetSource.ts")).toContain(
      "publishedUrls.has(node.url)",
    );
  });

  it("has a curated topic collection for every seeded topic", () => {
    const topicSlugs = new Set(
      publishedParsed.flatMap((snippet) => snippet.data.topics),
    );
    expect([...topicSlugs].sort()).toEqual(
      expect.arrayContaining([
        "ai-engineering",
        "automation",
        "cloudflare",
        "data-engineering",
        "developer-tooling",
        "nextjs",
      ]),
    );
  });
});

describe("AI Snippets search and filters", () => {
  const records = publishedParsed.map(toSearchRecord);

  it("formats language, topic, and difficulty labels consistently", () => {
    expect(formatAiSnippetLanguage("typescript")).toBe("TypeScript");
    expect(formatAiSnippetTopic("ai-engineering")).toBe("AI Engineering");
    expect(formatAiSnippetTopic("nextjs")).toBe("Next.js");
    expect(formatAiSnippetTopic("data-engineering")).toBe("Data Engineering");
    expect(formatAiSnippetDifficulty("intermediate")).toBe("Intermediate");
  });

  it("derives technology filters from content", () => {
    const labels = getSnippetFilterOptions(records).map(
      (option) => option.label,
    );
    expect(labels).toEqual(
      expect.arrayContaining([
        "TypeScript",
        "Python",
        "SQL",
        "JSON",
        "Bash",
        "Cloudflare",
        "Next.js",
        "AI Engineering",
        "Automation",
      ]),
    );
  });

  it("matches title, description, language, framework, topic, and keywords", () => {
    expect(
      filterAiSnippets(records, { query: "upsert d1" }).map((s) => s.slug),
    ).toContain("cloudflare-d1-upsert");
    expect(
      filterAiSnippets(records, { query: "python" }).map((s) => s.slug),
    ).toContain("rag-chunk-text");
    expect(
      filterAiSnippets(records, { query: "n8n webhook" }).map((s) => s.slug),
    ).toContain("n8n-webhook-verify");
    expect(
      filterAiSnippets(records, { query: "workers limits" }).map((s) => s.slug),
    ).toContain("json-wrangler-cpu-limit");
    expect(filterAiSnippets(records, { query: "not-a-real-topic" })).toEqual(
      [],
    );
  });

  it("filters by language, framework, and topic", () => {
    expect(
      filterAiSnippets(records, { filter: "python" }).map((s) => s.slug),
    ).toEqual(["rag-chunk-text"]);
    expect(
      filterAiSnippets(records, { filter: "next-js" }).map((s) => s.slug),
    ).toContain("nextjs-static-route-metadata");
    expect(
      filterAiSnippets(records, { filter: "cloudflare" }).map((s) => s.slug),
    ).toEqual(
      expect.arrayContaining([
        "cloudflare-d1-upsert",
        "cloudflare-workers-cache-headers",
        "sql-d1-monthly-rollup",
      ]),
    );
  });
});

describe("AI Snippets relevant product selection", () => {
  const products: SnippetProductCandidate[] = [
    {
      slug: "nextjs-starter",
      title: "Next.js AI Starter App",
      description: "SaaS starter with Next.js and TypeScript.",
      category: "Apps",
      featured: true,
      techStacks: ["Next.js", "TypeScript"],
      coreStack: ["Next.js 15", "TypeScript"],
      targetKeywords: ["Next.js SaaS starter"],
    },
    {
      slug: "n8n-starter",
      title: "n8n Starter Pack",
      description: "Free n8n automation workflow templates.",
      category: "Ai Workflows",
      featured: true,
      techStacks: ["n8n", "JSON Workflows"],
      coreStack: ["n8n"],
      targetKeywords: ["n8n workflow templates"],
    },
    {
      slug: "prompt-library",
      title: "AI System Prompt Library",
      description: "System prompts for Claude and OpenAI agents.",
      category: "Ai Workflows",
      featured: false,
      techStacks: ["Claude-Code", "GPT-4o"],
      targetKeywords: ["AI agent tool calling prompts"],
      primaryLibraries: ["LangChain"],
    },
    {
      slug: "migratecms",
      title: "MigrateCMS Tool",
      description: "CMS to MDX migration tool.",
      category: "Apps",
      featured: true,
      techStacks: ["Next.js", "MDX"],
    },
    {
      slug: "art-gallery",
      title: "Custom AI Art Gallery",
      description: "Sell generative art with a branded storefront.",
      category: "Apps",
      featured: false,
      techStacks: ["Stripe", "Generative Art"],
    },
  ];

  const baseSnippet = {
    slug: "test-snippet",
    title: "A snippet",
    description: "A short implementation note.",
    language: "typescript",
    frameworks: [],
    topics: [],
    keywords: [],
  };

  it("ranks highly relevant automation and Next.js products first", () => {
    const n8n = getRelevantProductsForSnippet(
      {
        ...baseSnippet,
        title: "Verify an n8n webhook signature in Node.js",
        frameworks: ["Node.js", "n8n"],
        topics: ["automation"],
        keywords: ["n8n webhook", "hmac verification"],
      },
      products,
    );
    expect(n8n[0]?.slug).toBe("n8n-starter");

    const nextjs = getRelevantProductsForSnippet(
      {
        ...baseSnippet,
        title: "Static metadata for a Next.js route",
        frameworks: ["Next.js"],
        topics: ["nextjs"],
      },
      products,
    );
    expect(nextjs.slice(0, 2).map((p) => p.slug)).toEqual(
      expect.arrayContaining(["nextjs-starter", "migratecms"]),
    );
  });

  it("falls back to featured products when nothing is relevant", () => {
    const result = getRelevantProductsForSnippet(
      {
        ...baseSnippet,
        title: "Unmatched quantum recipe",
        description: "Nothing in the catalog overlaps.",
        language: "sql",
        frameworks: ["SQLite"],
        topics: ["cloudflare"],
      },
      products,
    );
    expect(result).toHaveLength(3);
    expect(result.every((product) => product.featured)).toBe(true);
  });

  it("respects the limit and never duplicates products", () => {
    const result = getRelevantProductsForSnippet(
      {
        ...baseSnippet,
        frameworks: ["Next.js", "n8n"],
        topics: ["nextjs", "automation"],
      },
      products,
      2,
    );
    expect(result).toHaveLength(2);
    expect(new Set(result.map((product) => product.slug)).size).toBe(2);
  });

  it("renders the shared featured products module at the bottom of snippet pages", () => {
    const detailPage = read("app/(app)/(root)/ai-snippets/[slug]/page.tsx");
    expect(detailPage).toContain("SnippetProductsSection");
    expect(detailPage).toContain(
      "<SnippetProductsSection snippet={snippet} />",
    );
    expect(detailPage.indexOf("<SnippetProductsSection")).toBeGreaterThan(
      detailPage.indexOf("Related blueprints"),
    );

    const section = read(
      "features/ai-snippets/components/SnippetProductsSection.tsx",
    );
    expect(section).toContain("getRelevantProductsForSnippet");
    expect(section).toContain("FeaturedProductsSection");
    expect(section).toContain('title="Relevant Products"');
    expect(section).toContain("filterFeatured={false}");

    const shared = read("features/shop/components/FeaturedProductsSection.tsx");
    expect(shared).toContain("filterFeatured = true");
    expect(shared).toContain("getProductCategorySlug");
    expect(shared).toContain('title = "Featured Products"');
  });
});

describe("AI Snippets navigation and reciprocal discovery", () => {
  it("keeps AI Snippets out of top-level navigation and under Blog", () => {
    expect(NAVIGATION_LINKS.some((link) => link.label === "AI Snippets")).toBe(
      false,
    );

    const blogItem = NAVIGATION_LINKS.find((link) => link.label === "Blog");
    expect(blogItem?.href).toBe("/blog");
    expect(
      blogItem?.subNavigationLinks?.some(
        (sub) => sub.label === "AI Snippets" && sub.href === "/ai-snippets",
      ),
    ).toBe(true);
    expect(
      blogItem?.subNavigationLinks?.some((sub) => sub.href === "/blog"),
    ).toBe(true);

    const desktop = read("components/header/desktop/DesktopHeader.tsx");
    expect(desktop).not.toContain("NavigationAiSnippets");
    expect(desktop).toContain("Blog: NavigationBlog");
    expect(desktop).toContain('activePath.startsWith("/ai-snippets")');

    const mobile = read("components/header/mobile/MenuButton.tsx");
    expect(mobile).toContain("NAVIGATION_LINKS");
    expect(mobile).toContain("menuItem.subNavigationLinks.map");
    expect(mobile).toContain("handleNavigation()");
    expect(mobile).toContain("onOpenChange(false)");
  });

  it("renders the Blog -> AI Snippets tile only on the Blog landing page", () => {
    const blogPage = read("app/(app)/(root)/blog/page.tsx");
    expect(blogPage).toContain("CrossDiscoveryTile");
    expect(blogPage).toContain('href="/ai-snippets"');
    expect(blogPage).toContain("blog_to_ai_snippets_tile_clicked");
    expect(blogPage.indexOf("<CrossDiscoveryTile")).toBeLessThan(
      blogPage.indexOf("<BlogPostList"),
    );

    const snippetsPage = read("app/(app)/(root)/ai-snippets/page.tsx");
    expect(snippetsPage).not.toContain("CrossDiscoveryTile");
    expect(snippetsPage).not.toContain("Want the bigger picture?");
    expect(snippetsPage).not.toContain("Explore the Blog");
  });

  it("defines the public routes and analytics events", () => {
    expect(read("app/(app)/(root)/ai-snippets/page.tsx")).toContain(
      'dynamic = "force-static"',
    );
    expect(read("app/(app)/(root)/ai-snippets/[slug]/page.tsx")).toContain(
      "generateStaticParams",
    );
    expect(
      read("app/(app)/(root)/ai-snippets/topics/[topic]/page.tsx"),
    ).toContain("generateStaticParams");
    const events = read("lib/events.ts");
    expect(events).toContain("ai_snippets_index_view");
    expect(events).toContain("ai_snippet_code_copy");
    expect(events).toContain("blog_to_ai_snippets_tile_clicked");
    expect(events).not.toContain("ai_snippets_to_blog_tile_clicked");
  });

  it("reuses shared blog navigation and formatting without images on snippet detail pages", () => {
    const detailPage = read("app/(app)/(root)/ai-snippets/[slug]/page.tsx");
    expect(detailPage).toContain("BlogPostNavigation");
    expect(detailPage).toContain('basePath="/ai-snippets"');
    expect(detailPage).toContain("formatAiSnippetLanguage");
    expect(detailPage).toContain("formatAiSnippetTopic");
    expect(detailPage).not.toContain("next/image");
    expect(detailPage).not.toContain("snippet.image");
  });
});

describe("AI Snippets SEO and discovery surfaces", () => {
  const published = publishedParsed.map(toSeoInput);
  const first = published[0]!;

  it("builds unique titles, descriptions, canonical URLs, and social metadata", () => {
    expect(new Set(published.map((s) => s.title)).size).toBe(published.length);
    expect(new Set(published.map((s) => s.description)).size).toBe(
      published.length,
    );
    const metadata = getAiSnippetMetadata(first);
    expect(metadata.title).toBe(first.title);
    expect(metadata.alternates?.canonical).toBe(
      `https://www.pantaleone.net/ai-snippets/${first.slug}`,
    );
    expect((metadata.openGraph as { type?: string } | undefined)?.type).toBe(
      "article",
    );
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    expect(metadata.alternates?.types).toMatchObject({
      "text/markdown": `https://www.pantaleone.net/ai-snippets.mdx/${first.slug}`,
    });
  });

  it("emits TechArticle, BreadcrumbList, ItemList, and topic CollectionPage JSON-LD", () => {
    const article = getAiSnippetJsonLd(first);
    expect(article["@type"]).toBe("TechArticle");
    expect(article.url).toBe(
      `https://www.pantaleone.net/ai-snippets/${first.slug}`,
    );
    expect(article.author).toMatchObject({
      "@type": "Person",
      name: "Matt Pantaleone",
    });
    expect(article.datePublished).toBe(new Date(first.date).toISOString());

    const breadcrumb = getAiSnippetBreadcrumbJsonLd(first);
    expect(breadcrumb.itemListElement).toHaveLength(3);

    const list = getAiSnippetListJsonLd(published);
    expect(list["@type"]).toBe("ItemList");
    expect(list.numberOfItems).toBe(published.length);

    const topic = getAiSnippetTopicJsonLd(
      {
        slug: "cloudflare",
        name: "Cloudflare",
        description: "Cloudflare code patterns.",
      },
      published,
    );
    expect(topic["@type"]).toBe("CollectionPage");
    expect(
      getAiSnippetTopicMetadata({
        slug: "cloudflare",
        name: "Cloudflare",
        description: "Cloudflare code patterns.",
      }).alternates?.types,
    ).toMatchObject({
      "text/markdown":
        "https://www.pantaleone.net/ai-snippets/topics/cloudflare/index.md",
    });
  });

  it("builds sitemap entries for published snippets and topics without drafts", () => {
    const entries = buildAiSnippetSitemapEntries(
      publishedParsed.map(toDiscovery),
      [{ slug: "cloudflare", latestDate: "2026-12-27" }],
      (path = "") => `https://www.pantaleone.net${path}`,
      "2026-12-24",
    );
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain("https://www.pantaleone.net/ai-snippets");
    expect(urls).toContain(
      `https://www.pantaleone.net/ai-snippets/${first.slug}`,
    );
    expect(urls).toContain(
      "https://www.pantaleone.net/ai-snippets/topics/cloudflare",
    );
    expect(urls).not.toContain(
      "https://www.pantaleone.net/ai-snippets/d1-batch-insert",
    );
    expect(new Set(urls).size).toBe(urls.length);
    expect(read("app/sitemap.ts")).toContain("buildAiSnippetSitemapEntries");
  });

  it("builds a valid RSS feed with published snippets only", () => {
    const xml = buildAiSnippetsFeed(publishedParsed.map(toDiscovery));
    expect(xml).toContain("<rss");
    expect(xml).toContain(first.title);
    expect(xml).not.toContain("Batch insert rows into Cloudflare D1");
    expect(read("app/(app)/(root)/ai-snippets/feed.xml/route.ts")).toContain(
      "buildAiSnippetsFeed",
    );
  });

  it("builds a machine-readable JSON index with required fields", () => {
    const payload = buildAiSnippetsIndexPayload(
      publishedParsed.map(toDiscovery),
    );
    expect(payload.snippets).toHaveLength(publishedParsed.length);
    for (const item of payload.snippets) {
      expect(item).toMatchObject({
        title: expect.any(String),
        description: expect.any(String),
        url: expect.stringContaining("https://www.pantaleone.net/ai-snippets/"),
        date: expect.any(String),
        updatedAt: expect.any(String),
        language: expect.any(String),
        frameworks: expect.any(Array),
        topics: expect.any(Array),
      });
    }
    expect(
      payload.snippets.some((item) => item.url.includes("d1-batch-insert")),
    ).toBe(false);
    expect(read("app/(app)/(root)/ai-snippets/index.json/route.ts")).toContain(
      "buildAiSnippetsIndexPayload",
    );
  });

  it("advertises AI Snippets in robots, llms, agents, and markdown routes", () => {
    const robotsResult = robots();
    const rules = Array.isArray(robotsResult.rules)
      ? robotsResult.rules
      : [robotsResult.rules];
    const allowed = rules.flatMap((rule) =>
      Array.isArray(rule.allow) ? rule.allow : rule.allow ? [rule.allow] : [],
    );
    expect(allowed).toEqual(
      expect.arrayContaining([
        "/ai-snippets/",
        "/ai-snippets.md",
        "/ai-snippets/feed.xml",
        "/ai-snippets/index.json",
        "/ai-snippets.mdx/",
      ]),
    );
    expect(read("app/(llms)/llms.txt/route.ts")).toContain("/ai-snippets");
    expect(read("app/(llms)/agents.md/route.ts")).toContain("/ai-snippets");
    expect(read("app/(llms)/ai-snippets.mdx/[slug]/route.ts")).toContain(
      "force-static",
    );
    expect(read("app/(llms)/llms-full.txt/route.ts")).toContain(
      "getAiSnippets",
    );
    expect(read("app/(llms)/llms-full.txt/route.ts")).toContain(
      "ai-snippets.md",
    );
    expect(read("app/(llms)/llms.txt/route.ts")).toContain("/ai-snippets.md");
    expect(read("app/(llms)/agents.md/route.ts")).toContain("/ai-snippets.md");
    expect(read("app/(llms)/index.md/route.ts")).toContain("/ai-snippets.md");
    expect(read("lib/seo/ai-discovery.ts")).toContain('"/ai-snippets.md"');
    expect(read("app/(llms)/ai-snippets.md/route.ts")).toContain(
      'dynamic = "force-static"',
    );
    expect(
      read("app/(llms)/ai-snippets/topics/[topic]/index.md/route.ts"),
    ).toContain("dynamicParams = false");
    expect(read("app/(app)/(root)/ai-snippets/page.tsx")).toContain(
      "application/rss+xml",
    );
    expect(read("app/(app)/(root)/ai-snippets/page.tsx")).toContain(
      "text/markdown",
    );
    expect(read("app/(app)/(root)/ai-snippets/page.tsx")).toContain(
      "application/json",
    );
    expect(read("next.config.mjs")).toContain(
      "ai-snippets/topics/:topic/index.md",
    );
    expect(read("next.config.mjs")).toContain("ai-snippets.md");
    expect(read("app/(llms)/services.md/route.ts")).toContain("/ai-snippets");
    expect(read("app/(llms)/b2b.md/route.ts")).toContain("/ai-snippets");
    expect(read("app/rss.xml/route.ts")).toContain("getAiSnippets");
    expect(read("components/footer/FooterDirectory.tsx")).toContain(
      'href: "/ai-snippets"',
    );
    expect(read("features/chat/store.ts")).toContain("AI snippets");
    expect(read("lib/chat-intents.ts")).toContain("/ai-snippets");
  });
});

describe("AI Snippets related content and regression checks", () => {
  it("connects blogs, snippets, and blueprints through metadata", () => {
    const blogPost = frontmatterForDir("features/blog/content").find(
      (post) =>
        post.slug ===
        "migrating-vercel-postgresql-to-cloudflare-practical-guide",
    );
    expect(blogPost?.data.relatedSnippets).toEqual(
      expect.arrayContaining([
        "cloudflare-d1-upsert",
        "cloudflare-workers-cache-headers",
      ]),
    );
    const snippets = publishedParsed.map((snippet) => ({
      slug: snippet.slug,
      title: snippet.data.title,
      description: snippet.data.description,
      related: {
        blog: snippet.data.related?.blog ?? [],
        snippets: snippet.data.related?.snippets ?? [],
        blueprints: snippet.data.related?.blueprints ?? [],
      },
      topics: snippet.data.topics,
    }));
    const related = resolveBlogRelatedSnippets(
      {
        ...blogPost,
        relatedSnippets: blogPost?.data.relatedSnippets,
      } as never,
      snippets as never,
    ).map((snippet) => snippet.slug);
    expect(related).toEqual(
      expect.arrayContaining([
        "cloudflare-d1-upsert",
        "cloudflare-workers-cache-headers",
      ]),
    );
  });

  it("keeps existing blog, blueprint, and navigation routes intact", () => {
    expect(frontmatterForDir("features/blog/content").length).toBeGreaterThan(
      20,
    );
    expect(
      frontmatterForDir("features/blueprints/content").length,
    ).toBeGreaterThanOrEqual(4);
    expect(NAVIGATION_LINKS.some((link) => link.href === "/blog")).toBe(true);
    expect(
      NAVIGATION_LINKS.some((link) => link.href === "/ai-blueprints"),
    ).toBe(true);
    expect(read("app/(app)/(root)/blog/[slug]/page.tsx")).toContain(
      "RelatedLinks",
    );
    expect(read("app/(app)/(root)/ai-blueprints/[slug]/page.tsx")).toContain(
      "RelatedLinks",
    );
  });

  it("keeps multiple code blocks, tabs, line numbers, and copy tracking in snippet content", () => {
    const d1 = read("features/ai-snippets/content/cloudflare-d1-upsert.mdx");
    expect((d1.match(/```(?:ts|sql)/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(d1).toContain("lineNumbers");
    const next = read(
      "features/ai-snippets/content/nextjs-static-route-metadata.mdx",
    );
    expect((next.match(/tab="/g) ?? []).length).toBeGreaterThanOrEqual(2);

    const codeblock = read("components/mdx/codeblock.tsx");
    expect(codeblock).toContain("clone.textContent");
    expect(codeblock).toContain("ai_snippet_code_copy");
    expect(codeblock).toContain("page_path");
    expect(codeblock).not.toContain("code: value");
    expect(codeblock).toContain("Boolean(lineNumbers)");
    expect(codeblock).toContain(
      "data-line-numbers={showLineNumbers ? true : undefined}",
    );
    expect(read("styles/globals.css")).toContain(".ai-snippet-content");
  });
});
