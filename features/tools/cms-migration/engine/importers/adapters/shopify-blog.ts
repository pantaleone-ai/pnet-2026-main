import {
  parseCsvTable,
  parseSpreadsheet,
  suggestCsvMapping,
} from "../../adapters/csv";
import { MigrationError } from "../../types";
import type { ImportAdapter } from "../types";

function headerSet(context: { csvHeaders?: string[] }): Set<string> {
  return new Set(
    (context.csvHeaders ?? []).map((header) => header.trim().toLowerCase()),
  );
}

export const shopifyBlogAdapter: ImportAdapter = {
  id: "shopify-blog-csv",
  label: "Shopify blog CSV",
  version: "1.0.0",
  supportedFormats: ["csv"],
  detect({ csvHeaders, input }) {
    const headers = headerSet({ csvHeaders });
    const title = headers.has("title");
    const bodyHtml = headers.has("body (html)");
    const handle = headers.has("handle");
    if (title && bodyHtml) {
      return {
        format: "csv",
        platform: "shopify-blog-csv",
        confidence: "high",
        evidence: [
          "Shopify article export fields detected: Title, Body (HTML)",
          ...(handle ? ["Handle"] : []),
        ],
        needsUserConfirmation: false,
      };
    }
    if (
      title &&
      (headers.has("body") || headers.has("post content")) &&
      input.fileName.toLowerCase().includes("shopify")
    ) {
      return {
        format: "csv",
        platform: "shopify-blog-csv",
        confidence: "medium",
        evidence: ["CSV with article fields and a Shopify filename hint."],
        needsUserConfirmation: true,
      };
    }
    return null;
  },
  inspect({ text }) {
    const { headers, rows } = parseCsvTable(text);
    const mapping = suggestCsvMapping(headers);
    if (!mapping.title || !mapping.content) {
      throw new MigrationError(
        "SHOPIFY_HEADERS_NOT_FOUND",
        "The CSV does not contain the Title and Body (HTML) fields of a Shopify article export.",
      );
    }
    return {
      sourceLabel: "Shopify blog CSV",
      headers,
      suggestedMapping: mapping,
      recordCount: rows.length,
      warnings: [],
    };
  },
  parse({ text, options }) {
    return parseSpreadsheet(
      text,
      "shopify-blog-csv",
      options?.mapping,
    );
  },
};
