import { describe, expect, it } from "vitest";

import { getBlogKeywords } from "./blog-metadata";

describe("getBlogKeywords", () => {
  it("uses deduplicated seo terms when present", () => {
    expect(
      getBlogKeywords({
        title: "Claude Opus 5.6 Prompting Guide",
        seo: ["opus 5.6 prompt", "opus 5.6 prompt", "claude opus 5.6"],
        tags: ["fallback"],
        category: "AI Engineering",
      }),
    ).toBe("opus 5.6 prompt, claude opus 5.6");
  });

  it("falls back to tags before the title", () => {
    expect(
      getBlogKeywords({
        title: "Fallback Title",
        tags: ["Prompt Engineering", "Anthropic"],
        category: "AI Engineering",
      }),
    ).toBe("Prompt Engineering, Anthropic");
  });

  it("uses the title when seo and tags are missing", () => {
    expect(getBlogKeywords({ title: "Fallback Title" })).toBe("Fallback Title");
  });
});
