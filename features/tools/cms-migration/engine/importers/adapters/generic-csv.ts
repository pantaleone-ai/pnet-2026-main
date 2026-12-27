import {
  parseCsvTable,
  parseSpreadsheet,
  suggestCsvMapping,
} from "../../adapters/csv";
import type { ImportAdapter } from "../types";

export const genericCsvAdapter: ImportAdapter = {
  id: "generic-csv",
  label: "Generic CSV",
  version: "1.0.0",
  supportedFormats: ["csv"],
  detect({ csvHeaders }) {
    const headers = csvHeaders ?? [];
    if (headers.length === 0) return null;
    return {
      format: "csv",
      platform: "generic-csv",
      confidence: "low",
      evidence: ["CSV header row parsed; no platform-specific signature matched."],
      needsUserConfirmation: true,
    };
  },
  inspect({ text }) {
    const { headers, rows } = parseCsvTable(text);
    return {
      sourceLabel: "Generic CSV",
      headers,
      suggestedMapping: suggestCsvMapping(headers),
      recordCount: rows.length,
      warnings: [],
    };
  },
  parse({ text, options }) {
    return parseSpreadsheet(text, "generic-csv", options?.mapping);
  },
};
