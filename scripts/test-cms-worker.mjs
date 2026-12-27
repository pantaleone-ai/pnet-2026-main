import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const messages = [];
const scope = {
  postMessage(message) {
    messages.push(message);
  },
  onmessage: null,
};

// A Web Worker has no DOM. Running the bundle with only `self` verifies the
// Markdown/MDX dependencies did not select their browser-document variants.
globalThis.self = scope;
// Hide Node's process global while importing and running the bundle. The
// browser Worker has no process, so any stray reference must fail here too.
const nodeProcess = globalThis.process;
globalThis.process = undefined;
await import(
  `${pathToFileURL("public/tools/cms-migration-worker.js").href}?v=${String(Date.now())}`
);

function next(type) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const timer = setInterval(() => {
      const found = messages.find((message) => message.type === type);
      if (found) {
        clearInterval(timer);
        resolve(found);
      } else if (Date.now() - started > 10_000) {
        clearInterval(timer);
        reject(new Error(`Timed out waiting for worker response: ${type}`));
      }
    }, 10);
  });
}

const bytes = new TextEncoder().encode(
  readFileSync(
    "features/tools/cms-migration/engine/__fixtures__/wordpress-wxr.xml",
    "utf8",
  ),
);
const input = {
  source: "wordpress-wxr",
  fileName: "wordpress-wxr.xml",
  bytes,
};

const inspectionPromise = next("inspection");
scope.onmessage({
  data: { type: "inspect", input },
});
const inspection = await inspectionPromise;
assert.equal(inspection.inspection.recordCount, 5);
messages.length = 0;

const resultPromise = next("result");
scope.onmessage({
  data: { type: "run", input, options: { collection: "posts" } },
});
const result = await resultPromise;
assert.equal(result.result.counts.failed, 0);
assert.equal(result.result.recordsTotal, 5);
assert.ok(result.result.warningCodes.includes("SHORTCODE_PRESERVED_LITERAL"));
assert.ok(
  result.result.filePaths.some(
    (path) => path === "content/posts/hello-world.mdx",
  ),
);
assert.deepEqual(
  [...result.result.zip.slice(0, 4)],
  [0x50, 0x4b, 0x03, 0x04],
);

console.log(
  `CMS worker bundle verified without DOM or process: ${String(inspection.inspection.recordCount)} inspected, ${String(result.result.filePaths.length)} files generated, ${String(result.result.zip.byteLength)} ZIP bytes returned.`,
);
globalThis.process = nodeProcess;
