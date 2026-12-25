# CMS migration benchmarks

## Why limits exist

All conversion runs in the user's browser. Without bounds, a large export or deeply broken HTML can exhaust tab memory. The limits in `engine/limits.ts` are guardrails, not performance promises.

## Reproducible Node benchmark

Run:

```bash
npm run bench:cms -- 5000
```

Environment for these results (2026-12-25):

- Apple M2 Max, macOS arm64
- Node v23.0.0
- Engine version 1.0.0
- Synthetic generic CSV with headings, lists, links, and repeated representative HTML in each body
- First row has no source URL; later rows reuse a URL so the test also exercises warning/redirect handling
- Script: `scripts/bench-cms-migration.ts`

| Records | Input | Output | Files | Elapsed | RSS before → after | Heap used before → after |
|---:|---:|---:|---:|---:|---:|---:|
| 1,000 | 1.48 MiB | 3.87 MiB | 1,009 | 3.07 s | 141 → 199 MiB | 24 → 35 MiB |
| 5,000 | 7.41 MiB | 19.38 MiB | 5,009 | 13.32 s | 144 → 376 MiB | 40 → 98 MiB |

These are Node measurements of the same DOM-free engine used by the browser Worker. They establish that the work scales roughly linearly and that 5,000 records can complete in a worker-sized process. They do **not** measure browser main-thread responsiveness, rendering, React, or the ZIP download.

## Initial production guardrails

Derived from the measurements and package shape:

- **10 MiB input** — under 1.5x the tested 7.4 MiB large case.
- **5,000 records** — exactly the measured large case; no assumption beyond it.
- **500,000 HTML characters per record**, **15,000,000 total** — limits a single pathological record while allowing long articles and the tested total.
- **64 MiB package ceiling** — above the measured 19.4 MiB output while bounding in-memory ZIP construction.

The UI rejects files above 10 MiB before parsing. The engine enforces every limit before emission and never truncates silently. Limits should be raised only after measuring on a low-memory browser profile and the Cloudflare preview.

## Browser run on the Cloudflare/OpenNext preview

Verified in the desktop Chromium browser against the locally running `opennextjs-cloudflare preview` worker after the production build:

- WordPress WXR fixture: inspected 5 records, converted 3 (1 with warnings, 2 skipped, 0 failed), produced 12 package files, 8.7 KiB ZIP; no console errors.
- 1,000-record mapped CSV: 1.89 MiB input; upload, inspection, conversion, and package creation completed in about 2.9–3.1 s; generated a 510 KB ZIP with 1,009 entries.
- CPU profile over 2.78 s of that run: 2,532 ms idle, about 245 ms in program/JavaScript activity. The renderer trace showed a long `HandlePostMessage` interval; the CPU sample confirms the conversion and ZIP work ran in the Worker, not on the main thread.
- The page made no non-GET requests while inspecting or converting. Only local static assets and the same-origin Worker bundle were requested.
- Download produced a valid ZIP with `manifest.json`, both reports, `README.md`, 1,000 MDX files, four redirect formats, and `failed-records.json`.

The browser run is a smoke and sizing check, not a cross-device benchmark. The 5,000-record limit is supported by the Node engine measurement above, not yet by a 5,000-record browser run.

## Browser verification still required for every limit change

A real browser run must confirm:

1. The Worker is fetched from the same origin (`/tools/cms-migration-worker.js`) and no console/CSP errors occur.
2. Upload, inspection, conversion, cancellation, and download work in the deployed-compatible preview.
3. Main-thread work stays short because parsing and conversion run in the Worker; progress updates are throttled to at most about 100 per run.
4. Cancellation terminates the Worker and stale results never reach the UI.
5. Replacing or clearing a run releases object URLs and references to file bytes.
6. A benchmark export at the upper supported range completes with the configured limits and is reasonably responsive.

Cancellation and object-URL cleanup are covered by the client code and browser smoke checks; the Node benchmark does not substitute for those checks.
