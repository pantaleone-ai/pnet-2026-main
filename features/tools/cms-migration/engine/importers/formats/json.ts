import { MigrationError } from "../../types";

export interface JsonTable {
  headers: string[];
  rows: string[][];
  rawRows: Record<string, unknown>[];
  container: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function findRecordArray(
  value: unknown,
): { records: Record<string, unknown>[]; container: string } | null {
  if (Array.isArray(value)) {
    if (value.every(isPlainObject)) {
      return { records: value, container: "root array" };
    }
    return null;
  }
  if (!isPlainObject(value)) return null;
  for (const key of [
    "items",
    "records",
    "data",
    "entries",
    "documents",
    "posts",
    "pages",
    "results",
  ]) {
    const candidate = value[key];
    if (Array.isArray(candidate) && candidate.every(isPlainObject)) {
      return { records: candidate, container: key };
    }
  }
  return null;
}

function flattenValue(
  value: unknown,
  path: string,
  output: Record<string, string>,
  depth: number,
): void {
  if (depth > 4) {
    output[path] = JSON.stringify(value);
    return;
  }
  if (value === null || value === undefined) {
    output[path] = "";
    return;
  }
  if (typeof value === "string") {
    output[path] = value;
    return;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    output[path] = String(value);
    return;
  }
  if (Array.isArray(value)) {
    if (value.every((item) => item === null || typeof item !== "object")) {
      output[path] = value
        .filter((item) => item !== null && item !== undefined)
        .map((item) => String(item))
        .join(", ");
    } else {
      output[path] = JSON.stringify(value);
    }
    return;
  }
  if (typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>);
    if (keys.length === 0) {
      output[path] = "";
      return;
    }
    for (const key of keys) {
      flattenValue(
        (value as Record<string, unknown>)[key],
        path ? `${path}.${key}` : key,
        output,
        depth + 1,
      );
    }
  }
}

export function flattenJsonRecord(
  record: Record<string, unknown>,
): Record<string, string> {
  const result = Object.create(null) as Record<string, string>;
  for (const key of Object.keys(record)) {
    flattenValue(record[key], key, result, 0);
  }
  return result;
}

export function parseJsonTable(text: string): JsonTable {
  let parsed: unknown;
  try {
    parsed = JSON.parse(
      text.replace(/^\ufeff/, "").trim(),
    );
  } catch {
    throw new MigrationError(
      "JSON_INVALID",
      "The file is not valid JSON. Check for trailing commas, comments, or truncated content.",
    );
  }
  const found = findRecordArray(parsed);
  if (!found) {
    throw new MigrationError(
      "JSON_RECORDS_NOT_FOUND",
      "No supported record array was found. Use a JSON array of objects or an object with records under items, records, data, entries, documents, posts, pages, or results.",
    );
  }
  const flattened = found.records.map(flattenJsonRecord);
  const headers: string[] = [];
  const seen = new Set<string>();
  for (const row of flattened) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        headers.push(key);
      }
    }
  }
  return {
    headers,
    rows: flattened.map((row) => headers.map((header) => row[header] ?? "")),
    rawRows: found.records,
    container: found.container,
  };
}
