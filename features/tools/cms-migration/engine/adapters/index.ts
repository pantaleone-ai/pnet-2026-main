import { MAX_INPUT_BYTES } from "../limits";
import {
  getImportAdapter,
  inspectImportFromText,
  parseImportFromText,
} from "../importers/registry";
import { detectFormatFromText } from "../importers/detection";
import {
  MigrationError,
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
  return detectFormatFromText(text);
}

export function sourceLabel(source: MigrationSource): string {
  return getImportAdapter(source).label;
}

export function inspectSource(input: MigrationInput): SourceInspection {
  assertInputSize(input.bytes);
  const text = decodeSource(input.bytes);
  return inspectImportFromText(input, text);
}

export function extractRecords(
  input: MigrationInput,
  options: MigrationOptions,
  text: string,
): AdapterResult {
  return parseImportFromText(input, options, text);
}

export function mappingFromInspection(
  inspection: SourceInspection,
  provided: Partial<CsvMapping> | undefined,
): Partial<CsvMapping> | undefined {
  return provided ?? inspection.suggestedMapping;
}
