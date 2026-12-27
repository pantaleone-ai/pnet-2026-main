import { inspectMigration, runMigration } from "../engine";
import { buildZip } from "../engine/package";
import type { MigrationWorkerRequest } from "./protocol";

const scope = self as unknown as {
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
  onmessage: ((event: MessageEvent<MigrationWorkerRequest>) => void) | null;
};

function errorPayload(error: unknown): { code: string; message: string } {
  if (error && typeof error === "object") {
    const value = error as { code?: unknown; message?: unknown };
    return {
      code: typeof value.code === "string" ? value.code : "MIGRATION_FAILED",
      message:
        typeof value.message === "string"
          ? value.message
          : "The migration could not be completed.",
    };
  }
  return {
    code: "MIGRATION_FAILED",
    message: "The migration could not be completed.",
  };
}

async function handle(request: MigrationWorkerRequest): Promise<void> {
  try {
    if (request.type === "inspect") {
      scope.postMessage({
        type: "inspection",
        inspection: inspectMigration(request.input),
      });
      return;
    }
    let lastProgress = -1;
    const result = await runMigration(
      request.input,
      request.options,
      (completed, total) => {
        const step = Math.max(1, Math.ceil(total / 100));
        if (
          completed === 0 ||
          completed === total ||
          lastProgress < 0 ||
          completed - lastProgress >= step
        ) {
          lastProgress = completed;
          scope.postMessage({ type: "progress", completed, total });
        }
      },
    );
    const zip = buildZip(result.files);
    scope.postMessage(
      {
        type: "result",
        result: {
          engineVersion: result.engineVersion,
          sourceLabel: result.sourceLabel,
          counts: result.report.counts,
          metrics: result.report.metrics,
          records: result.report.records.slice(0, 100),
          recordsTotal: result.report.records.length,
          diagnostics: result.report.diagnostics.slice(0, 50),
          diagnosticsTotal: result.report.diagnostics.length,
          warningCodes: [
            ...new Set(
              result.report.diagnostics
                .filter((item) => item.severity === "warning")
                .map((item) => item.code),
            ),
          ],
          filePaths: result.files.map((file) => file.path),
          zip,
        },
      },
      [zip.buffer as ArrayBuffer],
    );
  } catch (error) {
    scope.postMessage({ type: "error", ...errorPayload(error) });
  }
}

scope.onmessage = (event) => {
  void handle(event.data);
};
