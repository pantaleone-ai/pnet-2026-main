import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const LLMS_ROUTES_DIR = join(process.cwd(), "app/(llms)");

function getRouteFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name === "route.ts")
    .map((entry) => join(entry.parentPath, entry.name));
}

describe("machine-readable Markdown routes", () => {
  const markdownRoutes = getRouteFiles(LLMS_ROUTES_DIR).filter((file) =>
    readFileSync(file, "utf8").includes(
      '"Content-Type": "text/markdown;charset=utf-8"',
    ),
  );

  it("exist", () => {
    expect(markdownRoutes.length).toBeGreaterThanOrEqual(16);
  });

  it("stays crawlable for AI but excluded from search indexing", () => {
    for (const file of markdownRoutes) {
      const source = readFileSync(file, "utf8");
      expect(source, file).toContain('"X-Robots-Tag": "noindex"');
    }
  });
});
