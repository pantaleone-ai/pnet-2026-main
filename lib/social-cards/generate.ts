import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  CARD_METADATA_ROOT,
  PLATFORM_IDS,
  PLATFORM_SPECS,
  RENDERER_VERSION,
  publicPathToUrl,
  socialCardPath,
  type NativePlatform,
} from "./platforms";
import { buildCopy, buildShareReadyMessages } from "./copy";
import type {
  PlatformCardSet,
  SocialCardMetadata,
  GeneratedCardResult,
} from "./metadata";
import { renderPlatformCards } from "./render";
import { computeCardKey, type CardSource } from "./source";

function isoMonth(nowIso: string): string {
  const date = new Date(nowIso);
  if (Number.isNaN(date.getTime())) throw new Error(`invalid timestamp: ${nowIso}`);
  return `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function validatePng(bytes: Uint8Array, width: number, height: number): void {
  const sig = "89504e470d0a1a0a";
  const actualSig = Buffer.from(bytes.subarray(0, 8)).toString("hex");
  if (actualSig !== sig) throw new Error("renderer did not return a PNG");
  const buf = Buffer.from(bytes);
  const actualWidth = buf.readUInt32BE(16);
  const actualHeight = buf.readUInt32BE(20);
  if (actualWidth !== width || actualHeight !== height) {
    throw new Error(
      `wrong image size: expected ${width}x${height}, got ${actualWidth}x${actualHeight}`,
    );
  }
}

export interface GenerateForSourceInput {
  rootDir: string;
  outputRoot?: string;
  source: CardSource;
  now?: string;
  force?: boolean;
}

export async function generateForSource(
  input: GenerateForSourceInput,
): Promise<GeneratedCardResult> {
  const { rootDir, source } = input;
  const outputRoot = input.outputRoot ?? rootDir;
  const now = input.now ?? new Date().toISOString();
  if (!source.eligible && !input.force) {
    throw new Error(`source not eligible for social cards: ${source.eligibilityReason}`);
  }
  const cardKey = computeCardKey(source);
  const yyyymm = isoMonth(now);
  const filesWritten: string[] = [];
  const platforms: Partial<Record<NativePlatform, PlatformCardSet>> = {};
  const skipped: Array<{ platform: NativePlatform; reason: string }> = [];

  for (const platform of PLATFORM_IDS) {
    const cards = await renderPlatformCards(platform, source);
    if (cards.length === 0) {
      skipped.push({ platform, reason: "no card fits this format at a legible size" });
      continue;
    }
    const spec = PLATFORM_SPECS[platform];
    const images = [];
    for (const card of cards) {
      validatePng(card.png, spec.width, spec.height);
      const publicPath = socialCardPath(
        source.sourceType,
        source.slug,
        cardKey,
        platform,
        card.template,
        card.index,
      );
      const destination = join(outputRoot, publicPath);
      mkdirSync(dirname(destination), { recursive: true });
      writeFileSync(destination, card.png);
      filesWritten.push(publicPath);
      images.push({
        template: card.template,
        index: card.index,
        publicPath,
        url: publicPathToUrl(publicPath),
        width: spec.width,
        height: spec.height,
      });
    }
    platforms[platform] = {
      width: spec.width,
      height: spec.height,
      images,
      copy: buildCopy(source, platform, yyyymm),
    };
  }

  const primaryImage =
    platforms.instagram?.images[0]?.url ??
    platforms.facebook?.images[0]?.url ??
    platforms.x?.images[0]?.url;
  if (!primaryImage) {
    throw new Error("no usable card could be rendered from this source");
  }
  const shareReady = buildShareReadyMessages(source, primaryImage);
  const metadata: SocialCardMetadata = {
    schemaVersion: 1,
    sourceType: source.sourceType,
    source: {
      slug: source.slug,
      title: source.title,
      description: source.description,
      canonicalUrl: source.canonicalUrl,
      sourceVersion: source.sourceVersion,
      filePath: source.relativePath,
    },
    cardKey,
    rendererVersion: RENDERER_VERSION,
    generatedAt: now,
    selection: {
      quotes: source.quotes,
      ...(source.code ? { code: source.code } : {}),
      statement: source.statement,
    },
    platforms,
    shareReady,
    generation: { status: "generated", skipped },
  };
  const metadataPath = `${CARD_METADATA_ROOT}/${source.sourceType}/${source.slug}.json`;
  const destination = join(outputRoot, metadataPath);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, `${JSON.stringify(metadata, null, 2)}\n`);
  filesWritten.push(metadataPath);
  return { metadata, metadataPath, filesWritten };
}
