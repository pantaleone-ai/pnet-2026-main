export const ENGINE_VERSION = "1.1.0";

export const SUPPORTED_MIGRATION_SOURCES = [
  "wordpress-wxr",
  "wix-csv",
  "webflow-csv",
  "squarespace-wxr",
  "shopify-blog-csv",
  "generic-csv",
  "generic-json",
] as const;

export type MigrationSource = (typeof SUPPORTED_MIGRATION_SOURCES)[number];

export type Collection = "posts" | "pages";

export interface CsvMapping {
  title: string;
  content: string;
  slug: string;
  date: string;
  updated: string;
  description: string;
  seoTitle: string;
  author: string;
  tags: string;
  categories: string;
  url: string;
  status: string;
  featuredImage: string;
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

export type DetectedFormat = "wordpress-wxr" | "csv" | "json" | "unknown";

export type DetectionConfidence = "high" | "medium" | "low";

export interface ImportDetection {
  format: DetectedFormat;
  platform: MigrationSource | null;
  confidence: DetectionConfidence;
  evidence: string[];
  needsUserConfirmation: boolean;
}

export interface SourceInspection {
  detectedFormat: DetectedFormat;
  source: MigrationSource;
  sourceLabel: string;
  headers: string[];
  suggestedMapping?: CsvMapping;
  recordCount: number;
  warnings: string[];
  detection?: ImportDetection;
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

export interface SourceAsset {
  url: string;
  alt?: string;
  role?: string;
}

export interface SourceRelationship {
  field: string;
  targetIds: string[];
  resolved?: boolean;
}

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
  sourcePlatform?: string;
  collection?: string;
  contentType?: string;
  seoTitle?: string;
  canonicalUrl?: string;
  assets?: SourceAsset[];
  relationships?: SourceRelationship[];
}

export interface AdapterResult {
  formatLabel: string;
  records: SourceRecord[];
  headers?: string[];
  suggestedMapping?: CsvMapping;
  diagnostics?: Diagnostic[];
  preserveSourceCollection?: boolean;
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
  return (
    source === "shopify-blog-csv" ||
    source === "generic-csv" ||
    source === "wix-csv" ||
    source === "webflow-csv"
  );
}

export function sourceSupportsMapping(source: MigrationSource): boolean {
  return isCsvSource(source) || source === "generic-json";
}
