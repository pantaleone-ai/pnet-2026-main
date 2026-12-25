# CMS Migration

Native Pantaleone utility at `/tools/cms-migration`. It converts supported CMS exports into validated MDX, a deterministic manifest, redirect examples, and a migration report. Everything runs in the browser: no upload endpoint, database, account, or billing integration.

## Core formats

| Format | Scope |
|---|---|
| WordPress WXR | Published posts and pages. Other post types and non-published records are reported as skipped. |
| Shopify blog CSV | Blog articles with Title and Body (HTML). Product CSV is not supported. |
| Generic CSV | Records mapped explicitly to title, content, and optional core fields. |

No other platform is advertised. A new format requires a real sanitised fixture and passing adapter tests.

## Structure

```text
components/     Client workflow and report UI
engine/         Parsers, conversion, validation, manifest, reports, package
worker/         Browser Worker entry point and message client
```

The engine does not import React, Next.js, UI components, or worker code. `eslint.config.mjs` enforces that boundary. It is DOM-free so it can run in a browser Worker and under Vitest.

## Processing

1. The client reads a local file and asks the Worker to inspect its format.
2. CSV columns are suggested from exact known names and can be changed in the UI.
3. The Worker extracts records, maps them to the fixed MDX frontmatter contract, converts HTML through a Markdown AST, and serialises with MDX-aware escaping.
4. Each emitted file is validated by parsing with `remark-mdx` without executing it.
5. The run returns content, redirect files, `manifest.json`, reports, and failed-record data. The UI builds the ZIP on download.

## Security and resource limits

- XML rejects DTD and entity declarations.
- Source HTML is cleaned before conversion. Active elements, event handlers, unsafe URLs, and embeds are removed with diagnostics; shortcodes and Liquid remain literal text.
- Source JSX and expressions become escaped Markdown text. No source code is executed.
- The preview is text and report data only. It never renders source HTML or generated MDX.
- The engine makes no network calls. The file is never sent to analytics or logging.
- No ZIP input is accepted.
- Initial production guardrails, derived from the Node benchmark: 10 MiB input, 5,000 records, 500,000 HTML characters per record, 15,000,000 total HTML characters, and a 64 MiB package limit. These are safety bounds, not a guarantee for low-memory devices; see `BENCHMARKS.md`.

## Deliberately out of scope

Authentication, payments, saved runs, server processing, native Wix/Webflow/AEM adapters, Shopify products, other CMS adapters, and binary media import. Media URLs are preserved in content and reported; media files must be supplied separately.

## Verification

From the repository root:

```bash
npx vitest run features/tools/cms-migration/engine
npm run test:cms-worker
npm test
npm run check-types
npm run lint:cms-migration
npm run validate-seo
npm run validate:ai-discovery
npm run build
npm run bench:cms -- 1000
```

`npm run build`, `dev`, `preview`, `deploy`, and `upload` generate the browser Worker bundle first with `scripts/build-cms-worker.mjs` (`public/tools/cms-migration-worker.js`, ignored by Git). `test:cms-worker` runs that bundle with no DOM and no Node `process` global, then inspects and converts the WXR fixture through the Worker message contract.

The engine tests cover WXR/CSV adapters, HTML/MDX safety, MDX parsing, deterministic manifests and ZIP bytes, failed-record recovery, redirect validation, metric denominators, and no network calls. Repository-wide `npm run lint` currently has pre-existing errors outside this feature; `lint:cms-migration` checks all files changed for this utility.
