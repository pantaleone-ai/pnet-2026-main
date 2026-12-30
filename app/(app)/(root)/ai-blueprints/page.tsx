import HeadingTitle from "@/components/HeadingTitle";
import LinkWrapper from "@/components/LinkWrapper";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import HEAD from "@/config/seo/head";
import { SITE_INFO } from "@/config/seo/site";
import BlueprintList from "@/features/blueprints/components/BlueprintList";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import type { BlueprintType } from "@/features/blueprints/types/BlueprintType";
import FeaturedProductsSectionAsync from "@/features/shop/components/FeaturedProductsSectionAsync";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import type { HeadType } from "@/types";
import type { Metadata } from "next";
import { Suspense } from "react";

// Validate SEO configuration to ensure all required fields are present
if (!HEAD || HEAD.length === 0) {
  console.error("⚠️ HEAD configuration is missing or empty");
}

// Content is static MDX from the repo - force static prerender, no ISR reads.
export const dynamic = "force-static";

// Define the current page for SEO configuration
const PAGE = "AI Blueprints";

// Get SEO configuration for the current page from the HEAD array
const page = HEAD.find((page: HeadType) => page.page === PAGE) as HeadType;

// HEAD is the single source of truth; title renders absolute so the root
// template never double-appends the brand.
export const metadata: Metadata = getPageMetadata(page, "/ai-blueprints.md");

type BlueprintItem = Omit<BlueprintType, "body">;

function getCollectionJsonLd(blueprints: BlueprintItem[]) {
  const collectionUrl = `${SITE_INFO.url}/ai-blueprints`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${collectionUrl}#collection`,
    name: "AI Workflow Kits & Blueprints",
    description: page.description,
    url: collectionUrl,
    keywords:
      "AI workflow kits, AI workflow blueprints, AI agent blueprints, n8n workflows, ComfyUI workflows, workflow automation",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${SITE_INFO.url}/#website`,
      name: "Pantaleone",
      url: SITE_INFO.url,
    },
    mainEntity: {
      "@type": "ItemList",
      name: "AI workflow kits and blueprints",
      numberOfItems: blueprints.length,
      itemListElement: blueprints.map((blueprint, index) => {
        const blueprintUrl = `${SITE_INFO.url}/ai-blueprints/${blueprint.slug}`;
        return {
          "@type": "ListItem",
          position: index + 1,
          url: blueprintUrl,
          name: blueprint.title,
          item: {
            "@type": "TechArticle",
            "@id": `${blueprintUrl}#article`,
            headline: blueprint.title,
            description: blueprint.description,
            url: blueprintUrl,
            datePublished: new Date(blueprint.created).toISOString(),
            dateModified: new Date(
              blueprint.lastUpdated || blueprint.created,
            ).toISOString(),
            articleSection: blueprint.category,
            keywords: blueprint.seo?.join(", ") || undefined,
          },
        };
      }),
    },
  };
}

function getBreadcrumbJsonLd() {
  const collectionUrl = `${SITE_INFO.url}/ai-blueprints`;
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
        name: "AI Workflow Kits & Blueprints",
        item: collectionUrl,
      },
    ],
  };
}

const RELATED_RESOURCES = [
  {
    title: "AI Snippets",
    description:
      "Short, reusable code examples and patterns for TypeScript, Python, SQL, Cloudflare Workers, and AI systems.",
    href: "/ai-snippets",
    label: "Browse AI Snippets",
  },
  {
    title: "AI workflow packs",
    description:
      "Downloadable n8n workflow packs and prompt systems for support triage, content ops, and back-office automation.",
    href: "/shop/ai-workflows",
    label: "Browse workflow packs",
  },
  {
    title: "AI engineering services",
    description:
      "Workflow assessment, implementation, integration, and handoff for teams that need a workflow built for their stack.",
    href: "/services",
    label: "See services",
  },
] as const;

export default async function AIBlueprintsPage() {
  const blueprints = getBlueprints();

  // Transform blueprints to serializable format for client components
  const serializableBlueprints = blueprints.map((blueprint) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { body, ...serializableBlueprint } = blueprint;
    return serializableBlueprint;
  });

  const structuredData = [
    getCollectionJsonLd(serializableBlueprints),
    getBreadcrumbJsonLd(),
  ];

  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      {structuredData.map((data) => (
        <script
          key={data["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(data).replace(/</g, "\\u003c"),
          }}
        />
      ))}
      <HeadingTitle
        title="AI Workflow Kits & Blueprints"
        textStyleClassName="text-2xl font-bold sm:text-3xl"
        as="h1"
      />
      <p className="mx-auto max-w-2xl px-6 pt-6 text-center text-lg/8 text-foreground/80">
        AI workflow kits and agent blueprints for n8n, ComfyUI, and business
        operations. Each blueprint shows the problem, the design decisions, and
        the workflow file or code when one is included.
      </p>
      <SeparatorHorizontal short={true} />
      <BlueprintList blueprints={serializableBlueprints} />
      <SeparatorHorizontal short={true} />
      <section
        aria-label="What each blueprint covers"
        className="mx-auto w-full max-w-5xl px-6 text-left"
      >
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          What each blueprint covers
        </h2>
        <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted-foreground sm:grid-cols-2">
          <li>
            The problem and scope: what the workflow replaces, and what a person
            still owns.
          </li>
          <li>
            Architecture and steps: data flow, model calls, and deterministic
            checks.
          </li>
          <li>Code or workflow file when the blueprint includes one.</li>
          <li>Trade-offs and failure modes to check before adapting it.</li>
        </ul>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Cards marked Code included ship a workflow file or code package.
          Guides document the design without a download.
        </p>
      </section>
      <SeparatorHorizontal short={true} />
      <section
        aria-label="Related resources"
        className="mx-auto w-full max-w-5xl px-6 text-left"
      >
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Related resources
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {RELATED_RESOURCES.map((resource) => (
            <li key={resource.href}>
              <LinkWrapper
                href={resource.href}
                className="group block h-full rounded-lg border border-border/70 bg-card/40 p-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="text-sm font-medium text-foreground">
                  {resource.title}
                </span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                  {resource.description}
                </span>
                <span className="mt-2 inline-block text-xs font-medium text-foreground underline-offset-4 group-hover:underline">
                  {resource.label}
                </span>
              </LinkWrapper>
            </li>
          ))}
        </ul>
      </section>
      <SeparatorHorizontal short={true} />
      <Suspense>
        <FeaturedProductsSectionAsync />
      </Suspense>
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
