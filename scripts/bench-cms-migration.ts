import { runMigration } from "../features/tools/cms-migration/engine/run";

const count = Math.max(1, Number(process.argv[2] ?? "1000"));
const title = "A representative migration record";
const body = `<p>${"This is representative exported body copy with <strong>formatting</strong>, a <a href=\"/blog/another-post\">link</a>, and enough text to exercise the HTML-to-Markdown path. ".repeat(8)}</p><ul><li>First item</li><li>Second item</li></ul>`;
const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
const rows = Array.from({ length: count }, (_, index) => {
  const slug = `post-${String(index + 1)}`;
  return [
    escape(`${title} ${String(index + 1)}`),
    escape(body),
    slug,
    "2024-02-03T10:00:00Z",
    slug === "post-1" ? "" : "https://example.com/blog/post-0",
  ].join(",");
});
const csv = ["Title,Body,Handle,Published At,URL", ...rows].join("\n");
const bytes = new TextEncoder().encode(csv);

async function main() {
  const before = process.memoryUsage();
  const started = performance.now();
  const result = await runMigration(
    { source: "generic-csv", fileName: "benchmark.csv", bytes },
    { collection: "posts" },
  );
  const elapsedMs = performance.now() - started;
  const after = process.memoryUsage();
  const outputBytes = result.files.reduce((sum, file) => sum + file.content.length, 0);

  console.log(
    JSON.stringify(
      {
        records: count,
        inputBytes: bytes.byteLength,
        outputBytes,
        outputFiles: result.files.length,
        status: {
          converted: result.records.filter((record) => record.status === "converted")
            .length,
          warnings: result.records.filter(
            (record) => record.status === "converted_with_warnings",
          ).length,
          failed: result.records.filter((record) => record.status === "failed").length,
        },
        elapsedMs: Math.round(elapsedMs),
        rssBeforeMiB: Math.round(before.rss / 1024 / 1024),
        rssAfterMiB: Math.round(after.rss / 1024 / 1024),
        heapUsedBeforeMiB: Math.round(before.heapUsed / 1024 / 1024),
        heapUsedAfterMiB: Math.round(after.heapUsed / 1024 / 1024),
      },
      null,
      2,
    ),
  );
}

void main();
