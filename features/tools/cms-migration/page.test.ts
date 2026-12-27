import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import HEAD from "@/config/seo/head";
import { siteConfig } from "@/config/site";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import type { HeadType } from "@/types";

import {
  CMS_MIGRATION_EVENTS,
  trackCmsMigrationEvent,
} from "./analytics";
import {
  MIGRATION_SOURCES,
  MIGRATION_TOOL_ID,
} from "./constants";
import { CMS_MIGRATION_PAGE } from "./content";
import { SUPPORTED_MIGRATION_SOURCES } from "./engine/types";
import { getCmsMigrationExample } from "./example";
import {
  getCmsMigrationBreadcrumbJsonLd,
  getCmsMigrationSoftwareJsonLd,
} from "./structured-data";

const read = (relativePath: string) =>
  readFileSync(join(process.cwd(), relativePath), "utf8");

function sectionHeadings(): string[] {
  return [
    CMS_MIGRATION_PAGE.sources.heading,
    CMS_MIGRATION_PAGE.workflow.heading,
    CMS_MIGRATION_PAGE.example.heading,
    CMS_MIGRATION_PAGE.preservation.heading,
    CMS_MIGRATION_PAGE.limitations.heading,
    CMS_MIGRATION_PAGE.output.heading,
    CMS_MIGRATION_PAGE.faq.heading,
    CMS_MIGRATION_PAGE.services.heading,
  ];
}

function subheadings(): string[] {
  return [
    ...CMS_MIGRATION_PAGE.sources.items.map((item) => item.label),
    ...CMS_MIGRATION_PAGE.workflow.steps.map((item) => item.name),
    ...CMS_MIGRATION_PAGE.example.preservedFields.map((item) => item.label),
    ...CMS_MIGRATION_PAGE.preservation.rows.map((item) => item.area),
    ...CMS_MIGRATION_PAGE.limitations.items.map((item) => item.title),
    CMS_MIGRATION_PAGE.limitations.excludedHeading,
    ...CMS_MIGRATION_PAGE.faq.items.map((item) => item.question),
  ];
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID;
});

describe("CMS migration page metadata and structured data", () => {
  it("uses the approved search title, description and canonical URL", () => {
    const page = HEAD.find((item: HeadType) => item.page === "CmsMigration");
    expect(page).toBeDefined();
    expect(page?.title).toBe(
      "AI CMS Migration Tool: Convert Content to MDX | Pantaleone",
    );
    expect(page?.description).toBe(
      "AI CMS Migration Tool for Next.js: convert CMS exports into MDX, preserve content and metadata, inspect conversion issues, and export migration-ready files.",
    );

    const metadata = getPageMetadata(page!);
    expect(metadata.title).toEqual({ absolute: page!.title });
    expect(metadata.description).toBe(page!.description);
    expect(metadata.alternates?.canonical).toBe(
      `${siteConfig.url}/tools/cms-migration`,
    );
    expect(metadata.openGraph?.url).toBe(
      `${siteConfig.url}/tools/cms-migration`,
    );
    expect(metadata.openGraph?.title).toBe(page!.title);
    expect(metadata.openGraph?.description).toBe(page!.description);
    expect(metadata.twitter?.title).toBe(page!.title);
    expect(metadata.robots).toBeUndefined();
  });

  it("emits truthful SoftwareApplication and BreadcrumbList data without ratings or prices", () => {
    const software = getCmsMigrationSoftwareJsonLd();
    expect(software).toMatchObject({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "AI CMS Migration Tool",
      url: `${siteConfig.url}/tools/cms-migration`,
      description: CMS_MIGRATION_PAGE.seo.description,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web browser",
      isAccessibleForFree: true,
    });
    expect(software).not.toHaveProperty("offers");
    expect(software).not.toHaveProperty("aggregateRating");
    expect(software).not.toHaveProperty("review");

    const breadcrumb = getCmsMigrationBreadcrumbJsonLd();
    expect(breadcrumb["@type"]).toBe("BreadcrumbList");
    expect(
      breadcrumb.itemListElement.map((item) => ({
        position: item.position,
        name: item.name,
        item: item.item,
      })),
    ).toEqual([
      { position: 1, name: "Home", item: siteConfig.url },
      { position: 2, name: "Apps", item: `${siteConfig.url}/apps` },
      {
        position: 3,
        name: "CMS Migration",
        item: `${siteConfig.url}/tools/cms-migration`,
      },
    ]);
  });

  it("uses the approved hero and keeps a small, ordered set of unique sections", () => {
    expect(CMS_MIGRATION_PAGE.seo.title).toBe(
      "AI CMS Migration Tool: Convert Content to MDX | Pantaleone",
    );
    expect(CMS_MIGRATION_PAGE.seo.description).toBe(
      "AI CMS Migration Tool for Next.js: convert CMS exports into MDX, preserve content and metadata, inspect conversion issues, and export migration-ready files.",
    );
    expect(CMS_MIGRATION_PAGE.hero.title).toBe(
      "Move your content. Keep the important parts.",
    );
    expect(CMS_MIGRATION_PAGE.hero.intro).toContain(
      "See what converts, what needs attention and what doesn't make the trip.",
    );
    expect(CMS_MIGRATION_PAGE.hero.primaryCta).toEqual({
      label: "Start a migration",
      href: `#${MIGRATION_TOOL_ID}`,
    });
    expect(CMS_MIGRATION_PAGE.hero.supporting).toBe(
      "Start with an export file. No CMS credentials required.",
    );

    const orderedHeadings = sectionHeadings();
    expect(orderedHeadings).toEqual([
      "Supported exports",
      "How migration works",
      "See a real conversion",
      "What survives the transfer",
      "What needs attention",
      "What you get back",
      "Questions before you start",
      "Need the application migration too?",
    ]);
    expect(new Set(orderedHeadings.map((item) => item.toLowerCase())).size).toBe(
      orderedHeadings.length,
    );

    const lowerSubheadings = subheadings().map((item) => item.toLowerCase());
    expect(new Set(lowerSubheadings).size).toBe(lowerSubheadings.length);
  });

  it("advertises only source formats supported by the engine", () => {
    expect(MIGRATION_SOURCES.map((source) => source.id)).toEqual([
      ...SUPPORTED_MIGRATION_SOURCES,
    ]);
    expect(MIGRATION_SOURCES).toHaveLength(7);
    expect(CMS_MIGRATION_PAGE.sources.items.map((source) => source.id)).toEqual(
      [...SUPPORTED_MIGRATION_SOURCES],
    );
    expect(CMS_MIGRATION_PAGE.sources.unsupportedNote).toContain(
      "not native sources",
    );
  });

  it("keeps internal links non-empty and uses the tool anchor", () => {
    const links = [
      ...CMS_MIGRATION_PAGE.breadcrumb.items.flatMap((item) =>
        "href" in item ? [item.href] : [],
      ),
      CMS_MIGRATION_PAGE.hero.primaryCta.href,
      ...CMS_MIGRATION_PAGE.services.links.map((item) => item.href),
      CMS_MIGRATION_PAGE.services.appsLink.href,
    ];
    for (const link of links) {
      expect(link.length).toBeGreaterThan(0);
      expect(link.startsWith("/") || link.startsWith("#")).toBe(true);
    }
    expect(CMS_MIGRATION_PAGE.hero.primaryCta.href).toBe(
      `#${MIGRATION_TOOL_ID}`,
    );
    expect(
      CMS_MIGRATION_PAGE.services.links.every((item) => item.label.trim()),
    ).toBe(true);

    const pageSource = read(
      "app/(app)/(root)/tools/cms-migration/page.tsx",
    );
    const sectionsSource = read(
      "features/tools/cms-migration/components/cms-migration-static-sections.tsx",
    );
    expect(pageSource).toContain("id={MIGRATION_TOOL_ID}");
    expect(pageSource).toContain("href={hero.primaryCta.href}");
    expect(pageSource).not.toMatch(/href=(""|"#")(?=[\s>])/);
    expect(sectionsSource).not.toMatch(/href=(""|"#")(?=[\s>])/);
  });
});

describe("CMS migration page content quality", () => {
  it("contains no generic marketing claims, placeholders or empty links", () => {
    const combined = [
      read("features/tools/cms-migration/content.ts"),
      read("app/(app)/(root)/tools/cms-migration/page.tsx"),
      read(
        "features/tools/cms-migration/components/cms-migration-static-sections.tsx",
      ),
      read(
        "features/tools/cms-migration/components/cms-migration-tool.tsx",
      ),
    ].join("\n");

    const banned = [
      /\bseamless\b/i,
      /\beffortless\b/i,
      /\brevolutionary\b/i,
      /\bworld-class\b/i,
      /\bbest-in-class\b/i,
      /\bcutting-edge\b/i,
      /\bsupercharge\b/i,
      /\btrusted by\b/i,
      /\bzero seo loss\b/i,
      /\bguaranteed rankings?\b/i,
      /\blorem ipsum\b/i,
      /\bcoming soon\b/i,
      /\bTBD\b/,
      /\bTODO\b/,
    ];
    for (const pattern of banned) {
      expect(combined).not.toMatch(pattern);
    }
    expect(combined).not.toMatch(/href=(""|"#")(?=[\s>])/);
  });

  it("does not stuff the primary keyword into the visible copy", () => {
    const copy = JSON.stringify(CMS_MIGRATION_PAGE);
    const primary = "cms migration";
    const count = (copy.toLowerCase().match(new RegExp(primary, "g")) ?? [])
      .length;
    expect(count).toBeLessThanOrEqual(6);
  });
});

describe("CMS migration page workflow and example", () => {
  it("publishes the five workflow steps in the tool", () => {
    const source = read(
      "features/tools/cms-migration/components/cms-migration-tool.tsx",
    );
    expect(source).toContain("1. Choose source");
    expect(source).toContain("2. Inspect content");
    expect(source).toContain("3. Configure output");
    expect(source).toContain("4. Review conversion");
    expect(source).toContain("5. Export package");
    expect(source).toContain('htmlFor="cms-source-file"');
    expect(source).toContain('id="cms-source-file"');
  });

  it("builds the before-and-after example from the real engine", async () => {
    const example = await getCmsMigrationExample();
    expect(example.outputPath).toBe(
      "content/posts/choosing-a-headless-cms.mdx",
    );
    expect(example.sourceLabel).toBe("WordPress WXR");
    expect(example.counts).toMatchObject({
      source: 1,
      convertedWithWarnings: 1,
      failed: 0,
    });

    expect(example.source).toContain(
      "<title>Choosing a headless CMS without losing the archive</title>",
    );
    expect(example.output).toContain(
      'title: "Choosing a headless CMS without losing the archive"',
    );
    expect(example.output).toContain('slug: "choosing-a-headless-cms"');
    expect(example.output).toContain('author: "Matt"');
    expect(example.output).toContain('date: "2024-03-12T09:00:00.000Z"');
    expect(example.output).toContain('description: "A practical checklist');
    expect(example.output).toContain('- "Migration"');
    expect(example.output).toContain('- "Next.js"');
    expect(example.output).toContain(
      "![A content archive ready to move](https://cdn.example.com/archive-cover.jpg)",
    );
    expect(example.output).toContain("Legacy shortcode copy stays literal.");
    expect(example.output).toContain("reading_time");
    expect(example.redirects).toContainEqual({
      source: "/2024/choosing-a-headless-cms",
      destination: "/blog/choosing-a-headless-cms",
      status: 301,
    });
    expect(example.diagnostics.map((item) => item.code)).toEqual(
      expect.arrayContaining([
        "SHORTCODE_PRESERVED_LITERAL",
        "INTERNAL_LINK_UNRESOLVED",
      ]),
    );
  });
});

describe("CMS migration analytics", () => {
  it("registers the seven migration events", () => {
    expect([...CMS_MIGRATION_EVENTS]).toEqual([
      "cms_migration_page_view",
      "cms_migration_source_selected",
      "cms_migration_started",
      "cms_migration_completed",
      "cms_migration_warning",
      "cms_migration_exported",
      "cms_migration_failed",
    ]);
  });

  it("sends only source and code properties to GA4", () => {
    process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID = "G-TEST";
    const gtag = vi.fn();
    vi.stubGlobal("window", {
      gtag,
      localStorage: { getItem: () => null },
    });

    trackCmsMigrationEvent("cms_migration_started", {
      source: "wordpress-wxr",
    });
    expect(gtag).toHaveBeenCalledWith("event", "cms_migration_started", {
      source: "wordpress-wxr",
    });

    gtag.mockClear();
    trackCmsMigrationEvent("cms_migration_warning", {
      source: "generic-csv",
      code: "SHORTCODE_PRESERVED_LITERAL",
    });
    expect(gtag).toHaveBeenCalledWith("event", "cms_migration_warning", {
      source: "generic-csv",
      code: "SHORTCODE_PRESERVED_LITERAL",
    });

    const payload = gtag.mock.calls[0]?.[2] as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(["code", "source"]);
  });
});
