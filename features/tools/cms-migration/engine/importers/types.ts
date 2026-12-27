import type {
  AdapterResult,
  CsvMapping,
  DetectedFormat,
  ImportDetection,
  MigrationInput,
  MigrationOptions,
  MigrationSource,
} from "../types";

export interface ImportContext {
  input: MigrationInput;
  text: string;
  options?: MigrationOptions;
  csvHeaders?: string[];
}

export interface AdapterInspection {
  sourceLabel: string;
  headers: string[];
  suggestedMapping?: CsvMapping;
  recordCount: number;
  warnings: string[];
}

export interface ImportAdapter {
  id: MigrationSource;
  label: string;
  version: string;
  supportedFormats: readonly DetectedFormat[];
  detect(context: ImportContext): ImportDetection | null;
  inspect(context: ImportContext): AdapterInspection;
  parse(context: ImportContext): AdapterResult;
  validate?(result: AdapterResult): void;
}
