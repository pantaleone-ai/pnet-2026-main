import { parseCsvTable } from "../../adapters/csv";
import { normalizeDate } from "../../text";
import { MigrationError } from "../../types";
import type { ImportAdapter } from "../types";
import {
  buildMappedRecords,
  resolveMapping,
  suggestMappingWithAliases,
} from "./helpers";

const WIX_ALIASES = {
  title: ["title", "name"],
  content: ["richcontent", "rich content", "body", "content", "html"],
  slug: ["slug"],
  date: [
    "publisheddate",
    "published date",
    "published at",
    "date",
    "_createddate",
    "created date",
  ],
  updated: ["updateddate", "updated date", "_updateddate", "updated at"],
  description: ["description", "excerpt", "seo description"],
  seoTitle: ["seo title", "seotitle", "meta title"],
  author: ["author", "_owner", "owner"],
  tags: ["tags", "tag"],
  categories: ["categories", "category"],
  url: ["url", "link", "permalink"],
  status: ["status", "_status"],
  featuredImage: ["image", "image url", "imageurl", "main image", "featured image"],
};

const SCOPE_WARNING =
  "A Wix CMS collection CSV is collection-level content only; it is not a full Wix site export. Wix time fields are treated as UTC.";

export const wixAdapter: ImportAdapter = {
  id: "wix-csv",
  label: "Wix CMS CSV",
  version: "1.0.0",
  supportedFormats: ["csv"],
  detect({ csvHeaders, input }) {
    const headers = new Set(
      (csvHeaders ?? []).map((header) => header.trim().toLowerCase()),
    );
    const hasId = headers.has("_id");
    const hasWixTimestamps =
      headers.has("_createddate") || headers.has("_updateddate");
    if (hasId && hasWixTimestamps) {
      return {
        format: "csv",
        platform: "wix-csv",
        confidence: "high",
        evidence: [
          "Wix collection fields detected: _id and _createdDate/_updatedDate",
          ...(input.fileName.toLowerCase().includes("wix")
            ? ["Wix filename hint"]
            : []),
        ],
        needsUserConfirmation: false,
      };
    }
    if (
      hasId &&
      (headers.has("richcontent") ||
        headers.has("plaincontent") ||
        headers.has("_owner"))
    ) {
      return {
        format: "csv",
        platform: "wix-csv",
        confidence: "medium",
        evidence: ["Wix-style _id plus collection content or owner fields."],
        needsUserConfirmation: true,
      };
    }
    return null;
  },
  inspect({ text }) {
    const { headers, rows } = parseCsvTable(text);
    return {
      sourceLabel: "Wix CMS CSV",
      headers,
      suggestedMapping: suggestMappingWithAliases(headers, WIX_ALIASES),
      recordCount: rows.length,
      warnings: [SCOPE_WARNING],
    };
  },
  parse({ input, text, options }) {
    const { headers, rows } = parseCsvTable(text);
    if (rows.length === 0) {
      throw new MigrationError("CSV_NO_RECORDS", "The CSV contains no data rows.");
    }
    const suggested = suggestMappingWithAliases(headers, WIX_ALIASES);
    const mapping = resolveMapping(headers, suggested, options?.mapping);
    if (!mapping.title || !mapping.content) {
      throw new MigrationError(
        "CSV_MAPPING_REQUIRED",
        "Map both a title field and a content field before converting the Wix export.",
      );
    }
    const collection =
      input.fileName.replace(/\.[^.]+$/, "") || "wix-collection";
    const records = buildMappedRecords({
      headers,
      rows,
      mapping,
      sourcePlatform: "wix",
      sourceType: options?.collection ?? "post",
      collection,
      extraExtras: { wix_collection: collection },
      idForRow: (row, index, url) =>
        row._id?.trim() ||
        row.ID?.trim() ||
        row.id?.trim() ||
        url ||
        `row-${String(index + 2)}`,
      dateForValue: (raw) => normalizeDate(raw, true),
      updatedForValue: (raw) => normalizeDate(raw, true),
    });
    return {
      formatLabel: "Wix CMS CSV",
      records,
      headers,
      suggestedMapping: suggested,
      diagnostics: [
        {
          code: "WIX_COLLECTION_SCOPE",
          severity: "warning",
          message: SCOPE_WARNING,
        },
      ],
    };
  },
};
