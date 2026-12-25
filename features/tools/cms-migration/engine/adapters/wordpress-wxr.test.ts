import { describe, expect, it } from "vitest";

import { parseWordPressWxr } from "../adapters/wordpress-wxr";
import { fixtureInput, parseMdxFile } from "../test-utils";
import { runMigration } from "../run";
import type { QualityMetrics } from "../types";

const fixture = fixtureInput("wordpress-wxr", "wordpress-wxr.xml");

async function run() {
  return runMigration(fixture, { collection: "posts" });
}

describe("WordPress WXR migration", () => {
  it("extracts posts and pages while reporting filtered records", () => {
    const parsed = parseWordPressWxr(
      new TextDecoder().decode(fixture.bytes),
    );
    expect(parsed.records).toHaveLength(5);
    expect(parsed.records[0]?.title).toBe(
      "Hello: {world} & a YAML-shaped title",
    );
    expect(parsed.records[0]?.extras.reading_time).toBe("4 minutes");
    expect(parsed.records[0]?.categories).toEqual(["News", "Updates"]);
    expect(parsed.records[0]?.tags).toEqual(["Tag One", "Tag Two"]);
  });

  it("converts posts and pages, skips other types/statuses, and generates reports", async () => {
    const result = await run();
    expect(result.records.map((record) => record.status)).toEqual([
      "converted_with_warnings",
      "converted",
      "skipped",
      "skipped",
      "converted",
    ]);

    const report = result.report as {
      counts: Record<string, number>;
      metrics: QualityMetrics;
      diagnostics: Array<{ code: string; recordId?: string }>;
    };
    expect(report.counts).toMatchObject({
      source: 5,
      converted: 2,
      convertedWithWarnings: 1,
      skipped: 2,
      failed: 0,
    });
    expect(report.metrics.contentConversion).toEqual({
      numerator: 3,
      denominator: 3,
      rate: 1,
    });
    expect(report.metrics.failedRecords.rate).toBe(0);
    expect(report.metrics.internalLinkResolution).toEqual({
      numerator: 2,
      denominator: 3,
      rate: 2 / 3,
    });
    expect(report.metrics.redirectCoverage).toEqual({
      numerator: 2,
      denominator: 2,
      rate: 1,
    });
    expect(report.metrics.assetAvailability).toEqual({
      numerator: 0,
      denominator: 1,
      rate: 0,
    });

    const codes = new Set(result.diagnostics.map((item) => item.code));
    expect(codes).toContain("SHORTCODE_PRESERVED_LITERAL");
    expect(codes).toContain("LIQUID_PRESERVED_LITERAL");
    expect(codes).toContain("GUTENBERG_BLOCK_UNSUPPORTED");
    expect(codes).toContain("ACTIVE_HTML_REMOVED");
    expect(codes).toContain("LOCAL_MEDIA_NOT_PACKAGED");
    expect(codes).toContain("INTERNAL_LINK_UNRESOLVED");
  });

  it("writes safe MDX and preserves metadata", async () => {
    const result = await run();
    const post = result.files.find(
      (file) => file.path === "content/posts/hello-world.mdx",
    );
    const page = result.files.find(
      (file) => file.path === "content/pages/about.mdx",
    );
    expect(post).toBeDefined();
    expect(page).toBeDefined();

    const parsed = parseMdxFile(post!);
    expect(parsed.data).toMatchObject({
      title: "Hello: {world} & a YAML-shaped title",
      slug: "hello-world",
      description: "SEO description from postmeta.",
      author: "Matt",
      tags: ["Tag One", "Tag Two"],
      categories: ["News", "Updates"],
      date: "2024-02-03T10:00:00.000Z",
      updated: "2024-02-04T10:00:00.000Z",
      source: {
        platform: "WordPress WXR",
        id: "101",
        url: "https://example.com/2024/hello-world/",
      },
      migration: { extra: { reading_time: "4 minutes" } },
    });
    expect(parsed.body).toContain("Shortcode");
    expect(parsed.body).not.toContain("<script");
    expect(parsed.body).not.toContain("javascript:");
    expect(parsed.nodeTypes.some((type) => type.startsWith("mdx"))).toBe(false);
    expect(parsed.nodeTypes).not.toContain("html");
    expect(parsed.body).toContain("/images/local.jpg");
    expect(parsed.body).toContain("https://cdn.example.com/photo.jpg");

    const pageParsed = parseMdxFile(page!);
    expect(pageParsed.data).toMatchObject({
      title: "About this journal",
      slug: "about",
      author: "Guest Writer",
      source: {
        platform: "WordPress WXR",
        id: "102",
        url: "https://example.com/about/",
      },
    });
  });

  it("generates valid redirect outputs without redirecting unchanged paths", async () => {
    const result = await run();
    expect(result.redirects).toEqual([
      {
        source: "/2024/hello-world",
        destination: "/blog/hello-world",
        status: 301,
      },
      {
        source: "/2024/second-post",
        destination: "/blog/second-post",
        status: 301,
      },
    ]);
    expect(
      result.files.find((file) => file.path === "redirects/redirects.json")
        ?.content,
    ).toContain("/blog/hello-world");
    expect(
      result.files.find((file) => file.path === "redirects/_redirects")
        ?.content,
    ).toContain(
      "/2024/hello-world /blog/hello-world 301",
    );
    expect(
      result.files.find(
        (file) => file.path === "redirects/next-config.redirects.mjs",
      )?.content,
    ).toContain("statusCode: 301");
    expect(
      result.files.find((file) => file.path === "redirects/redirects.csv")
        ?.content,
    ).toContain("source,destination,status");
  });

  it("rejects DTD and entity declarations before parsing", async () => {
    const xml = `<?xml version="1.0"?><!DOCTYPE rss [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><rss version="2.0"><channel><title>x</title></channel></rss>`;
    await expect(
      runMigration(
        {
          source: "wordpress-wxr",
          fileName: "evil.xml",
          bytes: new TextEncoder().encode(xml),
        },
        { collection: "posts" },
      ),
    ).rejects.toMatchObject({ code: "XML_ENTITIES_REJECTED" });
  });
});
