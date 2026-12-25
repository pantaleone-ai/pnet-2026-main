import { ENGINE_VERSION, MigrationError } from "../engine/types";
import type {
  ClientMigrationResult,
  MigrationInput,
  MigrationOptions,
  SourceInspection,
} from "../engine/types";
import type {
  MigrationWorkerMessage,
  MigrationWorkerRequest,
} from "./protocol";

function createWorker(): Worker {
  // Built by scripts/build-cms-worker.mjs before development/build runs. A
  // same-origin classic worker is required because Turbopack does not bundle
  // the TypeScript worker referenced through new Worker(new URL(...)).
  return new Worker(
    `/tools/cms-migration-worker.js?v=${encodeURIComponent(ENGINE_VERSION)}`,
  );
}

function copyInput(input: MigrationInput): {
  input: MigrationInput;
  buffer: ArrayBuffer;
} {
  const bytes = input.bytes.slice();
  return {
    input: { ...input, bytes },
    buffer: bytes.buffer as ArrayBuffer,
  };
}

function postRequest(
  worker: Worker,
  request: MigrationWorkerRequest,
  buffer: ArrayBuffer,
): void {
  worker.postMessage(request, [buffer]);
}

export function inspectSourceInWorker(
  input: MigrationInput,
): Promise<SourceInspection> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = createWorker();
    } catch {
      reject(
        new MigrationError(
          "WORKER_UNAVAILABLE",
          "This browser could not start the local conversion worker.",
        ),
      );
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<MigrationWorkerMessage>) => {
      const message = event.data;
      if (message.type === "inspection") {
        finish();
        resolve(message.inspection);
      } else if (message.type === "error") {
        finish();
        reject(new MigrationError(message.code, message.message));
      }
    };
    worker.onerror = () => {
      finish();
      reject(
        new MigrationError(
          "WORKER_FAILED",
          "The local conversion worker stopped unexpectedly.",
        ),
      );
    };

    const { input: safeInput, buffer } = copyInput(input);
    postRequest(worker, { type: "inspect", input: safeInput }, buffer);
  });
}

export function startMigrationInWorker(
  input: MigrationInput,
  options: MigrationOptions,
  onProgress?: (completed: number, total: number) => void,
): { promise: Promise<ClientMigrationResult>; cancel: () => void } {
  let worker: Worker | undefined;
  let rejectPromise: ((reason: unknown) => void) | undefined;
  let settled = false;

  const promise = new Promise<ClientMigrationResult>((resolve, reject) => {
    rejectPromise = reject;
    try {
      worker = createWorker();
    } catch {
      reject(
        new MigrationError(
          "WORKER_UNAVAILABLE",
          "This browser could not start the local conversion worker.",
        ),
      );
      return;
    }

    const currentWorker = worker;
    const finish = () => {
      if (settled) return;
      settled = true;
      currentWorker.terminate();
    };

    currentWorker.onmessage = (event: MessageEvent<MigrationWorkerMessage>) => {
      const message = event.data;
      if (message.type === "progress") {
        onProgress?.(message.completed, message.total);
      } else if (message.type === "result") {
        finish();
        resolve(message.result);
      } else if (message.type === "error") {
        finish();
        reject(new MigrationError(message.code, message.message));
      }
    };
    currentWorker.onerror = () => {
      finish();
      reject(
        new MigrationError(
          "WORKER_FAILED",
          "The local conversion worker stopped unexpectedly.",
        ),
      );
    };

    const { input: safeInput, buffer } = copyInput(input);
    postRequest(
      currentWorker,
      { type: "run", input: safeInput, options },
      buffer,
    );
  });

  const cancel = () => {
    if (!worker || settled) return;
    settled = true;
    worker.terminate();
    rejectPromise?.(new DOMException("Conversion cancelled.", "AbortError"));
  };

  return { promise, cancel };
}
