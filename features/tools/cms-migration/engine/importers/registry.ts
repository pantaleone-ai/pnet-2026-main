import { parseCsvTable } from "../adapters/csv";
import {
  MigrationError,
  type AdapterResult,
  type ImportDetection,
  type MigrationInput,
  type MigrationOptions,
  type MigrationSource,
  type SourceInspection,
} from "../types";
import { genericCsvAdapter } from "./adapters/generic-csv";
import { genericJsonAdapter } from "./adapters/generic-json";
import { shopifyBlogAdapter } from "./adapters/shopify-blog";
import { squarespaceAdapter } from "./adapters/squarespace";
import { webflowAdapter } from "./adapters/webflow";
import { wixAdapter } from "./adapters/wix";
import { wordpressAdapter } from "./adapters/wordpress";
import { detectFormatFromText } from "./detection";
import { validateAdapterResult } from "./schema";
import type {
  ImportAdapter,
  ImportContext,
} from "./types";

const ADAPTERS: ImportAdapter[] = [
  wordpressAdapter,
  wixAdapter,
  webflowAdapter,
  squarespaceAdapter,
  shopifyBlogAdapter,
  genericCsvAdapter,
  genericJsonAdapter,
];

const ADAPTER_BY_ID = new Map<MigrationSource, ImportAdapter>(
  ADAPTERS.map((adapter) => [adapter.id, adapter]),
);

const CONFIDENCE_SCORE = {
  high: 3,
  medium: 2,
  low: 1,
} as const;

export function getImportAdapter(source: MigrationSource): ImportAdapter {
  const adapter = ADAPTER_BY_ID.get(source);
  if (!adapter) {
    throw new MigrationError(
      "SOURCE_UNSUPPORTED",
      `Unsupported migration source: ${String(source)}.`,
    );
  }
  return adapter;
}

function contextFor(
  input: MigrationInput,
  text: string,
  options?: MigrationOptions,
): ImportContext {
  let csvHeaders: string[] | undefined;
  if (detectFormatFromText(text) === "csv") {
    try {
      csvHeaders = parseCsvTable(text).headers;
    } catch {
      csvHeaders = undefined;
    }
  }
  return { input, text, options, csvHeaders };
}

export function detectImportFromText(
  input: MigrationInput,
  text: string,
): ImportDetection {
  const format = detectFormatFromText(text);
  if (format === "unknown") {
    return {
      format,
      platform: null,
      confidence: "low",
      evidence: ["File is not recognized as CSV, JSON, or WordPress-compatible XML."],
      needsUserConfirmation: true,
    };
  }
  const context = contextFor(input, text);
  const candidates = ADAPTERS.filter((adapter) =>
    adapter.supportedFormats.includes(format),
  );
  let best:
    | { adapter: ImportAdapter; detection: ImportDetection; score: number }
    | undefined;
  for (const adapter of candidates) {
    let detection: ImportDetection | null;
    try {
      detection = adapter.detect(context);
    } catch {
      detection = null;
    }
    if (!detection) continue;
    const confidence = CONFIDENCE_SCORE[detection.confidence];
    const specific =
      detection.platform && !["generic-csv", "generic-json"].includes(detection.platform)
        ? 1
        : 0;
    const score = confidence * 10 + specific;
    if (!best || score > best.score) {
      best = { adapter, detection, score };
    }
  }
  if (best) return best.detection;
  return {
    format,
    platform: null,
    confidence: "low",
    evidence: ["File format recognized, but no supported platform signature matched."],
    needsUserConfirmation: true,
  };
}

function assertAdapterFormat(
  adapter: ImportAdapter,
  format: ImportDetection["format"],
): void {
  if (adapter.supportedFormats.includes(format)) return;
  throw new MigrationError(
    "SOURCE_MISMATCH",
    `The selected source is ${adapter.label}, but the file format does not match that source.`,
  );
}

export function inspectImportFromText(
  input: MigrationInput,
  text: string,
): SourceInspection {
  const detection = detectImportFromText(input, text);
  const adapter = getImportAdapter(input.source);
  assertAdapterFormat(adapter, detection.format);
  const inspection = adapter.inspect(contextFor(input, text));
  return {
    detectedFormat: detection.format,
    source: input.source,
    sourceLabel: inspection.sourceLabel,
    headers: inspection.headers,
    suggestedMapping: inspection.suggestedMapping,
    recordCount: inspection.recordCount,
    warnings: inspection.warnings,
    detection,
  };
}

export function parseImportFromText(
  input: MigrationInput,
  options: MigrationOptions,
  text: string,
): AdapterResult {
  const format = detectFormatFromText(text);
  const adapter = getImportAdapter(input.source);
  assertAdapterFormat(adapter, format);
  const result = adapter.parse(contextFor(input, text, options));
  adapter.validate?.(result);
  return validateAdapterResult(result);
}
