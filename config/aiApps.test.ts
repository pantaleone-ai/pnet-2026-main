import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { FIRST_PARTY_AI_APPS } from "./aiApps";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("first-party AI apps", () => {
  it("registers both SEO-focused app links", () => {
    expect(
      FIRST_PARTY_AI_APPS.map((app) => ({
        label: app.label,
        href: app.href,
      })),
    ).toEqual([
      { label: "AI CMS Migrator", href: "/tools/cms-migration" },
      { label: "B2B AI Chatbot", href: "/custom-business-chatbot" },
    ]);
    expect(new Set(FIRST_PARTY_AI_APPS.map((app) => app.href)).size).toBe(2);
    expect(
      FIRST_PARTY_AI_APPS.every((app) => app.description.length > 60),
    ).toBe(true);
  });

  it("wires both apps into the footer and AI discovery artifacts", () => {
    expect(read("components/footer/FooterDirectory.tsx")).toContain(
      "FIRST_PARTY_AI_APPS",
    );
    for (const path of [
      "app/(llms)/agents.md/route.ts",
      "app/(llms)/llms.txt/route.ts",
      "app/(llms)/llms-full.txt/route.ts",
      "app/(llms)/index.md/route.ts",
      "app/(llms)/services.md/route.ts",
    ]) {
      expect(read(path), path).toContain("FIRST_PARTY_AI_APPS");
    }
    expect(read("app/(llms)/b2b.md/route.ts")).toContain(
      "/custom-business-chatbot",
    );
    expect(read("app/(llms)/tools/cms-migration.md/route.ts")).toContain(
      "/tools/cms-migration",
    );
    expect(read("app/sitemap.ts")).toContain('"/tools/cms-migration"');
    expect(read("app/sitemap.ts")).toContain('"/custom-business-chatbot"');
    expect(read("lib/seo/ai-discovery.ts")).toContain("/tools/cms-migration");
    expect(read("lib/seo/ai-discovery.ts")).toContain(
      "/custom-business-chatbot",
    );
  });
});
