"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { MIGRATION_SOURCES } from "../constants";
import { trackCmsMigrationEvent } from "../analytics";
import { MAX_INPUT_BYTES } from "../engine/limits";
import { sourceSupportsMapping } from "../engine/types";
import type {
  ClientMigrationResult,
  Collection,
  CsvMapping,
  Diagnostic,
  MigrationInput,
  MigrationOptions,
  MigrationSource,
  QualityMetrics,
  SourceInspection,
} from "../engine/types";
import {
  inspectSourceInWorker,
  startMigrationInWorker,
} from "../worker/client";

const MAPPING_FIELDS: Array<{
  key: keyof CsvMapping;
  label: string;
  required?: boolean;
}> = [
  { key: "title", label: "Title", required: true },
  { key: "content", label: "Content", required: true },
  { key: "slug", label: "Slug or handle" },
  { key: "date", label: "Published date" },
  { key: "updated", label: "Updated date" },
  { key: "description", label: "Description or SEO description" },
  { key: "seoTitle", label: "SEO title" },
  { key: "author", label: "Author" },
  { key: "tags", label: "Tags" },
  { key: "categories", label: "Categories" },
  { key: "url", label: "Canonical URL" },
  { key: "featuredImage", label: "Featured image URL" },
  { key: "status", label: "Status" },
];

const METRIC_LABELS: Array<[keyof QualityMetrics, string]> = [
  ["contentConversion", "Content converted"],
  ["failedRecords", "Failed records"],
  ["metadataPreservation", "Metadata retained"],
  ["assetAvailability", "Local media available"],
  ["internalLinkResolution", "Internal links resolved"],
  ["redirectCoverage", "Redirect coverage"],
];

interface LoadedFile {
  name: string;
  bytes: Uint8Array;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The operation could not be completed.";
}

function errorCode(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return "UNKNOWN";
}

function formatBytes(value: number): string {
  if (value < 1024) return `${String(value)} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KiB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MiB`;
}

function percent(value: number | null): string {
  return value === null ? "N/A" : `${(value * 100).toFixed(1)}%`;
}

function statusTone(status: string): string {
  if (status === "failed") return "text-destructive";
  if (status === "skipped") return "text-muted-foreground";
  if (status === "converted_with_warnings") return "text-amber-600 dark:text-amber-400";
  return "text-success";
}

function DiagnosticList({ items }: { items: Diagnostic[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-2 text-sm">
      {items.map((item, index) => (
        <li
          key={`${item.code}-${item.recordId ?? "run"}-${String(index)}`}
          className="flex gap-2"
        >
          {item.severity === "error" ? (
            <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          ) : (
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <span>
            <span className="font-medium">{item.code}</span>
            {item.recordId ? ` (${item.recordId})` : ""}: {item.message}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ResultPanel({
  result,
  onDownload,
}: {
  result: ClientMigrationResult;
  onDownload: () => void;
}) {
  const records = result.records;
  const shownRecords = records.slice(0, 100);
  const files = result.filePaths;
  const shownFiles = files.slice(0, 12);
  const diagnostics = result.diagnostics;

  return (
    <section
      aria-labelledby="migration-result-heading"
      className="space-y-6 rounded-lg border border-edge bg-card p-5"
      tabIndex={-1}
    >
      <div>
        <h2 id="migration-result-heading" className="text-lg font-semibold">
          4. Review conversion
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Generated locally from {result.sourceLabel}. Check counts, warnings and
          failed records before exporting. Nothing has been uploaded.
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Source", result.counts.source],
          ["Converted", result.counts.converted],
          ["With warnings", result.counts.convertedWithWarnings],
          ["Skipped", result.counts.skipped],
          ["Failed", result.counts.failed],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-edge p-3">
            <dt className="text-xs text-muted-foreground uppercase">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {String(value)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="overflow-x-auto rounded-lg border border-edge">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <caption className="sr-only">
            Quality metrics. Percentages use the denominator shown beside each
            result.
          </caption>
          <thead className="bg-muted/40 text-xs uppercase">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Metric</th>
              <th scope="col" className="px-3 py-2 font-medium">Result</th>
              <th scope="col" className="px-3 py-2 font-medium">
                Retained or resolved / applicable
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-edge">
            {METRIC_LABELS.map(([key, label]) => {
              const value = result.metrics[key];
              return (
                <tr key={key}>
                  <th scope="row" className="px-3 py-2 font-medium">{label}</th>
                  <td className="px-3 py-2 tabular-nums">{percent(value.rate)}</td>
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">
                    {value.numerator} / {value.denominator}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Metrics are independent. Skipped records are not included in conversion
        or failure denominators; failed records are always shown separately.
      </p>

      {diagnostics.length > 0 && (
        <details className="rounded-lg border border-edge p-4" open>
          <summary className="cursor-pointer text-sm font-medium">
            Diagnostics ({result.diagnosticsTotal})
          </summary>
          <div className="mt-3 max-h-80 overflow-y-auto pr-2">
            <DiagnosticList items={diagnostics} />
            {result.diagnosticsTotal > diagnostics.length && (
              <p className="mt-2 text-xs text-muted-foreground">
                Showing the first {diagnostics.length} of {result.diagnosticsTotal}.
                The full list is in migration-report.json.
              </p>
            )}
          </div>
        </details>
      )}

      <details className="rounded-lg border border-edge p-4">
        <summary className="cursor-pointer text-sm font-medium">
          Records ({result.recordsTotal})
        </summary>
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Title</th>
                <th className="py-2 font-medium">Output</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge align-top">
              {shownRecords.map((record, index) => (
                <tr key={`${record.sourceId}-${String(index)}`}>
                  <td className={cn("py-2 pr-3 whitespace-nowrap", statusTone(record.status))}>
                    {record.status.replaceAll("_", " ")}
                  </td>
                  <td className="py-2 pr-3">
                    {record.title || "(untitled)"}
                    <span className="block text-xs text-muted-foreground">
                      {record.sourceId}
                    </span>
                  </td>
                  <td className="py-2 font-mono text-xs break-all">
                    {record.outputPath ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {result.recordsTotal > shownRecords.length && (
            <p className="mt-2 text-xs text-muted-foreground">
              Showing the first {shownRecords.length} of {result.recordsTotal}. The full
              list is in migration-report.json.
            </p>
          )}
        </div>
      </details>

      <details className="rounded-lg border border-edge p-4">
        <summary className="cursor-pointer text-sm font-medium">
          Package contents ({files.length} files)
        </summary>
        <ul className="mt-3 space-y-1 font-mono text-xs">
          {shownFiles.map((file) => (
            <li key={file} className="break-all">{file}</li>
          ))}
          {files.length > shownFiles.length && (
            <li className="text-muted-foreground">
              …and {files.length - shownFiles.length} more in the ZIP.
            </li>
          )}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          The ZIP contains README.md with installation and redirect instructions,
          the manifest, reports, failed-record data, content, and redirect examples.
        </p>
      </details>

      <div className="flex flex-col gap-4 border-t border-edge pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold">5. Export package</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Download the reviewed files as one ZIP. Nothing is deployed.
          </p>
        </div>
        <Button type="button" onClick={onDownload}>
          <Download className="size-4" />
          Download package
        </Button>
      </div>
    </section>
  );
}

export default function CmsMigrationTool() {
  const [source, setSource] = useState<MigrationSource>("wordpress-wxr");
  const [loadedFile, setLoadedFile] = useState<LoadedFile | null>(null);
  const [inspection, setInspection] = useState<SourceInspection | null>(null);
  const [mapping, setMapping] = useState<CsvMapping | null>(null);
  const [collection, setCollection] = useState<Collection>("posts");
  const [postUrlPrefix, setPostUrlPrefix] = useState("/blog");
  const [pageUrlPrefix, setPageUrlPrefix] = useState("/");
  const [phase, setPhase] = useState<
    "idle" | "inspecting" | "ready" | "running" | "done"
  >("idle");
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(
    null,
  );
  const [result, setResult] = useState<ClientMigrationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const runRef = useRef<{ cancel: () => void } | null>(null);
  const inspectRequestRef = useRef(0);

  const currentSource =
    MIGRATION_SOURCES.find((item) => item.id === source) ??
    MIGRATION_SOURCES[0]!;
  const supportsMapping = sourceSupportsMapping(source);

  useEffect(() => {
    trackCmsMigrationEvent("cms_migration_page_view");
    return () => {
      runRef.current?.cancel();
    };
  }, []);

  function resetResult() {
    setResult(null);
    setError(null);
    setProgress(null);
    setPhase("idle");
  }

  function clearFile() {
    inspectRequestRef.current += 1;
    runRef.current?.cancel();
    runRef.current = null;
    setLoadedFile(null);
    setInspection(null);
    setMapping(null);
    resetResult();
    if (inputRef.current) inputRef.current.value = "";
  }

  function chooseSource(next: MigrationSource) {
    if (next === source) return;
    trackCmsMigrationEvent("cms_migration_source_selected", { source: next });
    clearFile();
    setSource(next);
  }

  async function inspectFile(file: File) {
    if (phase === "running" || phase === "inspecting") return;
    const requestId = inspectRequestRef.current + 1;
    inspectRequestRef.current = requestId;
    runRef.current?.cancel();
    runRef.current = null;
    setResult(null);
    setError(null);
    setInspection(null);
    setMapping(null);
    setProgress(null);
    setPhase("inspecting");

    if (file.size > MAX_INPUT_BYTES) {
      setLoadedFile(null);
      setPhase("idle");
      setError(
        `The file is larger than the ${String(MAX_INPUT_BYTES / (1024 * 1024))} MiB limit for this browser utility.`,
      );
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (requestId !== inspectRequestRef.current) return;
      const input: MigrationInput = {
        source,
        fileName: file.name,
        bytes,
      };
      const detected = await inspectSourceInWorker(input);
      if (requestId !== inspectRequestRef.current) return;
      setLoadedFile({ name: file.name, bytes });
      setInspection(detected);
      setMapping(detected.suggestedMapping ?? null);
      setPhase("ready");
    } catch (caught) {
      if (requestId !== inspectRequestRef.current) return;
      trackCmsMigrationEvent("cms_migration_failed", {
        source,
        code: errorCode(caught),
      });
      setLoadedFile(null);
      setPhase("idle");
      setError(errorMessage(caught));
    }
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void inspectFile(file);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void inspectFile(file);
  }

  function configChanged() {
    if (phase === "done") {
      setResult(null);
      setPhase("ready");
    }
  }

  async function run() {
    if (!loadedFile || !inspection) return;
    if (supportsMapping && mapping && (!mapping.title || !mapping.content)) {
      setError("Map both a title field and a content field before converting.");
      return;
    }
    const options: MigrationOptions = {
      collection,
      postUrlPrefix,
      pageUrlPrefix,
      ...(supportsMapping && mapping ? { mapping } : {}),
    };
    const input: MigrationInput = {
      source,
      fileName: loadedFile.name,
      bytes: loadedFile.bytes,
    };

    setResult(null);
    setError(null);
    setProgress({ completed: 0, total: inspection.recordCount });
    setPhase("running");
    trackCmsMigrationEvent("cms_migration_started", { source });
    const runHandle = startMigrationInWorker(input, options, (completed, total) => {
      setProgress({ completed, total });
    });
    runRef.current = runHandle;

    try {
      const nextResult = await runHandle.promise;
      setResult(nextResult);
      setPhase("done");
      trackCmsMigrationEvent("cms_migration_completed", { source });
      for (const code of nextResult.warningCodes) {
        trackCmsMigrationEvent("cms_migration_warning", { source, code });
      }
      window.setTimeout(() => resultRef.current?.focus(), 0);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        setPhase("ready");
      } else {
        trackCmsMigrationEvent("cms_migration_failed", {
          source,
          code: errorCode(caught),
        });
        setError(errorMessage(caught));
        setPhase("ready");
      }
    } finally {
      if (runRef.current === runHandle) runRef.current = null;
    }
  }

  function cancelRun() {
    runRef.current?.cancel();
    runRef.current = null;
    setProgress(null);
  }

  function download() {
    if (!result) return;
    try {
      const blob = new Blob([result.zip as BlobPart], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `cms-migration-${source}.zip`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackCmsMigrationEvent("cms_migration_exported", { source });
    } catch (caught) {
      trackCmsMigrationEvent("cms_migration_failed", {
        source,
        code: errorCode(caught),
      });
      setError(errorMessage(caught));
    }
  }

  const running = phase === "running";
  const canRun =
    phase === "ready" &&
    Boolean(loadedFile) &&
    Boolean(inspection) &&
    (!supportsMapping || Boolean(mapping?.title && mapping.content));

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="source-step-heading"
        className="space-y-5 rounded-lg border border-edge bg-card p-4 sm:p-5"
      >
        <div>
          <h2 id="source-step-heading" className="text-lg font-semibold">
            1. Choose source
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Select the format that matches the export. The file is checked
            before conversion and stays in this browser.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Source format"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {MIGRATION_SOURCES.map((item) => {
            const active = item.id === source;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => chooseSource(item.id)}
                disabled={running || phase === "inspecting"}
                className={cn(
                  "rounded-md border p-4 text-left transition-colors disabled:opacity-60",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-foreground bg-muted/50"
                    : "border-edge hover:border-muted-foreground",
                )}
              >
                <span className="block text-sm font-semibold">{item.label}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {item.description}
                </span>
              </button>
            );
          })}
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "rounded-lg border border-dashed p-6 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
            dragging ? "border-foreground bg-muted/50" : "border-edge",
          )}
        >
          <FileUp className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium">
            {loadedFile ? loadedFile.name : `Drop a file or choose one for ${currentSource.label}`}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {loadedFile
              ? `${formatBytes(loadedFile.bytes.byteLength)} · stays in this browser`
              : `Up to ${String(MAX_INPUT_BYTES / (1024 * 1024))} MiB · ${currentSource.accept}`}
          </p>
          <label htmlFor="cms-source-file" className="sr-only">
            Choose an export file
          </label>
          <input
            ref={inputRef}
            id="cms-source-file"
            type="file"
            accept={currentSource.accept}
            onChange={onInputChange}
            disabled={running || phase === "inspecting"}
            className="sr-only"
          />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={running || phase === "inspecting"}
            >
              {phase === "inspecting" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              {loadedFile ? "Choose another file" : "Choose file"}
            </Button>
            {loadedFile && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFile}
                disabled={running || phase === "inspecting"}
              >
                Clear
              </Button>
            )}
          </div>
          {phase === "inspecting" && (
            <p role="status" className="mt-3 text-sm text-muted-foreground">
              Reading the export structure…
            </p>
          )}
        </div>
      </section>

      {inspection && (
        <section
          aria-labelledby="inspect-step-heading"
          className="space-y-4 rounded-lg border border-edge bg-card p-5"
        >
          <div>
            <h2 id="inspect-step-heading" className="text-lg font-semibold">
              2. Inspect content
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The tool detected the format and counted records before any output
              settings are applied.
            </p>
          </div>
          <div
            role="status"
            className="flex items-start gap-3 rounded-md border border-edge bg-muted/30 p-4 text-sm"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
            <div>
              <p>
                Detected {inspection.sourceLabel}: {inspection.recordCount}{" "}
                {inspection.recordCount === 1 ? "record" : "records"}.
                {inspection.warnings.length > 0
                  ? ` ${inspection.warnings.join(" ")}`
                  : ""}
              </p>
              {inspection.detection && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Signature: {inspection.detection.format} ·{" "}
                  {inspection.detection.confidence} confidence.
                  {inspection.detection.evidence.length > 0
                    ? ` ${inspection.detection.evidence.join(" ")}`
                    : ""}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {inspection && (
        <section
          aria-labelledby="mapping-step-heading"
          className="space-y-5 rounded-lg border border-edge bg-card p-5"
        >
          <div>
            <h2 id="mapping-step-heading" className="text-lg font-semibold">
              3. Configure output
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              WordPress WXR and Squarespace posts and pages are routed
              automatically. CSV and JSON records use one collection. Map fields
              when a source does not provide standard names; unmapped fields stay
              in metadata.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {supportsMapping && (
              <div className="space-y-2">
                <Label htmlFor="cms-collection">Collection</Label>
                <select
                  id="cms-collection"
                  value={collection}
                  onChange={(event) => {
                    configChanged();
                    setCollection(event.target.value as Collection);
                  }}
                  disabled={running}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <option value="posts">Posts</option>
                  <option value="pages">Pages</option>
                </select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="cms-post-prefix">Post URL prefix</Label>
              <Input
                id="cms-post-prefix"
                value={postUrlPrefix}
                onChange={(event) => {
                  configChanged();
                  setPostUrlPrefix(event.target.value);
                }}
                placeholder="/blog"
                disabled={running}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cms-page-prefix">Page URL prefix</Label>
              <Input
                id="cms-page-prefix"
                value={pageUrlPrefix}
                onChange={(event) => {
                  configChanged();
                  setPageUrlPrefix(event.target.value);
                }}
                placeholder="/"
                disabled={running}
              />
            </div>
          </div>

          {supportsMapping && mapping && inspection.headers.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium">
                {source === "generic-json" ? "JSON fields" : "Source fields"}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {MAPPING_FIELDS.map((field) => (
                  <div key={field.key} className="space-y-2">
                    <Label htmlFor={`cms-map-${field.key}`}>
                      {field.label}
                      {field.required ? " *" : ""}
                    </Label>
                    <select
                      id={`cms-map-${field.key}`}
                      value={mapping[field.key]}
                      onChange={(event) => {
                        configChanged();
                        setMapping({ ...mapping, [field.key]: event.target.value });
                      }}
                      disabled={running}
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <option value="">
                        {field.required ? "Choose a column" : "Not mapped"}
                      </option>
                      {inspection.headers.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              {(!mapping.title || !mapping.content) && (
                <p className="text-sm text-muted-foreground">
                  Map at least Title and Content to continue.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={() => void run()} disabled={!canRun}>
              {running ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              {running ? "Converting locally…" : "Review conversion"}
            </Button>
            {running && (
              <>
                <Button type="button" variant="outline" onClick={cancelRun}>
                  Cancel
                </Button>
                <span role="status" className="text-sm text-muted-foreground tabular-nums">
                  {progress?.total
                    ? `${String(progress.completed)} / ${String(progress.total)} records`
                    : "Preparing…"}
                </span>
              </>
            )}
          </div>
        </section>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <XCircle className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {result && (
        <div ref={resultRef} tabIndex={-1} className="outline-none">
          <ResultPanel result={result} onDownload={download} />
        </div>
      )}
    </div>
  );
}
