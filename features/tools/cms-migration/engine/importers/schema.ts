import { z } from "zod";

import { MigrationError, type AdapterResult } from "../types";

const diagnosticSchema = z.object({
  code: z.string(),
  message: z.string(),
  severity: z.enum(["warning", "error"]),
  recordId: z.string().optional(),
  field: z.string().optional(),
});

const mappingSchema = z.object({
  title: z.string(),
  content: z.string(),
  slug: z.string(),
  date: z.string(),
  updated: z.string(),
  description: z.string(),
  seoTitle: z.string(),
  author: z.string(),
  tags: z.string(),
  categories: z.string(),
  url: z.string(),
  status: z.string(),
  featuredImage: z.string(),
});

const assetSchema = z.object({
  url: z.string(),
  alt: z.string().optional(),
  role: z.string().optional(),
});

const relationshipSchema = z.object({
  field: z.string(),
  targetIds: z.array(z.string()),
  resolved: z.boolean().optional(),
});

const sourceRecordSchema = z.object({
  id: z.string().min(1),
  sourceType: z.string(),
  status: z.string(),
  title: z.string(),
  slug: z.string(),
  contentHtml: z.string(),
  date: z.string().optional(),
  updated: z.string().optional(),
  description: z.string().optional(),
  author: z.string().optional(),
  tags: z.array(z.string()),
  categories: z.array(z.string()),
  url: z.string().optional(),
  extras: z.record(z.string(), z.string()),
  raw: z.record(z.string(), z.unknown()),
  diagnostics: z.array(diagnosticSchema),
  sourcePlatform: z.string().optional(),
  collection: z.string().optional(),
  contentType: z.string().optional(),
  seoTitle: z.string().optional(),
  canonicalUrl: z.string().optional(),
  assets: z.array(assetSchema).optional(),
  relationships: z.array(relationshipSchema).optional(),
});

const adapterResultSchema = z.object({
  formatLabel: z.string(),
  records: z.array(sourceRecordSchema),
  headers: z.array(z.string()).optional(),
  suggestedMapping: mappingSchema.optional(),
  diagnostics: z.array(diagnosticSchema).optional(),
  preserveSourceCollection: z.boolean().optional(),
});

export function validateAdapterResult(result: AdapterResult): AdapterResult {
  const parsed = adapterResultSchema.safeParse(result);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path?.length ? issue.path.join(".") : "result";
    throw new MigrationError(
      "ADAPTER_OUTPUT_INVALID",
      `The source adapter returned invalid canonical content at ${path}: ${issue?.message ?? "schema validation failed"}.`,
    );
  }
  return result;
}
