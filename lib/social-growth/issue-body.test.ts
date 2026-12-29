import { describe, expect, it } from "vitest";
import {
  parseSocialIssueBody,
  socialIssueBody,
} from "@/lib/social-growth/issue-body";
import type { SocialContent } from "@/lib/social-growth/content-model";

const base: SocialContent = {
  contentId: "pnt-ig-test",
  appId: "pantaleone",
  platform: "instagram",
  contentType: "carousel",
  pillar: "insight",
  topic: "pantaleone",
  hook: "A test hook",
  body: "A test body.",
  cta: "Read the post",
  destinationUrl: "https://www.pantaleone.net/blog/test",
  campaignId: "PANTALEONE_INSTAGRAM_INSIGHT_BUILDERS_GLOBAL_202612",
  creativeId: "PANTALEONE_QUOTE_INSTAGRAM_V1",
  status: "idea",
  priority: "p2",
  audience: "builders",
  format: "1080x1350 editorial card",
  sourceAsset: "https://www.pantaleone.net/blog/test",
};

describe("social issue body", () => {
  it("does not emit empty inline-code spans for unset optional fields", () => {
    const body = socialIssueBody(base);
    expect(body).not.toContain("``");
    expect(body).toContain("**Publish at:**\n");
    const parsed = parseSocialIssueBody(body);
    expect(parsed.publishAt).toBeUndefined();
    expect(parsed.sourceAsset).toBe("https://www.pantaleone.net/blog/test");
    expect(parsed.hook).toBe("A test hook");
  });

  it("still emits populated publish slots in parseable backticks", () => {
    const body = socialIssueBody({
      ...base,
      publishAt: "2026-12-30T18:00:00Z",
    });
    expect(body).toContain("**Publish at:** `2026-12-30T18:00:00Z`");
    expect(parseSocialIssueBody(body).publishAt).toBe(
      "2026-12-30T18:00:00Z",
    );
  });
});
