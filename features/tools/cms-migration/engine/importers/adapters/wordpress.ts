import { parseWordPressWxr } from "../../adapters/wordpress-wxr";
import {
  hasWordPressWxrFields,
  isSquarespaceWxrText,
  isWxrLikeText,
} from "../detection";
import type { ImportAdapter } from "../types";

export const wordpressAdapter: ImportAdapter = {
  id: "wordpress-wxr",
  label: "WordPress WXR",
  version: "1.0.0",
  supportedFormats: ["wordpress-wxr"],
  detect({ text }) {
    if (!isWxrLikeText(text) || isSquarespaceWxrText(text)) return null;
    const hasFields = hasWordPressWxrFields(text);
    return {
      format: "wordpress-wxr",
      platform: "wordpress-wxr",
      confidence: hasFields ? "high" : "medium",
      evidence: [
        hasFields
          ? "WXR/RSS root with WordPress export fields."
          : "RSS root detected without WordPress WXR fields.",
      ],
      needsUserConfirmation: !hasFields,
    };
  },
  inspect({ text }) {
    const parsed = parseWordPressWxr(text);
    return {
      sourceLabel: parsed.formatLabel,
      headers: [],
      recordCount: parsed.records.length,
      warnings: (parsed.diagnostics ?? []).map((item) => item.message),
    };
  },
  parse({ text }) {
    return {
      ...parseWordPressWxr(text),
      preserveSourceCollection: true,
    };
  },
};
