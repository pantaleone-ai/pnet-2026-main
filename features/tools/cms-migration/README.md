# CMS Migration

Native Pantaleone utility at `/tools/cms-migration`. It converts supported CMS exports into validated MDX, a deterministic manifest, redirect examples, and a migration report. Everything runs in the browser: no upload endpoint, database, account, or billing integration.

## Core formats

| Format | Scope |
|---|---|
| WordPress WXR | Published posts and pages. Other post types and non-published records are reported as skipped. |
| Wix CMS CSV | One CMS collection CSV with UTC timestamps, content, dates, images and unmapped fields preserved. Not a full-site export. |
| Webflow CMS CSV | One CMS collection CSV with rich/plain text, dates, SEO fields, images and draft/archive skips. Asset URLs are preserved but not downloaded. |
| Squarespace XML | Partial WordPress-compatible XML using the shared WXR parser. Products, drafts, custom CSS and complete layouts are not migrated. |
| Shopify blog CSV | Blog articles with Title and Body (HTML). Product CSV is not supported. |
| Generic CSV | Records mapped explicitly to title, content, dates, SEO fields, images and optional core fields. |
| Generic JSON | JSON array or wrapped record array flattened to dot paths and mapped explicitly. |

No other platform is advertised. Single-file imports only; multi-file collections and archives are out of scope. A new format requires a real sanitised fixture and passing adapter tests.

## Structure

```text
components/     Client workflow and report UI
engine/         Existing conversion, validation, manifest, reports, package
engine/importers/  Adapter registry, detection, canonical validation, format parsers and platform adapters
worker/         Browser Worker entry point and message client
```

Adapters only detect, inspect and normalize source files into the canonical `SourceRecord` shape. `run.ts` remains responsible for MDX generation, frontmatter, links, redirects, metrics, reports, manifest and package output. WordPress and Shopify keep their existing parsers behind thin compatibility wrappers.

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
- No ZIP/TAR input is accepted.
- Adapter results are validated against the canonical record schema before conversion.
- Initial production guardrails, derived from the Node benchmark: 10 MiB input, 5,000 records, 500,000 HTML characters per record, 15,000,000 total HTML characters, and a 64 MiB package limit. These are safety bounds, not a guarantee for low-memory devices; see `BENCHMARKS.md`.

## Deliberately out of scope

Authentication, payments, saved runs, server processing, multi-file collection merging, archive inputs, native Contentful/Sanity/Ghost/Shopify product/AEM adapters, and binary media import. Media URLs are preserved in content and reported; media files must be supplied separately.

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

The engine tests cover WordPress/Wix/Webflow/Squarespace/Shopify/generic CSV/generic JSON adapters and detection, canonical validation, field mapping, HTML/MDX safety, MDX parsing, deterministic manifests and ZIP bytes, failed-record recovery, redirect validation, metric denominators, and no network calls.

Page-level tests in `page.test.ts` cover the approved metadata and canonical URL, SoftwareApplication and BreadcrumbList JSON-LD, heading and section order, supported-format claims, internal links, generic-claim checks, the engine-generated before/after example, the five workflow labels and the GA4 migration events. Page copy lives in `content.ts`; the example is generated by `example.ts` through `runMigration`, not transcribed.

Analytics uses the existing GA4 tracker through `analytics.ts` with only a source ID and diagnostic code. It never receives file names, uploaded content, record titles, error messages or other migration data. There is no page-level experiment framework in the repository. Repository-wide `npm run lint` currently has pre-existing errors outside this feature; `lint:cms-migration` checks all files changed for this utility.
