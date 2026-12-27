import type { DetectedFormat } from "../types";

export function isWxrLikeText(text: string): boolean {
  const trimmed = text.replace(/^\ufeff/, "").trimStart();
  return (
    trimmed.startsWith("<") &&
    /<(?:[a-z0-9_-]+:)?rss[\s>]/i.test(trimmed)
  );
}

export function hasWordPressWxrFields(text: string): boolean {
  return (
    /wp:wxr_version/i.test(text) ||
    /wp:post_type/i.test(text) ||
    /wp:post_id/i.test(text)
  );
}

export function isSquarespaceWxrText(text: string): boolean {
  return (
    isWxrLikeText(text) &&
    /<generator[^>]*>[^<]*squarespace[^<]*<\/generator>/i.test(text)
  );
}

export function detectFormatFromText(text: string): DetectedFormat {
  const trimmed = text.replace(/^\ufeff/, "").trimStart();
  if (!trimmed) return "unknown";
  if (trimmed.startsWith("<")) {
    return isWxrLikeText(trimmed) ? "wordpress-wxr" : "unknown";
  }
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "json";
  return "csv";
}
