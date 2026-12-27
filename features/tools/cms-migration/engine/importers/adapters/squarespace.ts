import { parseWordPressWxr } from "../../adapters/wordpress-wxr";
import { isSquarespaceWxrText } from "../detection";
import type { ImportAdapter } from "../types";

const PARTIAL_WARNING =
  "Squarespace XML exports are partial and use the WordPress-compatible WXR format. Products, drafts, custom CSS, and complete design layouts are not migrated.";

export const squarespaceAdapter: ImportAdapter = {
  id: "squarespace-wxr",
  label: "Squarespace XML",
  version: "1.0.0",
  supportedFormats: ["wordpress-wxr"],
  detect({ text }) {
    if (!isSquarespaceWxrText(text)) return null;
    return {
      format: "wordpress-wxr",
      platform: "squarespace-wxr",
      confidence: "high",
      evidence: ["Squarespace generator marker in a WordPress-compatible WXR export."],
      needsUserConfirmation: false,
    };
  },
  inspect({ text }) {
    const parsed = parseWordPressWxr(text);
    return {
      sourceLabel: "Squarespace XML",
      headers: [],
      recordCount: parsed.records.length,
      warnings: [
        PARTIAL_WARNING,
        ...(parsed.diagnostics ?? []).map((item) => item.message),
      ],
    };
  },
  parse({ text }) {
    const parsed = parseWordPressWxr(text);
    return {
      ...parsed,
      formatLabel: "Squarespace XML",
      preserveSourceCollection: true,
      diagnostics: [
        ...(parsed.diagnostics ?? []),
        {
          code: "SQUARESPACE_PARTIAL_EXPORT",
          severity: "warning",
          message: PARTIAL_WARNING,
        },
      ],
      records: parsed.records.map((record) => ({
        ...record,
        sourcePlatform: "squarespace",
        collection: record.sourceType,
        contentType: record.sourceType,
      })),
    };
  },
};
