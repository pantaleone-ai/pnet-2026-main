import { MAPPING_ALIASES } from "../../adapters/csv";
import { MigrationError, type CsvMapping } from "../../types";
import { parseJsonTable } from "../formats/json";
import type { ImportAdapter } from "../types";
import {
  buildMappedRecords,
  resolveMapping,
} from "./helpers";

function suggestJsonMapping(headers: string[]): CsvMapping {
  const byFull = new Map(
    headers.map((header) => [header.trim().toLowerCase(), header]),
  );
  const byLeaf = new Map<string, string>();
  for (const header of headers) {
    const leaf = header.split(".").pop()?.trim().toLowerCase() ?? "";
    if (leaf && !byLeaf.has(leaf)) byLeaf.set(leaf, header);
  }
  const pick = (field: keyof CsvMapping): string => {
    for (const alias of MAPPING_ALIASES[field]) {
      const found = byFull.get(alias) ?? byLeaf.get(alias);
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

export const genericJsonAdapter: ImportAdapter = {
  id: "generic-json",
  label: "Generic JSON",
  version: "1.0.0",
  supportedFormats: ["json"],
  detect({ text }) {
    try {
      const table = parseJsonTable(text);
      return {
        format: "json",
        platform: "generic-json",
        confidence: "medium",
        evidence: [
          `JSON ${table.container} with ${String(table.rawRows.length)} object records and flattened field paths.`,
        ],
        needsUserConfirmation: true,
      };
    } catch {
      return {
        format: "json",
        platform: "generic-json",
        confidence: "low",
        evidence: ["JSON-like file detected; no supported record array could be read."],
        needsUserConfirmation: true,
      };
    }
  },
  inspect({ text }) {
    const table = parseJsonTable(text);
    return {
      sourceLabel: "Generic JSON",
      headers: table.headers,
      suggestedMapping: suggestJsonMapping(table.headers),
      recordCount: table.rawRows.length,
      warnings: [],
    };
  },
  parse({ text, options }) {
    const table = parseJsonTable(text);
    if (table.rawRows.length === 0) {
      throw new MigrationError("JSON_NO_RECORDS", "The JSON contains no object records.");
    }
    const suggested = suggestJsonMapping(table.headers);
    let mapping: CsvMapping;
    try {
      mapping = resolveMapping(table.headers, suggested, options?.mapping);
    } catch (error) {
      if (
        error instanceof MigrationError &&
        error.code === "CSV_MAPPING_REQUIRED"
      ) {
        throw new MigrationError(
          "JSON_MAPPING_REQUIRED",
          "Map both a title field and a content field before converting the JSON export.",
        );
      }
      throw error;
    }
    if (!mapping.title || !mapping.content) {
      throw new MigrationError(
        "JSON_MAPPING_REQUIRED",
        "Map both a title field and a content field before converting the JSON export.",
      );
    }
    const records = buildMappedRecords({
      headers: table.headers,
      rows: table.rows,
      rawRows: table.rawRows,
      mapping,
      sourcePlatform: "generic-json",
      sourceType: options?.collection ?? "post",
      idForRow: (row, index, url) =>
        row.id?.trim() ||
        row._id?.trim() ||
        row.uuid?.trim() ||
        url ||
        `row-${String(index + 2)}`,
    });
    return {
      formatLabel: "Generic JSON",
      records,
      headers: table.headers,
      suggestedMapping: suggested,
    };
  },
};
