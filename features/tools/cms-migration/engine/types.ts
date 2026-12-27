export const ENGINE_VERSION = "1.0.0";

export const SUPPORTED_MIGRATION_SOURCES = [
  "wordpress-wxr",
  "shopify-blog-csv",
  "generic-csv",
] as const;

export type MigrationSource = (typeof SUPPORTED_MIGRATION_SOURCES)[number];

export type Collection = "posts" | "pages";

export interface CsvMapping {
  title: string;
  content: string;
  slug: string;
  date: string;
  description: string;
  author: string;
  tags: string;
  categories: string;
  url: string;
  status: string;
}

export interface MigrationOptions {
  collection: Collection;
  mapping?: Partial<CsvMapping>;
  postUrlPrefix?: string;
  pageUrlPrefix?: string;
}

export interface MigrationInput {
  source: MigrationSource;
  fileName: string;
  bytes: Uint8Array;
}

export type DetectedFormat = "wordpress-wxr" | "csv" | "unknown";

export interface SourceInspection {
  detectedFormat: DetectedFormat;
  source: MigrationSource;
  sourceLabel: string;
  headers: string[];
  suggestedMapping?: CsvMapping;
  recordCount: number;
  warnings: string[];
}

export type Severity = "warning" | "error";

export interface Diagnostic {
  code: string;
  message: string;
  severity: Severity;
  recordId?: string;
  field?: string;
}

export type RecordStatus =
  | "converted"
  | "converted_with_warnings"
  | "skipped"
  | "failed";

export interface SourceRecord {
  id: string;
  sourceType: string;
  status: string;
  title: string;
  slug: string;
  contentHtml: string;
  date?: string;
  updated?: string;
  description?: string;
  author?: string;
  tags: string[];
  categories: string[];
  url?: string;
  extras: Record<string, string>;
  raw: Record<string, unknown>;
  diagnostics: Diagnostic[];
}

export interface AdapterResult {
  formatLabel: string;
  records: SourceRecord[];
  headers?: string[];
  suggestedMapping?: CsvMapping;
  diagnostics?: Diagnostic[];
}

export interface RecordOutcome {
  sourceId: string;
  sourceType: string;
  title: string;
  status: RecordStatus;
  outputPath?: string;
  destinationPath?: string;
  frontmatter?: Record<string, unknown>;
  markdown?: string;
  diagnostics: Diagnostic[];
}

export interface Metric {
  numerator: number;
  denominator: number;
  rate: number | null;
}

export interface QualityMetrics {
  contentConversion: Metric;
  failedRecords: Metric;
  metadataPreservation: Metric;
  assetAvailability: Metric;
  internalLinkResolution: Metric;
  redirectCoverage: Metric;
}

export interface RedirectEntry {
  source: string;
  destination: string;
  status: 301;
}

export interface RedirectDiagnostic extends Diagnostic {
  source?: string;
}

export interface PackageFile {
  path: string;
  content: string;
}

export interface MigrationReport {
  engineVersion: string;
  source: {
    platform: string;
    fileName: string;
    fingerprint: string;
  };
  destination: Record<string, unknown>;
  counts: {
    source: number;
    converted: number;
    convertedWithWarnings: number;
    skipped: number;
    failed: number;
  };
  metrics: QualityMetrics;
  records: Array<{
    sourceId: string;
    sourceType: string;
    title: string;
    status: RecordStatus;
    outputPath?: string;
    destinationPath?: string;
    diagnostics: Diagnostic[];
  }>;
  links: {
    checked: number;
    resolved: number;
    issues: Array<{ recordId: string; href: string }>;
  };
  media: {
    localReferences: number;
    externalReferences: number;
    localFilesPackaged: number;
    note: string;
  };
  redirects: {
    generated: number;
    changedUrlsWithKnownPaths: number;
    recordsWithoutSourceUrl: number;
    issues: RedirectDiagnostic[];
  };
  diagnostics: Diagnostic[];
}

export interface ClientMigrationResult {
  engineVersion: string;
  sourceLabel: string;
  counts: MigrationReport["counts"];
  metrics: QualityMetrics;
  records: MigrationReport["records"];
  recordsTotal: number;
  diagnostics: Diagnostic[];
  diagnosticsTotal: number;
  warningCodes: string[];
  filePaths: string[];
  zip: Uint8Array;
}

export interface MigrationResult {
  engineVersion: string;
  source: MigrationSource;
  sourceLabel: string;
  sourceHash: string;
  options: MigrationOptions;
  records: RecordOutcome[];
  files: PackageFile[];
  manifest: Record<string, unknown>;
  report: MigrationReport;
  redirects: RedirectEntry[];
  diagnostics: Diagnostic[];
}

export class MigrationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "MigrationError";
    this.code = code;
  }
}

export function isCsvSource(source: MigrationSource): boolean {
  return source === "shopify-blog-csv" || source === "generic-csv";
}
