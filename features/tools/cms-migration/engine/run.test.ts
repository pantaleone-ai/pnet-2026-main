import { describe, expect, it, vi } from "vitest";

import { htmlToMdx } from "./html";
import { buildZip } from "./package";
import { inspectMigration, runMigration } from "./index";
import {
  fixtureInput,
  parseMdxFile,
  textInput,
} from "./test-utils";
import type { QualityMetrics } from "./types";

const shopify = fixtureInput("shopify-blog-csv", "shopify-blog.csv");

describe("CSV migration", () => {
  it("converts a Shopify article export and reports its redirects", async () => {
    const inspection = inspectMigration(shopify);
    expect(inspection.detectedFormat).toBe("csv");
    expect(inspection.recordCount).toBe(2);
    expect(inspection.suggestedMapping).toMatchObject({
      title: "Title",
      content: "Body (HTML)",
      slug: "Handle",
    });

    const result = await runMigration(shopify, { collection: "posts" });
    expect(result.records.map((record) => record.status)).toEqual([
      "converted",
      "converted",
    ]);
    expect(result.redirects).toEqual([
      {
        source: "/blogs/news/sample-post",
        destination: "/blog/sample-post",
        status: 301,
      },
      {
        source: "/blogs/news/second-post",
        destination: "/blog/second-post",
        status: 301,
      },
    ]);

    const first = result.files.find(
      (file) => file.path === "content/posts/sample-post.mdx",
    );
    const second = result.files.find(
      (file) => file.path === "content/posts/second-post.mdx",
    );
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    const parsed = parseMdxFile(first!);
    expect(parsed.data).toMatchObject({
      title: "Sample Post, With Comma",
      slug: "sample-post",
      description: "CSV excerpt",
      author: "Matt",
      tags: ["News", "Updates"],
      date: "2024-02-03T10:00:00.000Z",
      source: {
        platform: "Shopify blog CSV",
        url: "https://shop.example.com/blogs/news/sample-post",
      },
    });
    expect(parsed.body).toContain("[second post](/blog/second-post)");
    expect(parsed.nodeTypes.some((type) => type.startsWith("mdx"))).toBe(false);

    const report = result.report as { metrics: QualityMetrics };
    expect(report.metrics.internalLinkResolution).toEqual({
      numerator: 1,
      denominator: 1,
      rate: 1,
    });
    expect(report.metrics.assetAvailability.rate).toBeNull();
  });

  it("requires explicit title and content mapping for generic CSV", async () => {
    const input = textInput("generic-csv", "Title,Handle\nOnly title,only\n");
    expect(() => inspectMigration(input)).not.toThrow();
    await expect(
      runMigration(input, { collection: "posts" }),
    ).rejects.toMatchObject({ code: "CSV_MAPPING_REQUIRED" });
    const result = await runMigration(
      {
        ...input,
        bytes: new TextEncoder().encode(
          "Title,Html,Handle,__proto__\nOnly title,<p>Content</p>,only,kept\n",
        ),
      },
      {
        collection: "posts",
        mapping: { title: "Title", content: "Html", slug: "Handle" },
      },
    );
    expect(result.records[0]?.status).toBe("converted");
    const file = result.files.find(
      (item) => item.path === "content/posts/only.mdx",
    );
    expect(file?.content).toContain('__proto__: "kept"');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("fails both records when output slugs collide instead of overwriting", async () => {
    const input = textInput(
      "generic-csv",
      "Title,Body,Handle\nOne,<p>First</p>,same\nTwo,<p>Second</p>,SAME\n",
    );
    const result = await runMigration(input, { collection: "posts" });
    expect(result.records.map((record) => record.status)).toEqual([
      "failed",
      "failed",
    ]);
    expect(result.files.some((file) => file.path.startsWith("content/"))).toBe(
      false,
    );
    const failed = JSON.parse(
      result.files.find((file) => file.path === "failed-records.json")!
        .content,
    ) as { records: Array<{ diagnostics: Array<{ code: string }> }> };
    expect(failed.records).toHaveLength(2);
    expect(failed.records[0]?.diagnostics.map((item) => item.code)).toContain(
      "OUTPUT_PATH_COLLISION",
    );
    const report = result.report as {
      counts: Record<string, number>;
      metrics: QualityMetrics;
    };
    expect(report.counts.failed).toBe(2);
    expect(report.metrics.failedRecords).toEqual({
      numerator: 2,
      denominator: 2,
      rate: 1,
    });
    expect(report.metrics.contentConversion.rate).toBe(0);
  });

  it("emits valid MDX for untrusted HTML, JSX-like text, expressions and handlers", async () => {
    const html = `
      <p>Hello <span onclick="steal()">world</span>
      <a href="javascript:alert(1)">bad</a>
      <img src="/local.png" onerror="steal()">
      <strong>unclosed
      <p>Literal &lt;Component prop={value} /&gt; and {2 + 2}.
      <a href="data:text/html,evil">data link</a>
    `;
    const body = htmlToMdx(html);
    expect(body.markdown).not.toContain("onclick");
    expect(body.markdown).not.toContain("onerror");
    expect(body.markdown).not.toContain("javascript:");
    expect(body.markdown).not.toContain("data:text/html");
    expect(body.diagnostics.map((item) => item.code)).toContain(
      "UNSAFE_URL_REMOVED",
    );
    expect(
      body.markdown,
    ).not.toMatch(/(?:^|\s)\{[^}]*\}/);
    expect(body.images).toEqual(["/local.png"]);

    const input = textInput(
      "generic-csv",
      `Title,Body,Handle\nSafe,"${html.replaceAll('"', '""').replaceAll("\n", "")}",safe\n`,
    );
    const result = await runMigration(input, { collection: "posts" });
    const file = result.files.find(
      (item) => item.path === "content/posts/safe.mdx",
    );
    expect(file).toBeDefined();
    const parsed = parseMdxFile(file!);
    expect(parsed.nodeTypes.some((type) => type.startsWith("mdx"))).toBe(
      false,
    );
    expect(parsed.nodeTypes).not.toContain("html");
  });

  it("preserves the original invalid date with a warning", async () => {
    const input = textInput(
      "generic-csv",
      "Title,Body,Date\nDated,<p>Body</p>,2024-13-40\n",
    );
    const result = await runMigration(input, { collection: "posts" });
    expect(result.records[0]?.status).toBe("converted_with_warnings");
    expect(result.records[0]?.diagnostics.map((item) => item.code)).toContain(
      "INVALID_DATE",
    );
    const file = result.files.find(
      (item) => item.path === "content/posts/dated.mdx",
    );
    expect(parseMdxFile(file!).data.date).toBe("2024-13-40");
  });

  it("reports redirect conflicts and loops without emitting invalid redirects", async () => {
    const conflict = textInput(
      "generic-csv",
      "Title,Body,Handle,URL\nA,<p>A</p>,a,https://site.example/old\nB,<p>B</p>,b,https://site.example/old\n",
    );
    const conflictResult = await runMigration(conflict, {
      collection: "posts",
    });
    expect(conflictResult.redirects).toHaveLength(0);
    expect(conflictResult.diagnostics.map((item) => item.code)).toContain(
      "REDIRECT_CONFLICT",
    );

    const loop = textInput(
      "generic-csv",
      "Title,Body,Handle,URL\nA,<p>A</p>,a,https://site.example/blog/b\nB,<p>B</p>,b,https://site.example/blog/a\n",
    );
    const loopResult = await runMigration(loop, { collection: "posts" });
    expect(loopResult.redirects).toHaveLength(0);
    expect(loopResult.diagnostics.map((item) => item.code)).toContain(
      "REDIRECT_LOOP",
    );
  });

  it("rejects unsafe redirect URL prefixes", async () => {
    await expect(
      runMigration(shopify, {
        collection: "posts",
        postUrlPrefix: "https://evil.example",
      }),
    ).rejects.toMatchObject({ code: "INVALID_URL_PREFIX" });
    await expect(
      runMigration(shopify, {
        collection: "posts",
        postUrlPrefix: "/blog?next=//evil.example",
      }),
    ).rejects.toMatchObject({ code: "INVALID_URL_PREFIX" });
  });

  it("never calls fetch or XHR while converting", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    try {
      await runMigration(shopify, { collection: "posts" });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("is deterministic across runs and ZIP generation", async () => {
    const first = await runMigration(shopify, { collection: "posts" });
    const second = await runMigration(shopify, { collection: "posts" });
    expect(first.files).toEqual(second.files);
    expect(first.manifest).toEqual(second.manifest);
    expect(first.sourceHash).toBe(second.sourceHash);
    expect(buildZip(first.files)).toEqual(buildZip(second.files));
  });
});

describe("input safety", () => {
  it("rejects a mismatched source and empty input", async () => {
    await expect(
      runMigration(
        {
          source: "shopify-blog-csv",
          fileName: "wrong.csv",
          bytes: new TextEncoder().encode("<html>not a csv</html>"),
        },
        { collection: "posts" },
      ),
    ).rejects.toMatchObject({ code: "SOURCE_MISMATCH" });
    await expect(
      runMigration(
        {
          source: "generic-csv",
          fileName: "empty.csv",
          bytes: new Uint8Array(),
        },
        { collection: "posts" },
      ),
    ).rejects.toMatchObject({ code: "SOURCE_EMPTY" });
  });
});
