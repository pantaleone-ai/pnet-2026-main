import Papa from "papaparse";

import {
  MigrationError,
  type AdapterResult,
  type CsvMapping,
  type Diagnostic,
  type MigrationSource,
  type SourceRecord,
} from "../types";

type MappingField = keyof CsvMapping;

export const MAPPING_ALIASES: Record<MappingField, string[]> = {
  title: ["title", "name", "headline", "post title", "page title"],
  content: [
    "content",
    "body",
    "body (html)",
    "post body",
    "post content",
    "page content",
    "html",
  ],
  slug: ["handle", "slug", "post name"],
  date: [
    "published at",
    "published",
    "date",
    "created at",
    "created",
    "post date",
    "published at",
    "published on",
    "created on",
    "publisheddate",
    "createddate",
    "publishedat",
    "createdat",
  ],
  updated: [
    "updated",
    "updated at",
    "updated on",
    "updated date",
    "updateddate",
    "updatedat",
    "modified",
    "modified at",
  ],
  description: [
    "description",
    "excerpt",
    "summary",
    "seo description",
    "meta description",
  ],
  seoTitle: [
    "seo title",
    "seo_title",
    "seotitle",
    "meta title",
    "metatitle",
    "og title",
  ],
  author: ["author", "created by", "post author"],
  tags: ["tags", "tag", "keywords"],
  categories: ["categories", "category"],
  url: ["url", "link", "permalink", "source url"],
  status: ["status", "post status"],
  featuredImage: [
    "featured image",
    "featured_image",
    "featuredimage",
    "image",
    "image url",
    "imageurl",
    "main image",
    "cover image",
    "thumbnail",
    "og image",
  ],
};

function headerKey(value: string): string {
  return value.trim().toLowerCase();
}

function uniqueHeader(raw: string, index: number, seen: Map<string, number>): string {
  const cleaned = (index === 0 ? raw.replace(/^\ufeff/, "") : raw).trim();
  const base = cleaned || `Column ${String(index + 1)}`;
  const key = base.toLowerCase();
  const count = (seen.get(key) ?? 0) + 1;
  seen.set(key, count);
  return count === 1 ? base : `${base} (${String(count)})`;
}

export function parseCsvTable(text: string): {
  headers: string[];
  rows: string[][];
} {
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: "greedy",
  });
  if (parsed.errors.length > 0) {
    const first = parsed.errors[0];
    throw new MigrationError(
      "CSV_INVALID",
      `Invalid CSV: ${first?.message ?? "unknown parse error"}${
        first?.row !== undefined ? ` (row ${String(first.row + 1)})` : ""
      }.`,
    );
  }
  const [rawHeaders, ...rows] = parsed.data;
  if (!rawHeaders || rawHeaders.length === 0) {
    throw new MigrationError("CSV_EMPTY", "The CSV file has no header row.");
  }
  const seen = new Map<string, number>();
  const headers = rawHeaders.map((header, index) =>
    uniqueHeader(header, index, seen),
  );
  return { headers, rows };
}

export function suggestCsvMapping(headers: string[]): CsvMapping {
  const byKey = new Map(headers.map((header) => [headerKey(header), header]));
  const pick = (field: MappingField): string => {
    for (const alias of MAPPING_ALIASES[field]) {
      const found = byKey.get(alias);
      if (found) return found;
    }
    return "";
  };
  return {
    title: pick("title"),
    content: pick("content"),
    slug: pick("slug"),
    date: pick("date"),
    updated: pick("updated"),
    description: pick("description"),
    seoTitle: pick("seoTitle"),
    author: pick("author"),
    tags: pick("tags"),
    categories: pick("categories"),
    url: pick("url"),
    status: pick("status"),
    featuredImage: pick("featuredImage"),
  };
}

export function resolveCsvMapping(
  headers: string[],
  suggested: CsvMapping,
  provided: Partial<CsvMapping> | undefined,
): CsvMapping {
  const headerSet = new Set(headers);
  const merged = { ...suggested, ...provided };
  for (const [field, value] of Object.entries(merged)) {
    if (value && !headerSet.has(value)) {
      throw new MigrationError(
        "CSV_MAPPING_INVALID",
        `The mapped ${field} column "${value}" does not exist in the CSV header.`,
      );
    }
  }
  if (!merged.title || !merged.content) {
    throw new MigrationError(
      "CSV_MAPPING_REQUIRED",
      "Map both a title column and a content column before converting.",
    );
  }
  return merged;
}

export function splitList(value: string): string[] {
  return value
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function parseSpreadsheet(
  text: string,
  source: Extract<MigrationSource, "shopify-blog-csv" | "generic-csv">,
  providedMapping?: Partial<CsvMapping>,
): AdapterResult {
  const { headers, rows } = parseCsvTable(text);
  const suggestedMapping = suggestCsvMapping(headers);
  const mapping = resolveCsvMapping(headers, suggestedMapping, providedMapping);
  const diagnostics: Diagnostic[] = [];

  if (source === "shopify-blog-csv") {
    const required = ["title", "content"] as const;
    const hasShopifyHeaders = required.every((field) => suggestedMapping[field]);
    if (!hasShopifyHeaders) {
      throw new MigrationError(
        "SHOPIFY_HEADERS_NOT_FOUND",
        "The CSV does not contain the Title and Body (HTML) fields of a Shopify article export.",
      );
    }
  }

  if (rows.length === 0) {
    throw new MigrationError("CSV_NO_RECORDS", "The CSV contains no data rows.");
  }

  const usedHeaders = new Set(
    Object.values(mapping).filter((value): value is string => Boolean(value)),
  );
  const records: SourceRecord[] = rows.map((cells, index) => {
    const row = Object.create(null) as Record<string, string>;
    headers.forEach((header, cellIndex) => {
      row[header] = cells[cellIndex] ?? "";
    });
    const get = (field: MappingField): string =>
      mapping[field] ? (row[mapping[field]] ?? "") : "";

    const extras = Object.create(null) as Record<string, string>;
    for (const header of headers) {
      if (!usedHeaders.has(header) && row[header]) {
        extras[header] = row[header];
      }
    }

    const url = get("url").trim();
    const seoTitle = get("seoTitle").trim();
    const featuredImage = get("featuredImage").trim();
    if (seoTitle) extras.seo_title = seoTitle;
    if (featuredImage) extras.featured_image = featuredImage;
    return {
      id: url || `row-${String(index + 2)}`,
      sourceType: "post",
      status: get("status").trim() || "publish",
      title: get("title").trim(),
      slug: get("slug").trim(),
      contentHtml: get("content"),
      date: get("date").trim() || undefined,
      updated: get("updated").trim() || undefined,
      description: get("description").trim() || undefined,
      seoTitle: seoTitle || undefined,
      author: get("author").trim() || undefined,
      tags: splitList(get("tags")),
      categories: splitList(get("categories")),
      url: url || undefined,
      extras,
      raw: row,
      diagnostics: [],
      assets: featuredImage
        ? [{ url: featuredImage, role: "featured" }]
        : undefined,
    };
  });

  return {
    formatLabel:
      source === "shopify-blog-csv" ? "Shopify blog CSV" : "Generic CSV",
    records,
    headers,
    suggestedMapping,
    diagnostics,
  };
}
