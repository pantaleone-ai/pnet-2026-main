import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";

import { sha256Hex } from "./hash";
import { buildZip } from "./package";
import { runMigration } from "./run";
import { fixtureInput } from "./test-utils";

const fixture = fixtureInput("wordpress-wxr", "wordpress-wxr.xml");

describe("migration package", () => {
  it("contains the documented contract and fingerprints every base output", async () => {
    const result = await runMigration(fixture, { collection: "posts" });
    const paths = result.files.map((file) => file.path);
    expect(paths).toEqual([...paths].sort((a, b) => a.localeCompare(b)));

    for (const required of [
      "README.md",
      "manifest.json",
      "migration-report.json",
      "migration-report.md",
      "failed-records.json",
      "redirects/redirects.json",
      "redirects/redirects.csv",
      "redirects/next-config.redirects.mjs",
      "redirects/_redirects",
    ]) {
      expect(paths).toContain(required);
    }

    const manifest = JSON.parse(
      result.files.find((file) => file.path === "manifest.json")!.content,
    ) as {
      input: { fingerprint: string };
      outputs: Array<{ path: string; sha256: string }>;
      records: Array<{ status: string }>;
      engineVersion: string;
    };
    expect(manifest.input.fingerprint).toBe(result.sourceHash);
    expect(manifest.engineVersion).toBe(result.engineVersion);
    expect(manifest.records.map((record) => record.status)).toEqual(
      result.records.map((record) => record.status),
    );

    const files = new Map(result.files.map((file) => [file.path, file.content]));
    expect(manifest.outputs).toHaveLength(result.files.length - 1);
    for (const output of manifest.outputs) {
      expect(output.path).not.toBe("manifest.json");
      expect(await sha256Hex(files.get(output.path)!)).toBe(output.sha256);
    }

    expect(manifest.outputs.some((output) =>
      /time|date|generatedAt/i.test(output.path),
    )).toBe(false);

    const readme = files.get("README.md")!;
    expect(readme).toContain("Copy `content/posts/`");
    expect(readme).toContain("failed-records.json");
    expect(readme).toContain("redirects/_redirects");
    expect(readme).toContain("does not guarantee search rankings");
  });

  it("produces a ZIP with stable file names, bytes, and no directory traversal", async () => {
    const result = await runMigration(fixture, { collection: "posts" });
    const zip = buildZip(result.files);
    const secondZip = buildZip(result.files);
    expect(zip).toEqual(secondZip);

    const unpacked = unzipSync(zip);
    expect(Object.keys(unpacked).sort()).toEqual(
      result.files.map((file) => file.path).sort(),
    );
    for (const file of result.files) {
      expect(new TextDecoder().decode(unpacked[file.path])).toBe(file.content);
      expect(file.path.startsWith("/")).toBe(false);
      expect(file.path.split("/")).not.toContain("..");
    }
  });

  it("includes failed source data and report diagnostics", async () => {
    const input = {
      source: "generic-csv" as const,
      fileName: "bad.csv",
      bytes: new TextEncoder().encode(
        "Title,Body,Handle\n,<p>No title</p>,untitled\nGood,<p>Body</p>,good\n",
      ),
    };
    const result = await runMigration(input, { collection: "posts" });
    const failed = JSON.parse(
      result.files.find((file) => file.path === "failed-records.json")!.content,
    ) as { records: Array<{ sourceId: string; raw: Record<string, string> }> };
    expect(failed.records).toHaveLength(1);
    expect(failed.records[0]?.raw).toMatchObject({ Body: "<p>No title</p>" });
    expect(result.files.some((file) => file.path.includes("untitled"))).toBe(
      false,
    );
    expect(
      result.files.find((file) => file.path === "migration-report.md")?.content,
    ).toContain("Failed: 1");
    expect(result.files.find((file) => file.path === "manifest.json")?.content)
      .not.toContain("No title</p>");
  });
});
