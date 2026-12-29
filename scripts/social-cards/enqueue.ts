import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildPublishingRecords,
  isEditorialMetadata,
  type PublishingRecord,
  type SocialCardMetadata,
} from "@/lib/social-cards";

function argAll(name: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === name && process.argv[i + 1]) {
      out.push(process.argv[i + 1]!);
      i += 1;
    }
  }
  return out;
}

function gh(args: string[]): string {
  return execFileSync("gh", args, { encoding: "utf8" }).trim();
}

function ghJson<T>(args: string[]): T {
  return JSON.parse(gh(args)) as T;
}

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

function normalized(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function excerptForPage(metadata: SocialCardMetadata): string {
  const quote = metadata.selection.quotes[0]?.text;
  if (quote) return quote.slice(0, 90);
  const code = metadata.selection.code?.code;
  if (code) {
    const line = code.split("\n").find((l) => l.trim().length > 12) ?? code;
    return line.trim().slice(0, 60);
  }
  return metadata.selection.statement.slice(0, 90);
}

export async function verifyPublishedMetadata(metadata: SocialCardMetadata): Promise<void> {
  const source = await fetch(metadata.source.canonicalUrl, {
    signal: AbortSignal.timeout(20_000),
  });
  if (!source.ok) throw new Error(`source page not live: ${metadata.source.canonicalUrl} (${source.status})`);
  const page = visibleText(await source.text());
  const needle = normalized(excerptForPage(metadata));
  if (needle.length < 20 || !normalized(page).includes(needle)) {
    throw new Error(`deployed page does not contain the selected content yet: ${metadata.source.canonicalUrl}`);
  }
  for (const set of Object.values(metadata.platforms)) {
    for (const image of set?.images ?? []) {
      const res = await fetch(image.url, {
        method: "HEAD",
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`card image not live: ${image.url} (${res.status})`);
      const type = res.headers.get("content-type") ?? "";
      if (!type.startsWith("image/png")) throw new Error(`card image is not PNG: ${image.url} (${type})`);
    }
  }
}

interface ExistingIssue {
  number: number;
  body: string;
  labels: Array<{ name: string }>;
}

function existingKeySet(issues: ExistingIssue[]): Set<string> {
  const keys = new Set<string>();
  for (const issue of issues) {
    const key = issue.body.match(/\*\*Card key:\*\*\s*`([a-f0-9]+)`/i)?.[1];
    if (!key) continue;
    for (const label of issue.labels) {
      if (label.name.startsWith("platform:")) {
        keys.add(`${key}:${label.name.replace("platform:", "")}`);
      }
    }
  }
  return keys;
}

function createRecord(record: PublishingRecord): string {
  const labelArgs = record.labels.flatMap((label) => ["--label", label]);
  const url = gh([
    "issue",
    "create",
    "--title",
    record.title,
    "--body",
    record.body,
    ...labelArgs,
  ]);
  const match = url.match(/\/issues\/(\d+)/);
  return match?.[0] ?? url;
}

async function main(): Promise<void> {
  const metadataPaths = argAll("--metadata");
  if (metadataPaths.length === 0) {
    throw new Error("usage: social:cards:enqueue --metadata <json> [--metadata <json>] [--dry-run]");
  }
  const dryRun = process.argv.includes("--dry-run");
  const verify = !process.argv.includes("--no-verify");
  const records: PublishingRecord[] = [];
  const metadatas: SocialCardMetadata[] = [];
  for (const path of metadataPaths) {
    const metadata = JSON.parse(readFileSync(resolve(path), "utf8")) as unknown;
    if (!isEditorialMetadata(metadata)) throw new Error(`not editorial card metadata: ${path}`);
    if (verify && !dryRun) await verifyPublishedMetadata(metadata);
    metadatas.push(metadata);
    records.push(...buildPublishingRecords(metadata));
  }
  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          status: "dry-run",
          cardKeys: metadatas.map((m) => m.cardKey),
          records: records.map((r) => ({
            channel: r.channel,
            contentId: r.contentId,
            title: r.title,
            labels: r.labels,
            images: r.images,
            destinationUrl: r.destinationUrl,
          })),
          shareReady: metadatas.map((m) => m.shareReady),
        },
        null,
        2,
      ),
    );
    return;
  }
  const existingIssues = ghJson<ExistingIssue[]>([
    "issue",
    "list",
    "--label",
    "social",
    "--state",
    "all",
    "--limit",
    "500",
    "--json",
    "number,body,labels",
  ]);
  const existing = existingKeySet(existingIssues);
  let created = 0;
  let skipped = 0;
  for (const record of records) {
    const metadata = metadatas.find(
      (m) => m.cardKey === record.cardKey && m.source.slug === record.sourceSlug,
    );
    if (!metadata) throw new Error(`metadata missing for ${record.contentId}`);
    const key = `${metadata.cardKey}:${record.channel}`;
    if (existing.has(key)) {
      skipped += 1;
      console.log(`skip-existing - ${record.channel} #${record.contentId}`);
      continue;
    }
    const url = createRecord(record);
    existing.add(key);
    created += 1;
    console.log(`created - ${record.channel} ${url}`);
  }
  console.log(`done - created=${created} skipped=${skipped}`);
}

const isMain = (process.argv[1] ?? "").endsWith("enqueue.ts");
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
