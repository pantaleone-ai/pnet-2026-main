import {
  assertInputSize,
  decodeSource,
  extractRecords,
  inspectSource,
} from "./adapters";
import { htmlToMdx, htmlToPlainText } from "./html";
import { sha256Hex } from "./hash";
import {
  MAX_PACKAGE_BYTES,
  MAX_RECORD_HTML_CHARS,
  MAX_RECORDS,
  MAX_TOTAL_HTML_CHARS,
} from "./limits";
import { renderMdx, type FrontmatterSchema } from "./mdx";
import {
  cleanSlug,
  normalizeDate,
  normalizePathname,
  normalizeUrlPrefix,
} from "./text";
import {
  ENGINE_VERSION,
  MigrationError,
  type Collection,
  type Diagnostic,
  type Metric,
  type MigrationInput,
  type MigrationOptions,
  type MigrationReport,
  type MigrationResult,
  type PackageFile,
  type QualityMetrics,
  type RecordOutcome,
  type RedirectDiagnostic,
  type RedirectEntry,
  type SourceRecord,
  type SourceInspection,
  sourceSupportsMapping,
} from "./types";

interface Candidate {
  record: SourceRecord;
  state: "pending" | "skipped" | "failed" | "emitted";
  diagnostics: Diagnostic[];
  collection?: Collection;
  slug?: string;
  outputPath?: string;
  destinationPath?: string;
  sourcePath?: string;
  metadataDetected: number;
  metadataRetained: number;
  outcome?: RecordOutcome;
  fileContent?: string;
  links?: string[];
  images?: string[];
}

interface LinkIssue {
  recordId: string;
  href: string;
}

function pushDiagnostic(
  list: Diagnostic[],
  item: Diagnostic,
): void {
  if (
    !list.some(
      (existing) =>
        existing.code === item.code &&
        existing.message === item.message &&
        existing.severity === item.severity &&
        existing.field === item.field,
    )
  ) {
    list.push(item);
  }
}

function withRecord(
  list: Diagnostic[],
  recordId: string,
): Diagnostic[] {
  return list.map((item) => ({ ...item, recordId: item.recordId ?? recordId }));
}

function countMetadata(record: SourceRecord): number {
  let count = 0;
  if (record.title) count += 1;
  if (record.description) count += 1;
  if (record.date) count += 1;
  if (record.updated) count += 1;
  if (record.author) count += 1;
  if (record.tags.length > 0) count += 1;
  if (record.categories.length > 0) count += 1;
  if (record.url) count += 1;
  count += Object.keys(record.extras).length;
  return count;
}

function countRetainedMetadata(frontmatter: FrontmatterSchema): number {
  let count = 0;
  if (frontmatter.title) count += 1;
  if (frontmatter.description) count += 1;
  if (frontmatter.date) count += 1;
  if (frontmatter.updated) count += 1;
  if (frontmatter.author) count += 1;
  if (frontmatter.tags && frontmatter.tags.length > 0) count += 1;
  if (frontmatter.categories && frontmatter.categories.length > 0) count += 1;
  if (frontmatter.source.url) count += 1;
  count += Object.keys(frontmatter.migration?.extra ?? {}).length;
  return count;
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function metric(numerator: number, denominator: number): Metric {
  return {
    numerator,
    denominator,
    rate: denominator === 0 ? null : numerator / denominator,
  };
}

function urlPath(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw, "https://source.invalid");
    return normalizePathname(url.pathname);
  } catch {
    return undefined;
  }
}

function collectionFor(record: SourceRecord): Collection | undefined {
  if (record.sourceType === "post") return "posts";
  if (record.sourceType === "page") return "pages";
  return undefined;
}

function destinationPathFor(
  collection: Collection,
  slug: string,
  options: MigrationOptions,
): string {
  const prefix = normalizeUrlPrefix(
    collection === "posts" ? options.postUrlPrefix : options.pageUrlPrefix,
    collection === "posts" ? "blog" : "",
  );
  const segment = encodeURIComponent(slug);
  return normalizePathname(`${prefix}/${segment}`);
}

function formatDate(
  value: string | undefined,
  field: "date" | "updated",
  recordId: string,
  diagnostics: Diagnostic[],
): string | undefined {
  if (!value) return undefined;
  const result = normalizeDate(value);
  if (result.value) return result.value;
  if (result.invalid) {
    pushDiagnostic(diagnostics, {
      code: "INVALID_DATE",
      severity: "warning",
      recordId,
      field,
      message: `${field}: ${result.warning} Value: ${result.invalid}`,
    });
    return result.invalid;
  }
  return undefined;
}

function outcomeFor(
  candidate: Candidate,
  status: RecordOutcome["status"],
): RecordOutcome {
  const diagnostics = withRecord(candidate.diagnostics, candidate.record.id);
  return {
    sourceId: candidate.record.id,
    sourceType: candidate.record.sourceType,
    title: candidate.record.title,
    status,
    outputPath: candidate.outputPath,
    destinationPath: candidate.destinationPath,
    diagnostics,
  };
}

function markFailed(
  candidate: Candidate,
  code: string,
  message: string,
  field?: string,
): void {
  candidate.state = "failed";
  pushDiagnostic(candidate.diagnostics, {
    code,
    severity: "error",
    recordId: candidate.record.id,
    field,
    message,
  });
  candidate.outcome = outcomeFor(candidate, "failed");
}

function markSkipped(
  candidate: Candidate,
  code: string,
  message: string,
): void {
  candidate.state = "skipped";
  pushDiagnostic(candidate.diagnostics, {
    code,
    severity: "warning",
    recordId: candidate.record.id,
    message,
  });
  candidate.outcome = outcomeFor(candidate, "skipped");
}

function markFailedOutcome(candidate: Candidate, reason: string): void {
  candidate.state = "failed";
  pushDiagnostic(candidate.diagnostics, {
    code: "TRANSFORMATION_FAILED",
    severity: "error",
    recordId: candidate.record.id,
    message: reason,
  });
  candidate.outcome = outcomeFor(candidate, "failed");
}

function validateUrlPrefix(value: string | undefined, fallback: string): void {
  const trimmed = (value ?? "").trim();
  const source = trimmed || fallback;
  if (!source) return;
  if (
    source.length > 200 ||
    !/^\/?[A-Za-z0-9._~%!$&'()*+,;=:@/-]+$/.test(source) ||
    source.includes("//") ||
    source.includes("\\") ||
    source.split("/").some((segment) => {
      const decoded = segment.toLowerCase();
      return decoded === "." || decoded === ".." || decoded === "%2e" || decoded === "%2e%2e";
    })
  ) {
    throw new MigrationError(
      "INVALID_URL_PREFIX",
      "URL prefixes must be relative site paths such as /blog or /. Do not include a scheme, query string, hash, spaces, path traversal segments, or unsafe characters.",
    );
  }
}

export function inspectMigration(input: MigrationInput): SourceInspection {
  return inspectSource(input);
}

export async function runMigration(
  input: MigrationInput,
  options: MigrationOptions,
  onProgress?: (completed: number, total: number) => void,
): Promise<MigrationResult> {
  assertInputSize(input.bytes);
  validateUrlPrefix(options.postUrlPrefix, "blog");
  validateUrlPrefix(options.pageUrlPrefix, "");
  const sourceHash = await sha256Hex(input.bytes);
  const text = decodeSource(input.bytes);
  const adapter = extractRecords(input, options, text);

  if (adapter.records.length > MAX_RECORDS) {
    throw new MigrationError(
      "TOO_MANY_RECORDS",
      `The export contains ${String(adapter.records.length)} records, above the ${String(
        MAX_RECORDS,
      )}-record limit.`,
    );
  }

  const totalHtml = adapter.records.reduce(
    (sum, record) => sum + record.contentHtml.length,
    0,
  );
  if (totalHtml > MAX_TOTAL_HTML_CHARS) {
    throw new MigrationError(
      "CONTENT_TOO_LARGE",
      "The combined HTML content exceeds the supported processing limit.",
    );
  }

  const globalDiagnostics: Diagnostic[] = withRecord(
    adapter.diagnostics ?? [],
    "run",
  );

  const candidates: Candidate[] = adapter.records.map((record) => {
    const candidate: Candidate = {
      record,
      state: "pending",
      diagnostics: withRecord(record.diagnostics, record.id),
      metadataDetected: countMetadata(record),
      metadataRetained: 0,
    };

    if (adapter.preserveSourceCollection) {
      const collection = collectionFor(record);
      if (!collection) {
        markSkipped(
          candidate,
          "SOURCE_TYPE_SKIPPED",
          `Source type "${record.sourceType}" is outside the core posts/pages scope and was skipped.`,
        );
        return candidate;
      }
      candidate.collection = collection;
      if (record.status !== "publish") {
        markSkipped(
          candidate,
          "NON_PUBLISHED_SKIPPED",
          `Record with status "${record.status}" was skipped. Only published content is converted.`,
        );
        return candidate;
      }
    } else {
      candidate.collection = options.collection;
      if (record.status && record.status !== "publish") {
        markSkipped(
          candidate,
          "NON_PUBLISHED_SKIPPED",
          `Record with status "${record.status}" was skipped. Only published content is converted.`,
        );
        return candidate;
      }
    }

    if (!record.title.trim()) {
      markFailed(candidate, "MISSING_TITLE", "The record has no title.", "title");
      return candidate;
    }

    if (record.contentHtml.length > MAX_RECORD_HTML_CHARS) {
      markFailed(
        candidate,
        "RECORD_TOO_LARGE",
        "The record's HTML content exceeds the per-record processing limit.",
        "content",
      );
      return candidate;
    }

    const cleaned = cleanSlug(record.slug, record.title);
    candidate.slug = cleaned.slug;
    if (cleaned.warning) {
      pushDiagnostic(candidate.diagnostics, {
        code: cleaned.generated ? "SLUG_GENERATED" : "SLUG_INVALID",
        severity: "warning",
        recordId: record.id,
        field: "slug",
        message: cleaned.warning,
      });
    }
    if (!cleaned.slug) {
      markFailed(
        candidate,
        "MISSING_SLUG",
        "No safe slug could be derived from the record.",
        "slug",
      );
      return candidate;
    }

    candidate.outputPath = `content/${candidate.collection}/${cleaned.slug}.mdx`;
    candidate.destinationPath = destinationPathFor(
      candidate.collection,
      cleaned.slug,
      options,
    );
    candidate.sourcePath = urlPath(record.url);
    return candidate;
  });

  const byOutputPath = new Map<string, Candidate[]>();
  for (const candidate of candidates) {
    if (!candidate.outputPath) continue;
    // Content directories are deployed to case-insensitive filesystems too, so
    // treat paths that differ only by case as collisions.
    const key = candidate.outputPath.toLowerCase();
    const list = byOutputPath.get(key) ?? [];
    list.push(candidate);
    byOutputPath.set(key, list);
  }
  for (const collisions of byOutputPath.values()) {
    if (collisions.length < 2) continue;
    const path = collisions[0]?.outputPath ?? "the same output path";
    for (const candidate of collisions) {
      if (candidate.state === "pending") {
        markFailed(
          candidate,
          "OUTPUT_PATH_COLLISION",
          `Multiple source records resolve to ${path}; none was emitted. Resolve the duplicate slugs and rerun.`,
          "slug",
        );
      }
    }
  }

  const total = candidates.length;
  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    if (!candidate) continue;
    onProgress?.(index, total);

    if (candidate.state !== "pending") {
      candidate.outcome ??= outcomeFor(
        candidate,
        candidate.state === "skipped" ? "skipped" : "failed",
      );
      continue;
    }

    const { record } = candidate;
    const diagnostics = candidate.diagnostics;

    let body: ReturnType<typeof htmlToMdx>;
    try {
      body = htmlToMdx(record.contentHtml);
    } catch (error) {
      markFailedOutcome(
        candidate,
        error instanceof Error
          ? error.message
          : "The record's content could not be converted to MDX.",
      );
      continue;
    }

    for (const item of body.diagnostics) {
      pushDiagnostic(diagnostics, { ...item, recordId: record.id });
    }
    if (!record.contentHtml.trim()) {
      pushDiagnostic(diagnostics, {
        code: "EMPTY_CONTENT",
        severity: "warning",
        recordId: record.id,
        field: "content",
        message: "The record has no body content; an empty MDX body was emitted.",
      });
    }

    const localImages = body.images.filter(
      (url) => !/^(?:https?:)?\/\//i.test(url),
    );
    for (const image of localImages) {
      pushDiagnostic(diagnostics, {
        code: "LOCAL_MEDIA_NOT_PACKAGED",
        severity: "warning",
        recordId: record.id,
        field: "media",
        message: `Local media reference was preserved but not packaged: ${image}`,
      });
    }

    const date = formatDate(record.date, "date", record.id, diagnostics);
    const updated = formatDate(record.updated, "updated", record.id, diagnostics);
    const descriptionSource = record.description?.trim();
    const description = descriptionSource
      ? htmlToPlainText(descriptionSource)
      : "";
    const extras = Object.fromEntries(
      Object.entries(record.extras).filter(([, value]) => value !== ""),
    );

    const frontmatterData: FrontmatterSchema = {
      title: record.title,
      slug: candidate.slug ?? "",
      ...(description ? { description } : {}),
      ...(date ? { date } : {}),
      ...(updated ? { updated } : {}),
      ...(record.author ? { author: record.author } : {}),
      ...(record.tags.length > 0 ? { tags: uniqueStrings(record.tags) } : {}),
      ...(record.categories.length > 0
        ? { categories: uniqueStrings(record.categories) }
        : {}),
      source: {
        platform: adapter.formatLabel,
        id: record.id,
        ...(record.url ? { url: record.url } : {}),
      },
      ...(Object.keys(extras).length > 0
        ? { migration: { extra: extras } }
        : {}),
    };

    let mdx: string;
    try {
      mdx = renderMdx(frontmatterData, body.markdown);
    } catch (error) {
      markFailedOutcome(
        candidate,
        error instanceof Error
          ? error.message
          : "Frontmatter could not be serialized.",
      );
      continue;
    }

    candidate.state = "emitted";
    candidate.metadataRetained = countRetainedMetadata(frontmatterData);
    candidate.fileContent = mdx;
    candidate.links = body.links;
    candidate.images = body.images;
    const outcome: RecordOutcome = outcomeFor(candidate, "converted");
    outcome.frontmatter = frontmatterData as unknown as Record<string, unknown>;
    outcome.markdown = body.markdown;
    outcome.diagnostics = withRecord(diagnostics, record.id);
    outcome.status = outcome.diagnostics.some(
      (item) => item.severity === "warning",
    )
      ? "converted_with_warnings"
      : "converted";
    candidate.outcome = outcome;
  }
  onProgress?.(total, total);

  const emitted = candidates.filter(
    (candidate): candidate is Candidate & {
      outcome: RecordOutcome;
      outputPath: string;
      destinationPath: string;
      collection: Collection;
    } =>
      candidate.state === "emitted" &&
      Boolean(candidate.outcome) &&
      Boolean(candidate.outputPath) &&
      Boolean(candidate.destinationPath) &&
      Boolean(candidate.collection),
  );

  const knownPaths = new Set<string>();
  for (const candidate of emitted) {
    knownPaths.add(normalizePathname(candidate.destinationPath));
    if (candidate.sourcePath) knownPaths.add(candidate.sourcePath);
  }

  let internalChecked = 0;
  let internalResolved = 0;
  const linkIssues: LinkIssue[] = [];
  for (const candidate of emitted) {
    for (const href of candidate.links ?? []) {
      if (!href || href.startsWith("#")) continue;
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue;
      internalChecked += 1;
      if (!href.startsWith("/")) {
        linkIssues.push({ recordId: candidate.record.id, href });
        continue;
      }
      const path = normalizePathname(new URL(href, "https://link.invalid").pathname);
      if (knownPaths.has(path)) {
        internalResolved += 1;
        continue;
      }
      linkIssues.push({ recordId: candidate.record.id, href });
      pushDiagnostic(candidate.diagnostics, {
        code: "INTERNAL_LINK_UNRESOLVED",
        severity: "warning",
        recordId: candidate.record.id,
        field: "links",
        message: `Internal link target was not found among migrated destinations: ${href}`,
      });
    }
    candidate.outcome.diagnostics = withRecord(
      candidate.diagnostics,
      candidate.record.id,
    );
    if (
      candidate.outcome.status === "converted" &&
      candidate.diagnostics.some((item) => item.severity === "warning")
    ) {
      candidate.outcome.status = "converted_with_warnings";
    }
  }

  let localImages = 0;
  let externalImages = 0;
  for (const candidate of emitted) {
    for (const image of candidate.images ?? []) {
      if (/^(?:https?:)?\/\//i.test(image)) externalImages += 1;
      else localImages += 1;
    }
  }

  const proposedRedirects = new Map<string, RedirectEntry>();
  const duplicateRedirectSources = new Set<string>();
  const redirectIssues: RedirectDiagnostic[] = [];
  for (const candidate of emitted) {
    if (!candidate.sourcePath) continue;
    const source = normalizePathname(candidate.sourcePath);
    const destination = normalizePathname(candidate.destinationPath);
    if (source === destination) continue;
    const existing = proposedRedirects.get(source);
    if (existing && existing.destination !== destination) {
      duplicateRedirectSources.add(source);
      continue;
    }
    proposedRedirects.set(source, { source, destination, status: 301 });
  }
  for (const source of duplicateRedirectSources) {
    proposedRedirects.delete(source);
    redirectIssues.push({
      code: "REDIRECT_CONFLICT",
      severity: "error",
      source,
      message: `Multiple records produce different destinations for redirect source ${source}; no redirect was emitted for it.`,
    });
  }

  let redirects = [...proposedRedirects.values()];
  const destinationPaths = new Set(
    emitted.map((candidate) => normalizePathname(candidate.destinationPath)),
  );
  redirects = redirects.filter((entry) => {
    if (!entry.source.startsWith("/") || !entry.destination.startsWith("/")) {
      redirectIssues.push({
        code: "REDIRECT_INVALID_PATH",
        severity: "error",
        message: "A redirect source or destination was not an absolute site path.",
        source: entry.source,
      });
      return false;
    }
    if (!destinationPaths.has(entry.destination)) {
      redirectIssues.push({
        code: "REDIRECT_MISSING_TARGET",
        severity: "error",
        message: `Redirect destination is not an emitted content path: ${entry.destination}`,
        source: entry.source,
      });
      return false;
    }
    return true;
  });

  const redirectMap = new Map(redirects.map((entry) => [entry.source, entry]));
  const loopSources = new Set<string>();
  for (const entry of redirects) {
    const seen = new Set<string>();
    let current = entry.source;
    while (current) {
      if (seen.has(current)) {
        for (const path of seen) loopSources.add(path);
        break;
      }
      seen.add(current);
      const next = redirectMap.get(current);
      current = next?.destination ?? "";
    }
  }
  if (loopSources.size > 0) {
    for (const source of loopSources) {
      redirectIssues.push({
        code: "REDIRECT_LOOP",
        severity: "error",
        message: "Redirect participates in a loop; it was not emitted.",
        source,
      });
    }
    redirects = redirects.filter((entry) => !loopSources.has(entry.source));
  }
  redirects.sort((a, b) => a.source.localeCompare(b.source));
  for (const issue of redirectIssues) globalDiagnostics.push(issue);

  let changedUrlsKnown = 0;
  let unmeasurableChange = 0;
  for (const candidate of emitted) {
    if (!candidate.sourcePath) {
      if (candidate.destinationPath) unmeasurableChange += 1;
      continue;
    }
    if (
      normalizePathname(candidate.sourcePath) !==
      normalizePathname(candidate.destinationPath)
    ) {
      changedUrlsKnown += 1;
    }
  }

  const outcomeRecords = candidates.map((candidate) => {
    if (candidate.outcome) return candidate.outcome;
    markFailed(
      candidate,
      "TRANSFORMATION_FAILED",
      "The record was not processed because the run ended early.",
    );
    return candidate.outcome ?? outcomeFor(candidate, "failed");
  });
  const counts = {
    source: outcomeRecords.length,
    converted: outcomeRecords.filter((item) => item.status === "converted").length,
    convertedWithWarnings: outcomeRecords.filter(
      (item) => item.status === "converted_with_warnings",
    ).length,
    skipped: outcomeRecords.filter((item) => item.status === "skipped").length,
    failed: outcomeRecords.filter((item) => item.status === "failed").length,
  };
  const attempted = counts.converted + counts.convertedWithWarnings + counts.failed;
  const metadataDetected = candidates
    .filter((candidate) => candidate.state !== "skipped")
    .reduce((sum, candidate) => sum + candidate.metadataDetected, 0);
  const metadataRetained = candidates.reduce(
    (sum, candidate) => sum + candidate.metadataRetained,
    0,
  );

  const metrics: QualityMetrics = {
    contentConversion: metric(counts.converted + counts.convertedWithWarnings, attempted),
    failedRecords: metric(counts.failed, attempted),
    metadataPreservation: metric(metadataRetained, metadataDetected),
    assetAvailability: metric(0, localImages),
    internalLinkResolution: metric(internalResolved, internalChecked),
    redirectCoverage: metric(redirects.length, changedUrlsKnown),
  };

  const failedRecords = candidates
    .filter((candidate) => candidate.state === "failed")
    .map((candidate) => ({
      sourceId: candidate.record.id,
      sourceType: candidate.record.sourceType,
      source: adapter.formatLabel,
      raw: candidate.record.raw,
      diagnostics: withRecord(candidate.diagnostics, candidate.record.id),
    }));

  const failuresDocument = {
    engineVersion: ENGINE_VERSION,
    source: adapter.formatLabel,
    note: "This file contains source records that were not emitted as content. Treat it as potentially private.",
    records: failedRecords,
  };

  const redirectFiles: PackageFile[] = [
    {
      path: "redirects/redirects.json",
      content: `${JSON.stringify(redirects, null, 2)}\n`,
    },
    {
      path: "redirects/redirects.csv",
      content: redirectsCsv(redirects),
    },
    {
      path: "redirects/next-config.redirects.mjs",
      content: nextRedirectsConfig(redirects),
    },
    {
      path: "redirects/_redirects",
      content: cloudflareRedirects(redirects),
    },
  ];

  const report = {
    engineVersion: ENGINE_VERSION,
    source: {
      platform: adapter.formatLabel,
      fileName: input.fileName,
      fingerprint: sourceHash,
    },
    destination: {
      collection: options.collection,
      postUrlPrefix: normalizeUrlPrefix(options.postUrlPrefix, "blog") || "/",
      pageUrlPrefix: normalizeUrlPrefix(options.pageUrlPrefix, "") || "/",
      ...(sourceSupportsMapping(input.source)
        ? { mapping: options.mapping }
        : {}),
    },
    counts,
    metrics,
    records: outcomeRecords.map((record) => ({
      sourceId: record.sourceId,
      sourceType: record.sourceType,
      title: record.title,
      status: record.status,
      outputPath: record.outputPath,
      destinationPath: record.destinationPath,
      diagnostics: record.diagnostics,
    })),
    links: {
      checked: internalChecked,
      resolved: internalResolved,
      issues: linkIssues,
    },
    media: {
      localReferences: localImages,
      externalReferences: externalImages,
      localFilesPackaged: 0,
      note: "Media URLs are preserved. Binary media import is not part of this core utility.",
    },
    redirects: {
      generated: redirects.length,
      changedUrlsWithKnownPaths: changedUrlsKnown,
      recordsWithoutSourceUrl: unmeasurableChange,
      issues: redirectIssues,
    },
    diagnostics: [
      ...globalDiagnostics,
      ...outcomeRecords.flatMap((record) => record.diagnostics),
    ],
  };

  const readme = packageReadme(adapter.formatLabel);
  const reportMarkdown = reportToMarkdown(report);
  const baseFiles: PackageFile[] = [
    {
      path: "README.md",
      content: readme,
    },
    {
      path: "migration-report.json",
      content: `${JSON.stringify(report, null, 2)}\n`,
    },
    {
      path: "migration-report.md",
      content: reportMarkdown,
    },
    {
      path: "failed-records.json",
      content: `${JSON.stringify(failuresDocument, null, 2)}\n`,
    },
    ...emitted.flatMap((candidate) =>
      candidate.outcome.outputPath && candidate.fileContent
        ? [
            {
              path: candidate.outcome.outputPath,
              content: candidate.fileContent,
            },
          ]
        : [],
    ),
    ...redirectFiles,
  ];

  const totalBytes = baseFiles.reduce(
    (sum, file) => sum + file.content.length,
    0,
  );
  if (totalBytes > MAX_PACKAGE_BYTES) {
    throw new MigrationError(
      "PACKAGE_TOO_LARGE",
      "The generated package exceeds the supported output size.",
    );
  }

  const hashes = await Promise.all(
    baseFiles.map(async (file) => ({
      path: file.path,
      sha256: await sha256Hex(file.content),
    })),
  );
  const manifest = {
    engineVersion: ENGINE_VERSION,
    outputSchemaVersion: "1.0",
    input: {
      fileName: input.fileName,
      source: input.source,
      platform: adapter.formatLabel,
      bytes: input.bytes.byteLength,
      fingerprint: sourceHash,
    },
    destination: {
      collection: options.collection,
      postUrlPrefix: normalizeUrlPrefix(options.postUrlPrefix, "blog") || "/",
      pageUrlPrefix: normalizeUrlPrefix(options.pageUrlPrefix, "") || "/",
      ...(sourceSupportsMapping(input.source)
        ? { mapping: options.mapping }
        : {}),
    },
    records: outcomeRecords.map((record) => ({
      sourceId: record.sourceId,
      sourceType: record.sourceType,
      status: record.status,
      outputPath: record.outputPath,
    })),
    outputs: hashes.sort((a, b) => a.path.localeCompare(b.path)),
    diagnostics: report.diagnostics,
  };

  const files: PackageFile[] = [
    ...baseFiles,
    {
      path: "manifest.json",
      content: `${JSON.stringify(manifest, null, 2)}\n`,
    },
  ].sort((a, b) => a.path.localeCompare(b.path));

  return {
    engineVersion: ENGINE_VERSION,
    source: input.source,
    sourceLabel: adapter.formatLabel,
    sourceHash,
    options,
    records: outcomeRecords,
    files,
    manifest,
    report,
    redirects,
    diagnostics: [
      ...globalDiagnostics,
      ...outcomeRecords.flatMap((record) => record.diagnostics),
    ],
  };
}

function csvEscape(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

function redirectsCsv(redirects: RedirectEntry[]): string {
  return [
    "source,destination,status",
    ...redirects.map(
      (entry) =>
        `${csvEscape(entry.source)},${csvEscape(entry.destination)},${String(entry.status)}`,
    ),
  ].join("\n") + "\n";
}

function nextRedirectsConfig(redirects: RedirectEntry[]): string {
  const entries = redirects
    .map(
      (entry) =>
        `  { source: ${JSON.stringify(entry.source)}, destination: ${JSON.stringify(
          entry.destination,
        )}, statusCode: ${String(entry.status)} },`,
    )
    .join("\n");
  return `// Example for next.config.mjs: merge this array into redirects().
export const redirects = [${entries ? `\n${entries}\n` : ""}];
`;
}

function cloudflareRedirects(redirects: RedirectEntry[]): string {
  return [
    "# Optional Cloudflare _redirects output. Place it in the deployed static asset directory and verify it in a preview.",
    ...redirects.map(
      (entry) => `${entry.source} ${entry.destination} ${String(entry.status)}`,
    ),
  ].join("\n") + "\n";
}

function packageReadme(sourceLabel: string): string {
  return `# CMS migration package

Generated from **${sourceLabel}** by Pantaleone's browser-based CMS migration utility.

## What is included

- \`content/\`: MDX files ready to copy into a Next.js content directory.
- \`redirects/\`: CSV, JSON, a Next.js config example, and an optional Cloudflare \`_redirects\` file.
- \`manifest.json\`: input fingerprint, engine version, destination configuration, record outcomes, output paths, and hashes.
- \`migration-report.json\` and \`migration-report.md\`: validation results and per-metric numerators and denominators.
- \`failed-records.json\`: records that failed, with their source data and diagnostics. This file may contain private content.

## What is not included

This tool does not deploy content, edit your application, or fetch and package media binaries. Image and file URLs are preserved in frontmatter or Markdown. A local media URL is reported as not packaged and must be supplied separately.

The tool does not guarantee search rankings. Review the report and test the destination before launch.

\`content/\` is the only directory to copy into the application. Root files and \`redirects/\` are for review and manual integration.

## Install the content

1. Copy \`content/posts/\` and/or \`content/pages/\` into your Next.js content directory, or into the location your content loader reads.
2. Keep each collection's directory name consistent with your loader. Frontmatter fields are \`title\`, \`slug\`, optional \`description\`, \`date\`, \`updated\`, \`author\`, \`tags\`, \`categories\`, and \`source\`, plus \`migration.extra\` when unmapped metadata was preserved.
3. Add or update the content schema and route loader so those fields are accepted. Ensure your MDX renderer permits the Markdown generated here and does not evaluate untrusted MDX.
4. Add your media files separately. Update any local media paths in the generated content or report.
5. Review \`migration-report.md\`. Resolve failed records using \`failed-records.json\`; failed records are not present in \`content/\`.

## Apply redirects

Choose one output, not all of them.

- **Next.js:** merge the objects in \`redirects/next-config.redirects.mjs\` into your \`redirects()\` configuration. The example uses \`source\`, \`destination\`, and \`statusCode: 301\`.
- **Cloudflare Workers static assets:** place \`redirects/_redirects\` in your deployed asset directory only if your Worker uses static-asset redirect support. Redirects run before asset matching; verify the rule in a preview.
- **Other hosting:** import \`redirects/redirects.csv\` or \`redirects/redirects.json\` into your redirect table.

Redirects are generated only for changed URLs where both the source URL and destination path are known. Check the report for conflicts, loops, missing targets, and records without a source URL.

## Verify before launch

1. Run your content/schema validation and build.
2. Check a sample of generated routes, internal links, and redirects with real HTTP requests.
3. Verify canonical URLs and sitemap entries against the new host.
4. Review the report's failed-record count and each separate metric. A high conversion percentage does not make failed records acceptable.
5. If local media references remain, supply those files before publishing.

## Determinism

The manifest fingerprints the exact input bytes, engine version, configuration, record outcomes, and generated files. The same input, configuration, and engine version produce the same content. Engine upgrades may change output; keep the old package until the new one is reviewed.
`;
}

function pct(value: Metric): string {
  return value.rate === null ? "not applicable" : `${(value.rate * 100).toFixed(1)}%`;
}

function reportToMarkdown(report: MigrationReport): string {
  const { counts, metrics, diagnostics, records } = report;
  const rows = [
    ["Content conversion", metrics.contentConversion],
    ["Failed records", metrics.failedRecords],
    ["Metadata preservation", metrics.metadataPreservation],
    ["Asset availability", metrics.assetAvailability],
    ["Internal link resolution", metrics.internalLinkResolution],
    ["Redirect coverage", metrics.redirectCoverage],
  ] as const;

  return `# Migration report

## Record outcomes

- Source records: ${String(counts.source)}
- Converted: ${String(counts.converted)}
- Converted with warnings: ${String(counts.convertedWithWarnings)}
- Skipped by policy: ${String(counts.skipped)}
- Failed: ${String(counts.failed)}

Skipped records are not included in success or failure denominators.

## Quality metrics

Each metric is independent. Failed records are never hidden inside another metric.

| Metric | Result | Retained / applicable |
|---|---:|---:|
${rows
  .map(
    ([label, value]) =>
      `| ${label} | ${pct(value)} | ${String(value.numerator)} / ${String(value.denominator)} |`,
  )
  .join("\n")}

## Diagnostics

${diagnostics.length === 0 ? "No diagnostics were recorded." : diagnostics.map((item) => `- **${item.severity.toUpperCase()} ${item.code}**${item.recordId ? ` (${item.recordId})` : ""}: ${item.message}`).join("\n")}

## Records

${records.length === 0 ? "No records." : records.map((record) => `- **${record.status}** — ${record.title || "(untitled)"}${record.outputPath ? ` → ${record.outputPath}` : ""} [${record.sourceId}]`).join("\n")}
`;
}
