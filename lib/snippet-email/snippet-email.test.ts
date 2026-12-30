import matter from "gray-matter";
import { describe, expect, it } from "vitest";
import { aiSnippetSchema } from "@/config/schemas/base-schemas";
import {
  deriveSnippetSlug,
  parseSnippetEmail,
  type SnippetEmailPayload,
} from "@/lib/snippet-email";

const base: SnippetEmailPayload = {
  from: "Matt <matt@pantaleone.net>",
  to: "snippets@pantaleone.net",
  subject: "Upsert a record in Cloudflare D1",
  text: [
    "Insert or update a D1 row in one statement using SQLite ON CONFLICT.",
    "",
    "## Keep writes idempotent with ON CONFLICT",
    "",
    "Use `ON CONFLICT` so retries do not create duplicate rows.",
    "",
    "```sql",
    "INSERT INTO snippets (id, value) VALUES (?, ?)",
    "ON CONFLICT(id) DO UPDATE SET value = excluded.value;",
    "```",
  ].join("\n"),
  messageId: "<msg-1@example.com>",
  date: "2026-12-29T10:00:00Z",
};

function parse(overrides: Partial<SnippetEmailPayload> = {}, options = {}) {
  return parseSnippetEmail(
    { ...base, ...overrides },
    {
      allowedSenders: ["matt@pantaleone.net", "mattpantaleone@gmail.com"],
      now: "2026-12-29T12:00:00Z",
      existingSlugs: ["cloudflare-workers-cache-headers"],
      ...options,
    },
  );
}

describe("snippet email parser", () => {
  it("builds valid MDX with derived description, language and topics", () => {
    const result = parse();
    expect(result.ok, result.ok ? "" : result.message).toBe(true);
    if (!result.ok) return;
    expect(result.draft.slug).toBe("upsert-a-record-in-cloudflare-d1");
    expect(result.draft.description).toBe(
      "Insert or update a D1 row in one statement using SQLite ON CONFLICT.",
    );
    expect(result.draft.language).toBe("sql");
    expect(result.draft.topics).toEqual(
      expect.arrayContaining(["cloudflare", "data-engineering"]),
    );
    expect(result.draft.body.startsWith("## Keep writes idempotent")).toBe(true);
    expect(result.draft.body).not.toContain(
      "Insert or update a D1 row in one statement",
    );
    const parsed = matter(result.draft.markdown);
    expect(parsed.content).toContain("## Keep writes idempotent");
    expect(parsed.content).toContain("ON CONFLICT(id) DO UPDATE");
    const fm = aiSnippetSchema.parse(parsed.data);
    expect(fm.title).toBe("Upsert a record in Cloudflare D1");
    expect(fm.status).toBe("published");
    expect(fm.date).toBe("2026-12-29");
    expect(fm.language).toBe("sql");
    expect(fm.topics.length).toBeGreaterThan(0);
    expect(result.draft.branchName).toMatch(/^snippet-email\/[a-f0-9]{8}-upsert-a-record-in-cloudflare-d1$/);
  });

  it("accepts explicit control lines and preserves HTML code blocks", () => {
    const result = parse({
      text: "",
      html: [
        "<div>Description: A typed Worker response helper.</div>",
        "<div>Language: typescript</div>",
        "<div>Topics: cloudflare, nextjs</div>",
        "<div>Related: cloudflare-workers-cache-headers</div>",
        "<h2>Type a response helper</h2>",
        "<p>Keep the return type explicit.</p>",
        '<pre><code class="language-ts">export function makeResponse(): Response {\n  return new Response(&quot;ok&quot;);\n}</code></pre>',
        '<blockquote class="gmail_quote">On Mon, someone wrote: quoted history</blockquote>',
      ].join(""),
    });
    expect(result.ok, result.ok ? "" : result.message).toBe(true);
    if (!result.ok) return;
    expect(result.draft.description).toBe("A typed Worker response helper.");
    expect(result.draft.language).toBe("typescript");
    expect(result.draft.topics).toEqual(["cloudflare", "nextjs"]);
    expect(result.draft.related).toEqual(["cloudflare-workers-cache-headers"]);
    expect(result.draft.body).toContain("```typescript");
    expect(result.draft.body).toContain('return new Response("ok");');
    expect(result.draft.body).not.toContain("quoted history");
  });

  it("accepts heading-first emails with no explicit description and derives one", () => {
    const result = parse({
      subject: "Upsert a record in AI-Engineering",
      text: [
        "## Meta Muse Video 2 generates up to 30 seconds of 720p video with native dialogue and sound. For realism, write five blocks in order: a genre line, a look-and-texture paragraph, sound and dialogue rules, five timestamped beats, and an ending line.",
        "",
        "## Muse Video 2 is an incredible model",
        "",
        "### Prompt to generate a cinematic video clip",
        "",
        "```md",
        "Generate a 16:9 cinematic video shot on 35mm film.",
        "```",
        "",
        "### Avoid / negative prompt:",
        "",
        "```md",
        "No modern aircraft, no digital screens, no text, watermarks, or subtitles.",
        "```",
      ].join("\n"),
    });
    expect(result.ok, result.ok ? "" : result.message).toBe(true);
    if (!result.ok) return;
    expect(result.draft.language).toBe("markdown");
    expect(result.draft.topics).toContain("ai-engineering");
    expect(result.draft.description.length).toBeGreaterThan(20);
    expect(result.draft.description.length).toBeLessThanOrEqual(320);
    expect(result.draft.description).toContain("Meta Muse Video 2");
    expect(result.draft.body.startsWith("## Meta Muse Video 2")).toBe(true);
    expect(result.draft.body).toContain("## Muse Video 2 is an incredible model");
    expect(result.draft.body).toContain("Generate a 16:9 cinematic video");
  });

  it("strips quoted history outside fenced code", () => {
    const result = parse({
      text: `${base.text}\n\nOn Mon, Dec 29, 2026 at 9:00 AM Someone <a@b.com> wrote:\n> old quoted message\n> second line`,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.draft.body).toContain("ON CONFLICT(id)");
    expect(result.draft.body).not.toContain("old quoted message");
  });

  it("rejects unknown senders without content", () => {
    const result = parse({ from: "attacker@example.com" });
    expect(result).toMatchObject({ ok: false, code: "sender_not_allowed" });
  });

  it("rejects auto-submitted mail", () => {
    const result = parse({ headers: { "Auto-Submitted": "auto-replied" } });
    expect(result).toMatchObject({ ok: false, code: "ignored_automated" });
  });

  it("rejects replies and forwards", () => {
    expect(parse({ subject: "Re: Upsert a record" })).toMatchObject({
      ok: false,
      code: "reply_or_forward",
    });
    expect(parse({ subject: "Fwd: Upsert a record" })).toMatchObject({
      ok: false,
      code: "reply_or_forward",
    });
  });

  it("rejects bodies without a fenced code block", () => {
    const result = parse({
      text: "A short paragraph.\n\n## A heading\n\nNo code here.",
    });
    expect(result).toMatchObject({ ok: false, code: "missing_code" });
  });

  it("rejects a missing H2 heading", () => {
    const result = parse({
      text: "A description.\n\n```ts\nconst x = 1;\n```",
    });
    expect(result).toMatchObject({ ok: false, code: "missing_heading" });
  });

  it("rejects unknown topics and related slugs with actionable messages", () => {
    const badTopic = parse({
      text: `Topics: not-a-topic\n\n${base.text}`,
    });
    expect(badTopic).toMatchObject({ ok: false, code: "invalid_topic" });
    if (!badTopic.ok) expect(badTopic.message).toContain("cloudflare");

    const badRelated = parse({
      text: `Related: missing-snippet\n\n${base.text}`,
    });
    expect(badRelated).toMatchObject({ ok: false, code: "invalid_related" });
  });

  it("rejects MDX imports, exports and raw HTML outside code", () => {
    expect(
      parse({
        text: base.text!.replace(
          "## Keep writes idempotent",
          "import x from 'y'\n\n## Keep writes idempotent",
        ),
      }),
    ).toMatchObject({ ok: false, code: "unsafe_mdx" });
    expect(
      parse({
        text: base.text!.replace(
          "Use `ON CONFLICT`",
          "<script>alert(1)</script>\n\nUse `ON CONFLICT`",
        ),
      }),
    ).toMatchObject({ ok: false, code: "unsafe_mdx" });
  });

  it("rejects slug collisions and oversized messages", () => {
    expect(
      parse({ subject: "Cloudflare Workers cache headers" }, {
        existingSlugs: ["cloudflare-workers-cache-headers"],
      }),
    ).toMatchObject({ ok: false, code: "slug_collision" });
    expect(
      parse({ text: `${base.text}\n${"x".repeat(51 * 1024)}` }),
    ).toMatchObject({ ok: false, code: "too_large" });
  });

  it("derives stable slugs deterministically", () => {
    expect(deriveSnippetSlug("Upsert a record in Cloudflare D1")).toBe(
      "upsert-a-record-in-cloudflare-d1",
    );
    expect(deriveSnippetSlug("  Hello, World!  ")).toBe("hello-world");
  });
});
