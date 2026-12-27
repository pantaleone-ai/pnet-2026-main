import { describe, expect, it } from "vitest";

import { fixtureInput, parseMdxFile, textInput } from "../test-utils";
import { inspectMigration, runMigration } from "../run";

const wix = fixtureInput("wix-csv", "wix-cms.csv");
const webflow = fixtureInput("webflow-csv", "webflow-cms.csv");
const squarespace = fixtureInput("squarespace-wxr", "squarespace-wxr.xml");
const genericJson = fixtureInput("generic-json", "generic.json");

describe("Wix CMS CSV adapter", () => {
  it("detects Wix collection fields and preserves UTC timestamps", async () => {
    const inspection = inspectMigration(wix);
    expect(inspection.sourceLabel).toBe("Wix CMS CSV");
    expect(inspection.recordCount).toBe(2);
    expect(inspection.detection).toMatchObject({
      format: "csv",
      platform: "wix-csv",
      confidence: "high",
    });
    expect(inspection.suggestedMapping).toMatchObject({
      title: "title",
      content: "content",
      date: "publishedDate",
      updated: "updatedDate",
      featuredImage: "image",
    });

    const result = await runMigration(wix, { collection: "posts" });
    expect(result.records.map((record) => record.status)).toEqual([
      "converted_with_warnings",
      "converted",
    ]);
    expect(result.records[0]?.diagnostics.map((item) => item.code)).toContain(
      "INTERNAL_LINK_UNRESOLVED",
    );
    expect(result.diagnostics.map((item) => item.code)).toContain(
      "WIX_COLLECTION_SCOPE",
    );
    const file = result.files.find(
      (item) => item.path === "content/posts/wix-guide.mdx",
    );
    expect(file).toBeDefined();
    const parsed = parseMdxFile(file!);
    expect(parsed.data).toMatchObject({
      title: "Wix Collection Guide",
      slug: "wix-guide",
      description: "Excerpt for Wix",
      date: "2024-05-01T08:30:00.000Z",
      updated: "2024-05-02T09:45:00.000Z",
      author: "owner-1",
      tags: ["Guide", "Wix"],
      categories: ["Guides"],
      source: {
        platform: "Wix CMS CSV",
        id: "wix-1",
        url: "https://example.com/wix-guide",
      },
      migration: {
        extra: {
          _id: "wix-1",
          wix_collection: "wix-cms",
          featured_image: "https://static.wixstatic.com/media/hero.jpg",
        },
      },
    });
    expect(parsed.body).toContain("Wix **rich** body");
  });
});

describe("Webflow CMS CSV adapter", () => {
  it("maps collection fields, fallbacks, draft skips and asset warnings", async () => {
    const inspection = inspectMigration(webflow);
    expect(inspection.sourceLabel).toBe("Webflow CMS CSV");
    expect(inspection.recordCount).toBe(3);
    expect(inspection.detection).toMatchObject({
      format: "csv",
      platform: "webflow-csv",
      confidence: "high",
    });
    expect(inspection.suggestedMapping).toMatchObject({
      title: "Name",
      content: "Rich Text",
      slug: "Slug",
      description: "SEO Description",
      seoTitle: "SEO Title",
      featuredImage: "Main Image",
    });

    const result = await runMigration(webflow, { collection: "posts" });
    expect(result.records.map((record) => record.status)).toEqual([
      "converted",
      "converted",
      "skipped",
    ]);
    expect(result.diagnostics.map((item) => item.code)).toContain(
      "WEBFLOW_ASSET_URLS_MAY_EXPIRE",
    );
    const article = parseMdxFile(
      result.files.find(
        (item) => item.path === "content/posts/webflow-article.mdx",
      )!,
    );
    expect(article.data).toMatchObject({
      title: "Webflow Article",
      description: "Webflow SEO description",
      author: "Matt",
      date: "2024-04-02T12:00:00.000Z",
      updated: "2024-04-03T09:00:00.000Z",
      source: {
        platform: "Webflow CMS CSV",
        id: "wf-1",
      },
      migration: {
        extra: {
          seo_title: "Webflow SEO Title",
          featured_image:
            "https://cdn.prod.website-files.com/example/hero.jpg",
          webflow_collection: "Blog Posts",
        },
      },
    });
    expect(article.body).toContain("Webflow **rich** body");

    const fallback = parseMdxFile(
      result.files.find(
        (item) => item.path === "content/posts/plain-fallback.mdx",
      )!,
    );
    expect(fallback.body).toContain("Plain text fallback body");
    expect(result.records[2]?.diagnostics.map((item) => item.code)).toContain(
      "NON_PUBLISHED_SKIPPED",
    );
  });
});

describe("Squarespace XML adapter", () => {
  it("reuses the WXR parser with partial-export diagnostics", async () => {
    const inspection = inspectMigration(squarespace);
    expect(inspection.sourceLabel).toBe("Squarespace XML");
    expect(inspection.recordCount).toBe(4);
    expect(inspection.detection).toMatchObject({
      format: "wordpress-wxr",
      platform: "squarespace-wxr",
      confidence: "high",
    });
    expect(inspection.warnings.join(" ")).toContain("partial");

    const result = await runMigration(squarespace, { collection: "posts" });
    expect(result.records.map((record) => record.status)).toEqual([
      "converted",
      "converted",
      "skipped",
      "skipped",
    ]);
    expect(result.diagnostics.map((item) => item.code)).toContain(
      "SQUARESPACE_PARTIAL_EXPORT",
    );
    const post = parseMdxFile(
      result.files.find(
        (item) => item.path === "content/posts/squarespace-post.mdx",
      )!,
    );
    expect(post.data).toMatchObject({
      title: "Squarespace Journal Post",
      source: {
        platform: "Squarespace XML",
        id: "201",
      },
    });
    expect(result.files.some((item) => item.path === "content/pages/about.mdx")).toBe(
      true,
    );
  });
});

describe("Generic JSON adapter and field mapping", () => {
  it("flattens nested fields, maps suggested fields and preserves custom data", async () => {
    const inspection = inspectMigration(genericJson);
    expect(inspection.sourceLabel).toBe("Generic JSON");
    expect(inspection.recordCount).toBe(2);
    expect(inspection.headers).toContain("craft.readingTime");
    expect(inspection.detection).toMatchObject({
      format: "json",
      platform: "generic-json",
      confidence: "medium",
      needsUserConfirmation: true,
    });
    expect(inspection.suggestedMapping).toMatchObject({
      title: "title",
      content: "html",
      slug: "slug",
      date: "publishedAt",
      description: "excerpt",
      featuredImage: "featuredImage",
      seoTitle: "seoTitle",
    });

    const result = await runMigration(genericJson, { collection: "posts" });
    expect(result.records.map((record) => record.status)).toEqual([
      "converted",
      "converted",
    ]);
    const file = parseMdxFile(
      result.files.find(
        (item) => item.path === "content/posts/json-launch-note.mdx",
      )!,
    );
    expect(file.data).toMatchObject({
      title: "JSON Launch Note",
      tags: ["JSON", "News"],
      categories: ["Updates"],
      date: "2024-07-01T12:00:00.000Z",
      source: {
        platform: "Generic JSON",
        id: "json-1",
      },
      migration: {
        extra: {
          "craft.readingTime": "3",
          seo_title: "JSON Launch SEO",
          featured_image: "https://cdn.example.com/json.jpg",
        },
      },
    });
    expect(file.body).toContain("JSON **body**");
  });

  it("reports malformed JSON and missing mapping clearly", async () => {
    const malformed = textInput("generic-json", "{not json", "broken.json");
    expect(() => inspectMigration(malformed)).toThrowError(
      "The file is not valid JSON",
    );

    const noBody = textInput(
      "generic-json",
      JSON.stringify([{ title: "Only title", slug: "only" }]),
      "only.json",
    );
    const inspection = inspectMigration(noBody);
    expect(inspection.suggestedMapping?.title).toBe("title");
    await expect(
      runMigration(noBody, { collection: "posts" }),
    ).rejects.toMatchObject({ code: "JSON_MAPPING_REQUIRED" });
    const result = await runMigration(noBody, {
      collection: "posts",
      mapping: { title: "title", content: "slug", slug: "slug" },
    });
    expect(result.records[0]?.status).toBe("converted");
  });
});

describe("source detection", () => {
  it("returns low-confidence confirmation for ambiguous CSV files", () => {
    const ambiguous = textInput(
      "generic-csv",
      "alpha,beta\none,two\n",
      "records.csv",
    );
    const inspection = inspectMigration(ambiguous);
    expect(inspection.detection).toMatchObject({
      format: "csv",
      platform: "generic-csv",
      confidence: "low",
      needsUserConfirmation: true,
    });
  });

  it("handles CSV BOM, quoted newlines and duplicate headers", () => {
    const csv = textInput(
      "generic-csv",
      '\ufeffTitle,Body,Body\n"Line one\nline ""two""","<p>Body</p>","<p>Second</p>"\n',
      "quoted.csv",
    );
    const inspection = inspectMigration(csv);
    expect(inspection.headers).toEqual(["Title", "Body", "Body (2)"]);
    expect(inspection.recordCount).toBe(1);
  });
});
