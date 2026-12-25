import { parseCsvTable, parseSpreadsheet, suggestCsvMapping } from "./csv";
import { parseWordPressWxr } from "./wordpress-wxr";
import { MAX_INPUT_BYTES } from "../limits";
import {
  MigrationError,
  isCsvSource,
  type AdapterResult,
  type CsvMapping,
  type DetectedFormat,
  type MigrationInput,
  type MigrationOptions,
  type MigrationSource,
  type SourceInspection,
} from "../types";

export function decodeSource(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new MigrationError(
      "SOURCE_ENCODING",
      "The source file is not valid UTF-8 text.",
    );
  }
}

export function assertInputSize(bytes: Uint8Array): void {
  if (bytes.byteLength === 0) {
    throw new MigrationError("SOURCE_EMPTY", "The source file is empty.");
  }
  if (bytes.byteLength > MAX_INPUT_BYTES) {
    throw new MigrationError(
      "SOURCE_TOO_LARGE",
      `The source file is larger than the ${String(
        MAX_INPUT_BYTES / (1024 * 1024),
      )} MiB limit.`,
    );
  }
}

export function detectFormat(text: string): DetectedFormat {
  const trimmed = text.replace(/^\ufeff/, "").trimStart();
  if (!trimmed) return "unknown";
  if (trimmed.startsWith("<")) {
    return /<(?:[a-z0-9_-]+:)?rss[\s>]/i.test(trimmed)
      ? "wordpress-wxr"
      : "unknown";
  }
  return "csv";
}

export function sourceLabel(source: MigrationSource): string {
  if (source === "wordpress-wxr") return "WordPress WXR";
  if (source === "shopify-blog-csv") return "Shopify blog CSV";
  return "Generic CSV";
}

function assertSelectionMatches(
  source: MigrationSource,
  detected: DetectedFormat,
): void {
  if (source === "wordpress-wxr" && detected !== "wordpress-wxr") {
    throw new MigrationError(
      "SOURCE_MISMATCH",
      "The selected source is WordPress WXR, but the file does not look like a WXR export.",
    );
  }
  if (isCsvSource(source) && detected !== "csv") {
    throw new MigrationError(
      "SOURCE_MISMATCH",
      "The selected source is CSV, but the file does not look like CSV text.",
    );
  }
  if (detected === "unknown") {
    throw new MigrationError(
      "SOURCE_UNRECOGNIZED",
      "The file format could not be recognized.",
    );
  }
}

export function inspectSource(input: MigrationInput): SourceInspection {
  assertInputSize(input.bytes);
  const text = decodeSource(input.bytes);
  const detectedFormat = detectFormat(text);
  assertSelectionMatches(input.source, detectedFormat);

  if (input.source === "wordpress-wxr") {
    const parsed = parseWordPressWxr(text);
    return {
      detectedFormat,
      source: input.source,
      sourceLabel: parsed.formatLabel,
      headers: [],
      recordCount: parsed.records.length,
      warnings: (parsed.diagnostics ?? []).map((item) => item.message),
    };
  }

  const { headers, rows } = parseCsvTable(text);
  const warnings: string[] = [];
  if (input.source === "shopify-blog-csv") {
    const mapping = suggestCsvMapping(headers);
    if (!mapping.title || !mapping.content) {
      throw new MigrationError(
        "SHOPIFY_HEADERS_NOT_FOUND",
        "The CSV does not contain the Title and Body (HTML) fields of a Shopify article export.",
      );
    }
  }
  return {
    detectedFormat,
    source: input.source,
    sourceLabel: sourceLabel(input.source),
    headers,
    suggestedMapping: suggestCsvMapping(headers),
    recordCount: rows.length,
    warnings,
  };
}

export function extractRecords(
  input: MigrationInput,
  options: MigrationOptions,
  text: string,
): AdapterResult {
  const detected = detectFormat(text);
  assertSelectionMatches(input.source, detected);
  if (input.source === "wordpress-wxr") {
    return parseWordPressWxr(text);
  }
  return parseSpreadsheet(
    text,
    input.source as "shopify-blog-csv" | "generic-csv",
    options.mapping,
  );
}

export function mappingFromInspection(
  inspection: SourceInspection,
  provided: Partial<CsvMapping> | undefined,
): Partial<CsvMapping> | undefined {
  return provided ?? inspection.suggestedMapping;
}
