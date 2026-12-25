// Initial production guardrails derived from scripts/bench-cms-migration.ts.
// Re-measure in a browser and on a low-memory device before raising them.
export const MAX_INPUT_BYTES = 10 * 1024 * 1024;
export const MAX_RECORDS = 5_000;
export const MAX_RECORD_HTML_CHARS = 500_000;
export const MAX_TOTAL_HTML_CHARS = 15_000_000;
export const MAX_PACKAGE_BYTES = 64 * 1024 * 1024;
