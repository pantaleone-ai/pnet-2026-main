import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  generateForSource,
  loadContentBySlug,
  loadContentFile,
  type NativePlatform,
  type SourceType,
} from "@/lib/social-cards";

function args(name: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === name) {
      const value = process.argv[i + 1];
      if (!value || value.startsWith("--")) throw new Error(`missing value for ${name}`);
      out.push(value);
      i += 1;
    }
  }
  return out;
}

function arg(name: string): string | undefined {
  return args(name)[0];
}

function flag(name: string): boolean {
  return process.argv.includes(name);
}

function sourceType(value: string | undefined): SourceType | undefined {
  if (!value) return undefined;
  if (value === "blog" || value === "snippet") return value;
  throw new Error(`--type must be blog or snippet, got ${value}`);
}

async function generate(): Promise<void> {
  const rootDir = resolve(arg("--root") ?? process.cwd());
  const force = flag("--force");
  const now = arg("--now") ?? new Date().toISOString();
  const files = args("--file");
  const loaders: Array<() => ReturnType<typeof loadContentFile>> = [];
  if (files.length > 0) {
    for (const file of files) loaders.push(() => loadContentFile(rootDir, file));
  } else {
    const slug = arg("--slug");
    const type = sourceType(arg("--type"));
    if (!slug || !type) {
      throw new Error("usage: social:cards generate --type blog|snippet --slug <slug> | --file <mdx> [--force]");
    }
    loaders.push(() => loadContentBySlug(rootDir, type, slug));
  }
  let generated = 0;
  for (const load of loaders) {
    const source = load();
    const forcePreview = force && source.sourceType === "blog";
    if (!source.eligible && !forcePreview) {
      console.log(
        JSON.stringify({
          status: "skipped",
          source: `${source.sourceType}/${source.slug}`,
          reason: source.eligibilityReason,
        }),
      );
      continue;
    }
    const result = await generateForSource({
      rootDir,
      outputRoot: rootDir,
      source,
      now,
      force: forcePreview,
    });
    generated += 1;
    console.log(
      JSON.stringify({
        status: "generated",
        source: `${source.sourceType}/${source.slug}`,
        cardKey: result.metadata.cardKey,
        metadataPath: result.metadataPath,
        files: result.filesWritten,
        platforms: Object.keys(result.metadata.platforms),
      }),
    );
  }
  if (generated === 0) console.log(JSON.stringify({ status: "no-eligible-content" }));
}

function inspect(): void {
  const rootDir = resolve(arg("--root") ?? process.cwd());
  const slug = arg("--slug");
  const type = sourceType(arg("--type"));
  if (!slug || !type) throw new Error("usage: social:cards inspect --type blog|snippet --slug <slug>");
  const path = join(rootDir, "config/social-cards", type, `${slug}.json`);
  if (!existsSync(path)) {
    const source = loadContentBySlug(rootDir, type, slug);
    console.log(
      JSON.stringify({
        status: "not-generated",
        eligible: source.eligible,
        reason: source.eligibilityReason,
        quotes: source.quotes.length,
        code: Boolean(source.code),
      }),
    );
    return;
  }
  const metadata = JSON.parse(readFileSync(path, "utf8")) as {
    cardKey: string;
    source: { canonicalUrl: string };
    platforms: Partial<Record<NativePlatform, { images: Array<{ url: string }> }>>;
    shareReady: unknown;
    generation?: { skipped: unknown[] };
  };
  console.log(
    JSON.stringify(
      {
        status: "generated",
        cardKey: metadata.cardKey,
        canonicalUrl: metadata.source.canonicalUrl,
        platforms: Object.fromEntries(
          Object.entries(metadata.platforms).map(([platform, set]) => [
            platform,
            set?.images.map((image) => image.url) ?? [],
          ]),
        ),
        skipped: metadata.generation?.skipped ?? [],
        shareReady: metadata.shareReady,
      },
      null,
      2,
    ),
  );
}

async function main(): Promise<void> {
  const command = process.argv[2] ?? "generate";
  if (command === "generate") return generate();
  if (command === "inspect") return inspect();
  throw new Error(`unknown social:cards command: ${command}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
