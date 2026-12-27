import {
  MAPPING_ALIASES,
  resolveCsvMapping,
  splitList,
  suggestCsvMapping,
} from "../../adapters/csv";
import type { NormalizedDate } from "../../text";
import type { CsvMapping, SourceRecord } from "../../types";

type MappingField = keyof CsvMapping;

export function suggestMappingWithAliases(
  headers: string[],
  extraAliases: Partial<Record<MappingField, string[]>> = {},
): CsvMapping {
  const base = suggestCsvMapping(headers);
  const byKey = new Map(
    headers.map((header) => [header.trim().toLowerCase(), header]),
  );
  for (const field of Object.keys(MAPPING_ALIASES) as MappingField[]) {
    if (!extraAliases[field]?.length) continue;
    if (base[field]) continue;
    for (const alias of [...extraAliases[field], ...MAPPING_ALIASES[field]]) {
      const found = byKey.get(alias);
      if (found) {
        base[field] = found;
        break;
      }
    }
  }
  return base;
}

export function resolveMapping(
  headers: string[],
  suggested: CsvMapping,
  provided: Partial<CsvMapping> | undefined,
): CsvMapping {
  return resolveCsvMapping(headers, suggested, provided);
}

export function rowsAsObjects(
  headers: string[],
  rows: string[][],
): Record<string, string>[] {
  return rows.map((cells) => {
    const row = Object.create(null) as Record<string, string>;
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? "";
    });
    return row;
  });
}

export function normalizePublishStatus(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return "publish";
  if (["publish", "published", "live", "active", "public"].includes(normalized)) {
    return "publish";
  }
  return normalized;
}

export interface MappedTableOptions {
  headers: string[];
  rows: string[][];
  rawRows?: Record<string, unknown>[];
  mapping: CsvMapping;
  sourcePlatform: string;
  sourceType: string;
  collection?: string;
  extraExtras?: Record<string, string>;
  idForRow?: (
    row: Record<string, string>,
    index: number,
    url: string,
  ) => string;
  statusForRow?: (
    row: Record<string, string>,
    mappedStatus: string,
  ) => string;
  contentForRow?: (
    row: Record<string, string>,
    mappedContent: string,
  ) => string;
  dateForValue?: (raw: string) => NormalizedDate;
  updatedForValue?: (raw: string) => NormalizedDate;
  extraAssetsForRow?: (row: Record<string, string>) => SourceRecord["assets"];
}

export function buildMappedRecords(
  options: MappedTableOptions,
): SourceRecord[] {
  const {
    headers,
    rows,
    rawRows,
    mapping,
    sourcePlatform,
    sourceType,
    collection,
    extraExtras,
    idForRow,
    statusForRow,
    contentForRow,
    dateForValue,
    updatedForValue,
    extraAssetsForRow,
  } = options;
  const usedHeaders = new Set(
    Object.values(mapping).filter((value): value is string => Boolean(value)),
  );
  const objects = rowsAsObjects(headers, rows);

  return objects.map((row, index) => {
    const get = (field: MappingField): string =>
      mapping[field] ? (row[mapping[field]] ?? "") : "";
    const extras = Object.create(null) as Record<string, string>;
    for (const header of headers) {
      if (!usedHeaders.has(header) && row[header]) {
        extras[header] = row[header];
      }
    }

    const title = get("title").trim();
    const mappedContent = get("content");
    const contentHtml = contentForRow
      ? contentForRow(row, mappedContent)
      : mappedContent;
    const slug = get("slug").trim();
    const url = get("url").trim();
    const rawDate = get("date").trim();
    const rawUpdated = get("updated").trim();
    const normalizedDate = rawDate
      ? dateForValue?.(rawDate)
      : undefined;
    const normalizedUpdated = rawUpdated
      ? updatedForValue?.(rawUpdated)
      : undefined;
    const date = rawDate
      ? (normalizedDate?.value ?? normalizedDate?.invalid ?? rawDate)
      : undefined;
    const updated = rawUpdated
      ? (normalizedUpdated?.value ?? normalizedUpdated?.invalid ?? rawUpdated)
      : undefined;
    const mappedStatus = get("status").trim();
    const status = statusForRow
      ? statusForRow(row, mappedStatus)
      : normalizePublishStatus(mappedStatus);
    const seoTitle = get("seoTitle").trim();
    const featuredImage = get("featuredImage").trim();
    if (seoTitle) extras.seo_title = seoTitle;
    if (featuredImage) extras.featured_image = featuredImage;
    for (const [key, value] of Object.entries(extraExtras ?? {})) {
      if (value && !(key in extras)) extras[key] = value;
    }

    const assets = [
      ...(featuredImage
        ? [{ url: featuredImage, role: "featured" }]
        : []),
      ...(extraAssetsForRow?.(row) ?? []),
    ];

    const id = idForRow?.(row, index, url) || url || `row-${String(index + 2)}`;
    return {
      id,
      sourceType,
      status,
      title,
      slug,
      contentHtml,
      date,
      updated,
      description: get("description").trim() || undefined,
      author: get("author").trim() || undefined,
      tags: splitList(get("tags")),
      categories: splitList(get("categories")),
      url: url || undefined,
      extras,
      raw: rawRows?.[index] ?? row,
      diagnostics: [],
      sourcePlatform,
      collection,
      contentType: collection,
      seoTitle: seoTitle || undefined,
      canonicalUrl: url || undefined,
      assets: assets.length > 0 ? assets : undefined,
    };
  });
}
