import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { parseSocialIssueBody } from "@/lib/social-growth/issue-body";
import {
  PLATFORM_SPECS,
  buildPublishingRecords,
  generateForSource,
  loadContentFile,
  normalizeQuote,
  splitCodeIntoPages,
  verifyQuote,
} from "@/lib/social-cards";

const ROOT = process.cwd();
const tmp = mkdtempSync(join(tmpdir(), "pnet-social-cards-"));

afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function pngSize(buf: Uint8Array): { width: number; height: number } {
  expect(Buffer.from(buf.subarray(0, 8)).toString("hex")).toBe(
    "89504e470d0a1a0a",
  );
  const view = Buffer.from(buf);
  return { width: view.readUInt32BE(16), height: view.readUInt32BE(20) };
}

describe("social cards", () => {
  it("uses the exact required platform sizes", () => {
    expect(PLATFORM_SPECS.instagram).toMatchObject({
      width: 1080,
      height: 1350,
    });
    expect(PLATFORM_SPECS.facebook).toMatchObject({
      width: 1200,
      height: 630,
    });
    expect(PLATFORM_SPECS.pinterest).toMatchObject({
      width: 1000,
      height: 1500,
    });
    expect(PLATFORM_SPECS.x).toMatchObject({ width: 1200, height: 675 });
    expect(PLATFORM_SPECS.linkedin).toMatchObject({
      width: 1200,
      height: 627,
    });
  });

  it("selects exact snippet code and preserves every line when split", () => {
    const source = loadContentFile(
      ROOT,
      "features/ai-snippets/content/cloudflare-workers-cache-headers.mdx",
    );
    expect(source.eligible).toBe(true);
    expect(source.code?.language).toBe("typescript");
    expect(source.code?.code).toContain("export function withEdgeCache");
    const file = readFileSync(
      join(ROOT, "features/ai-snippets/content/cloudflare-workers-cache-headers.mdx"),
      "utf8",
    );
    expect(file).toContain(source.code!.code);
    const pages = splitCodeIntoPages(source.code!.code, 5);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.join("\n")).toBe(source.code!.code);
  });

  it("selects and verifies blog quotations without changing wording", () => {
    const source = loadContentFile(
      ROOT,
      "features/blog/content/agentdna-enterprise-ai-agent-infrastructure.mdx",
    );
    expect(source.eligible).toBe(false);
    expect(source.quotes.length).toBeGreaterThan(0);
    expect(source.quotes.length).toBeLessThanOrEqual(2);
    for (const q of source.quotes) {
      expect(verifyQuote(q.sourceMarkdown, q.text)).toBe(true);
      expect(normalizeQuote(q.text)).toBe(normalizeQuote(q.text).trim());
    }
  });

  it("rejects a quotation that was rewritten", () => {
    const raw = "Cloudflare Workers charge CPU time only while code is running.";
    expect(verifyQuote(raw, raw)).toBe(true);
    expect(
      verifyQuote(raw, "Cloudflare Workers charge CPU time only while code executes."),
    ).toBe(false);
  });

  it("keeps unicode punctuation and inline code exact", () => {
    const raw =
      "The rule is simple: `Cache-Control` and `Cache-Tag` belong together — never on error responses.";
    const normalized = normalizeQuote(raw);
    expect(normalized).toBe(
      "The rule is simple: Cache-Control and Cache-Tag belong together — never on error responses.",
    );
    expect(verifyQuote(raw, normalized)).toBe(true);
  });

  it("does not strip arithmetic asterisks as markdown emphasis", () => {
    const raw = "A cache hit costs 2 * 3 * 4 units, not a rewrite.";
    expect(normalizeQuote(raw)).toBe(raw);
    expect(verifyQuote(raw, "A cache hit costs 2 * 3 * 4 units.")).toBe(false);
  });

  it("registers Pantaleone in the social product and platform matrices", async () => {
    const { strategyFor } = await import("@/config/social-growth/product-matrix");
    const { APP_PLATFORM_FIT } = await import("@/config/social-growth/platform-matrix");
    expect(strategyFor("pantaleone")?.domain).toBe("https://www.pantaleone.net");
    for (const platform of ["instagram", "facebook", "pinterest", "x", "linkedin"]) {
      expect(APP_PLATFORM_FIT.pantaleone?.[platform]).toBeTruthy();
    }
  });

  it("generates audit-safe editorial copy for a real blog and snippet", async () => {
    const { buildCopy } = await import("@/lib/social-cards/copy");
    const { auditSocialCopy } = await import("@/lib/social-growth/social-audit");
    const blog = loadContentFile(
      ROOT,
      "features/blog/content/how-to-reduce-cloudflare-workers-cpu-time.mdx",
    );
    const snippet = loadContentFile(
      ROOT,
      "features/ai-snippets/content/cloudflare-workers-cache-headers.mdx",
    );
    for (const source of [blog, snippet]) {
      for (const platform of [
        "instagram",
        "facebook",
        "pinterest",
        "x",
        "linkedin",
      ] as const) {
        const copy = buildCopy(source, platform, "202612");
        const result = await auditSocialCopy({
          hook: copy.hook,
          body: copy.body,
          cta: copy.cta,
          platform,
          sourceAsset: source.canonicalUrl,
          destinationUrl: copy.destinationUrl,
          campaignId: copy.campaignId,
          creativeId: copy.creativeId,
        });
        expect(result.verdict, `${source.slug}/${platform}: ${result.reasons.join("; ")}`).not.toBe("fail");
      }
    }
  });

  it("extracts editorial metadata and images from an issue body", async () => {
    const { editorialIssueMeta } = await import("@/lib/social-cards/editorial");
    const meta = editorialIssueMeta(
      "**Source type:** `editorial-card`\n**Card key:** `abc123`\n**Canonical URL:** `https://www.pantaleone.net/blog/x`\n**Images:** `https://www.pantaleone.net/a.png`\n**Images:** `https://www.pantaleone.net/b.png`",
    );
    expect(meta).toMatchObject({
      isEditorial: true,
      cardKey: "abc123",
      canonicalUrl: "https://www.pantaleone.net/blog/x",
      images: [
        "https://www.pantaleone.net/a.png",
        "https://www.pantaleone.net/b.png",
      ],
    });
  });

  it("generates immutable per-platform PNGs, metadata, and share-ready messages", async () => {
    const outRoot = join(tmp, "out");
    const source = loadContentFile(
      ROOT,
      "features/ai-snippets/content/cloudflare-workers-cache-headers.mdx",
    );
    const result = await generateForSource({
      rootDir: ROOT,
      outputRoot: outRoot,
      source,
      now: "2026-12-28T00:00:00.000Z",
    });
    expect(result.metadata.cardKey).toMatch(/^[a-f0-9]{12}$/);
    expect(result.metadata.source.canonicalUrl).toBe(
      "https://www.pantaleone.net/ai-snippets/cloudflare-workers-cache-headers",
    );
    expect(Object.keys(result.metadata.platforms)).toEqual(
      expect.arrayContaining([
        "instagram",
        "facebook",
        "pinterest",
        "x",
        "linkedin",
      ]),
    );
    for (const [platform, set] of Object.entries(result.metadata.platforms)) {
      expect(set.images.length).toBeGreaterThan(0);
      for (const image of set.images) {
        expect(image.publicPath).toContain(`/${platform}/`);
        expect(image.publicPath).toContain(result.metadata.cardKey);
        const bytes = readFileSync(join(outRoot, image.publicPath));
        const size = pngSize(bytes);
        expect(size.width).toBe(
          PLATFORM_SPECS[platform as keyof typeof PLATFORM_SPECS].width,
        );
        expect(size.height).toBe(
          PLATFORM_SPECS[platform as keyof typeof PLATFORM_SPECS].height,
        );
      }
      expect(set.copy.destinationUrl).toContain("utm_source=");
      expect(set.copy.destinationUrl).toContain(
        `utm_source=${platform}`,
      );
      expect(set.images[0]!.url).toMatch(
        /^https:\/\/www\.pantaleone\.net\/social-cards\//,
      );
    }
    const ig = result.metadata.platforms.instagram!;
    expect(ig.images.length).toBeGreaterThanOrEqual(2);
    expect(ig.images.length).toBeLessThanOrEqual(10);
    expect(result.metadata.shareReady.sms.text).toContain(
      result.metadata.source.canonicalUrl,
    );
    expect(result.metadata.shareReady.sms.text).toContain(
      ig.images[0]!.url,
    );
    expect(result.metadata.shareReady.imessage.text).toContain(
      result.metadata.source.canonicalUrl,
    );
    const saved = JSON.parse(
      readFileSync(join(outRoot, result.metadataPath), "utf8"),
    );
    expect(saved.cardKey).toBe(result.metadata.cardKey);
  }, 30_000);

  it("builds one valid queued record per native channel and never auto-approves", () => {
    const source = loadContentFile(
      ROOT,
      "features/ai-snippets/content/cloudflare-workers-cache-headers.mdx",
    );
    return generateForSource({
      rootDir: ROOT,
      outputRoot: join(tmp, "records"),
      source,
      now: "2026-12-28T00:00:00.000Z",
    }).then(({ metadata }) => {
      const records = buildPublishingRecords(metadata);
      expect(records.map((r) => r.channel)).toEqual([
        "instagram",
        "facebook",
        "pinterest",
        "x",
        "linkedin",
      ]);
      for (const record of records) {
        expect(record.labels).toContain("social");
        expect(record.labels).toContain("site:pantaleone");
        expect(record.labels).toContain(`platform:${record.channel}`);
        expect(record.labels).toContain("status:queued");
        expect(record.labels).not.toContain("publish:approved");
        const parsed = parseSocialIssueBody(record.body);
        expect(parsed.appId).toBe("pantaleone");
        expect(parsed.platform).toBe(record.channel);
        expect(parsed.destinationUrl).toContain(
          `utm_source=${record.channel}`,
        );
        expect(parsed.sourceAsset).toBe(metadata.source.canonicalUrl);
        expect(record.body).toContain("**Source type:** `editorial-card`");
        expect(record.body).toContain(`**Card key:** \`${metadata.cardKey}\``);
        expect(record.body).toContain("**Images:**");
        expect(record.images.length).toBeGreaterThan(0);
      }
    });
  }, 30_000);

  it("handles a long code sample by creating more than one code card", async () => {
    const longCode = Array.from(
      { length: 45 },
      (_, i) => `export const value${i} = "line-${i}";`,
    ).join("\n");
    const file = join(tmp, "long-snippet.mdx");
    writeFileSync(
      file,
      `---\ntitle: "Long example"\ndescription: "A deliberately long code sample."\ndate: "2026-12-28"\nstatus: "published"\nlanguage: "typescript"\ntopics:\n  - slate\n---\n\n## Example\n\n\`\`\`ts\n${longCode}\n\`\`\`\n`,
    );
    const source = loadContentFile(ROOT, file);
    const result = await generateForSource({
      rootDir: ROOT,
      outputRoot: join(tmp, "long"),
      source,
      now: "2026-12-28T00:00:00.000Z",
    });
    expect(
      result.metadata.platforms.instagram!.images.filter((i) =>
        i.publicPath.includes("/code-"),
      ).length,
    ).toBeGreaterThan(1);
    expect(result.metadata.selection.code?.code).toBe(longCode);
  }, 30_000);
});
