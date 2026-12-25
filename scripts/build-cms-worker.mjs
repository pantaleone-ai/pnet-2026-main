import { mkdir } from "node:fs/promises";
import path from "node:path";

import { build } from "esbuild";

const outfile = path.join(
  process.cwd(),
  "public/tools/cms-migration-worker.js",
);

await mkdir(path.dirname(outfile), { recursive: true });
await build({
  entryPoints: [
    path.join(
      process.cwd(),
      "features/tools/cms-migration/worker/migration.worker.ts",
    ),
  ],
  outfile,
  bundle: true,
  format: "iife",
  platform: "browser",
  // Prefer worker export conditions where a package provides them. The
  // Markdown parser otherwise selects a DOM-based entity decoder that crashes
  // at load time because Web Workers have no document.
  conditions: ["worker"],
  // node-html-markdown's debug timing guards reference process.env inside the
  // browser bundle. Compile the disabled branch away for Worker runtime.
  define: {
    "process.env.LOG_PERF": "false",
  },
  target: "es2022",
  minify: true,
  legalComments: "none",
  logLevel: "warning",
});
