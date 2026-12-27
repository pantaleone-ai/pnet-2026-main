import { parseCsvTable } from "../../adapters/csv";
import { normalizeDate } from "../../text";
import { MigrationError } from "../../types";
import type { ImportAdapter } from "../types";
import {
  buildMappedRecords,
  normalizePublishStatus,
  resolveMapping,
  suggestMappingWithAliases,
} from "./helpers";

const WEBFLOW_ALIASES = {
  title: ["name", "title"],
  content: ["rich text", "richtext", "body", "plain text", "plaintext"],
  slug: ["slug"],
  date: ["published on", "publishedon", "published at", "date", "created on"],
  updated: ["updated on", "updatedon", "updated at", "updated"],
  description: [
    "seo description",
    "seodescription",
    "meta description",
    "excerpt",
    "summary",
  ],
  seoTitle: ["seo title", "seotitle", "meta title", "metatitle"],
  author: ["author"],
  tags: ["tags", "tag"],
  categories: ["category", "categories"],
  url: ["url", "live url", "link"],
  status: ["status"],
  featuredImage: ["main image", "mainimage", "featured image", "image"],
};

const WEBFLOW_WARNING =
  "Webflow CMS exports contain collection content separately from site code. Asset URLs are preserved but can become unavailable if the original Webflow site is deleted; binaries are not packaged.";

function truthy(value: string | undefined): boolean {
  return /^(?:true|1|yes)$/i.test((value ?? "").trim());
}

export const webflowAdapter: ImportAdapter = {
  id: "webflow-csv",
  label: "Webflow CMS CSV",
  version: "1.0.0",
  supportedFormats: ["csv"],
  detect({ csvHeaders }) {
    const headers = new Set(
      (csvHeaders ?? []).map((header) => header.trim().toLowerCase()),
    );
    const hasItemId = headers.has("item id");
    const hasCollection = headers.has("collection id") || headers.has("collection name");
    if (hasItemId && hasCollection) {
      return {
        format: "csv",
        platform: "webflow-csv",
        confidence: "high",
        evidence: [
          "Webflow CMS collection fields detected: Item ID and Collection ID/Name",
        ],
        needsUserConfirmation: false,
      };
    }
    if (headers.has("archived") && headers.has("draft") && headers.has("slug")) {
      return {
        format: "csv",
        platform: "webflow-csv",
        confidence: "medium",
        evidence: ["Webflow-style Draft/Archived fields with a slug column."],
        needsUserConfirmation: true,
      };
    }
    return null;
  },
  inspect({ text }) {
    const { headers, rows } = parseCsvTable(text);
    return {
      sourceLabel: "Webflow CMS CSV",
      headers,
      suggestedMapping: suggestMappingWithAliases(headers, WEBFLOW_ALIASES),
      recordCount: rows.length,
      warnings: [WEBFLOW_WARNING],
    };
  },
  parse({ text, options }) {
    const { headers, rows } = parseCsvTable(text);
    if (rows.length === 0) {
      throw new MigrationError("CSV_NO_RECORDS", "The CSV contains no data rows.");
    }
    const suggested = suggestMappingWithAliases(headers, WEBFLOW_ALIASES);
    const mapping = resolveMapping(headers, suggested, options?.mapping);
    if (!mapping.title || !mapping.content) {
      throw new MigrationError(
        "CSV_MAPPING_REQUIRED",
        "Map both a title field and a content field before converting the Webflow export.",
      );
    }
    const findHeader = (names: string[]): string | undefined =>
      headers.find((header) =>
        names.includes(header.trim().toLowerCase()),
      );
    const plainTextHeader = findHeader(["plain text", "plaintext"]);
    const itemIdHeader = findHeader(["item id"]);
    const draftHeader = findHeader(["draft"]);
    const archivedHeader = findHeader(["archived"]);
    const collectionNameHeader = findHeader(["collection name"]);

    const records = buildMappedRecords({
      headers,
      rows,
      mapping,
      sourcePlatform: "webflow",
      sourceType: options?.collection ?? "post",
      contentForRow: (row, mappedContent) => {
        if (mappedContent.trim()) return mappedContent;
        if (plainTextHeader && mapping.content !== plainTextHeader) {
          return row[plainTextHeader] ?? "";
        }
        return mappedContent;
      },
      idForRow: (row, index, url) =>
        (itemIdHeader ? row[itemIdHeader]?.trim() : "") ||
        url ||
        `row-${String(index + 2)}`,
      statusForRow: (row, mappedStatus) => {
        if (archivedHeader && truthy(row[archivedHeader])) return "archived";
        if (draftHeader && truthy(row[draftHeader])) return "draft";
        return normalizePublishStatus(mappedStatus);
      },
      dateForValue: (raw) => normalizeDate(raw, true),
      updatedForValue: (raw) => normalizeDate(raw, true),
    }).map((record, index) => {
      const collectionName = collectionNameHeader
        ? (rows[index]?.[headers.indexOf(collectionNameHeader)] ?? "").trim()
        : "";
      if (collectionName) {
        record.extras.webflow_collection = collectionName;
      }
      record.collection = collectionName || "webflow-collection";
      record.contentType = options?.collection ?? "post";
      return record;
    });

    return {
      formatLabel: "Webflow CMS CSV",
      records,
      headers,
      suggestedMapping: suggested,
      diagnostics: [
        {
          code: "WEBFLOW_ASSET_URLS_MAY_EXPIRE",
          severity: "warning",
          message: WEBFLOW_WARNING,
        },
      ],
    };
  },
};
