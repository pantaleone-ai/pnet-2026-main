# Editorial Social Cards

Complete operating and extension guide for Pantaleone.net social cards. The
cards turn published blog posts and AI Snippets into branded static PNGs and
feed them into the existing GitHub Issues social publishing pipeline.

No LLM, no browser screenshot, no runtime image endpoint, and no new database.
The source of truth is always the original MDX in Git.

## 1. How it works

```mermaid
flowchart TD
  A["Content merged to main + cf-deploy succeeds"] --> B["social-cards workflow<br/>changed MDX only"]
  B --> C["Extract + validate quote/code"]
  C --> D["Render 5 platform sizes<br/>next/og in Node"]
  D --> E["Commit public/social-cards + config/social-cards"]
  E --> F["Dispatch cf-deploy and wait"]
  F --> G["Verify source page + public PNGs"]
  G --> H["Create queued social issues:<br/>IG, FB, Pinterest, X, LinkedIn"]
  H --> I["Existing packet/audit flow"]
  I --> J["Owner adds publish:approved"]
  J --> K["Existing publisher<br/>IG/FB/Pinterest + X/LinkedIn adapters"]
```

Key properties:

- The website publishes first. Card generation is a separate `workflow_run`
  after successful production `cf-deploy`; it cannot block or roll back the
  article or snippet deploy.
- Cards are static files committed to the repository. There is no public
  generation API and no filesystem access from a Worker request.
- Card URLs are immutable; changing content, selection, or renderer version
  produces a new `cardKey` path. Old image files are never deleted.
- No LLM and no automatic approval. Selections are deterministic and verified
  against source text; every channel record waits for the existing controls.
- Existing gallery publishing is unchanged. Editorial issues are handled only
  when they declare `Source type: editorial-card`.

## 2. Eligibility

| Source | Rule |
|---|---|
| Blog | Opt-in. Frontmatter must include `socialCards: true`. |
| AI Snippet | Eligible when `status` is omitted or `published`, and `socialCards` is not `false`. |
| Force preview | `npm run social:cards -- ... --force` bypasses the blog opt-in for output generation only. Pipeline and workflow never force. |

Only MDX files under `features/blog/content/` and
`features/ai-snippets/content/` are processed. Existing content is never
backfilled automatically.

## 3. End-to-end automation

### Trigger

`.github/workflows/social-cards.yml` runs on:

- `workflow_run` for `cf-deploy` on `main`, only when the deployment succeeded
  and came from a `push`;
- manual `workflow_dispatch` with `type`, `slug`, and `dry_run`.

A deployment triggered by the card workflow itself has no changed MDX, so it
exits with `no-content-change`. This prevents loops and unrelated republishing.

### Changed-content detection

`scripts/social-cards/pipeline.ts --from-deploy <sha>` diffs the deployed commit
against its first parent, limited to:

```text
features/blog/content/*.mdx
features/ai-snippets/content/*.mdx
```

Deleted files are ignored. Only newly added or changed eligible files are
processed. A manual run uses `--type` and `--slug` instead of a diff.

### Generation, commit, deploy, queue

For each eligible source the pipeline:

1. Loads and validates source content.
2. Generates all fitting platform cards.
3. Writes images to `public/social-cards/` and metadata to
   `config/social-cards/`.
4. Commits only those generated files on `main`.
5. Dispatches `cf-deploy.yml` (`promote=true`) and waits for the deployment of
   the exact generated commit.
6. Runs `scripts/social-cards/enqueue.ts` to verify the live canonical page and
   PNG URLs and create channel issues.

`project` token handling: `GH_TOKEN` is the workflow token with `contents:
write`, `actions: write`, `issues: write`. A `PROJECTS_TOKEN` fallback is used
only if pushing the generated commit with the workflow token is rejected.

If the card workflow fails, the content deployment remains live. No issue is
created until the page and every card URL pass verification.

## 4. Selection and rendering

### Blog

- MDX paragraphs are split into block candidates.
- Headings, code fences, lists, tables, blockquotes, images, HTML, links and
  horizontal rules are excluded.
- Paragraphs must be 11–72 words and pass a specificity score that favors
  technical terms, concrete details, numbers, and non-generic openings.
- Up to two distinct passages are selected, highest score first.
- Quotation text may only lose Markdown presentation markers (inline code
  backticks, bold/italic emphasis). Words and punctuation stay unchanged.
- `verifyQuote` compares normalized source Markdown against normalized selected
  text. A mismatch rejects the candidate; it is never rewritten or shortened.
- Statement cards use the frontmatter `description` verbatim. The description
  is never presented as a quotation.

### AI Snippets

- Selects the longest fenced code block from the body.
- The frontmatter `language` wins; otherwise the fence info string is used.
- The code is stored and rendered byte-for-byte. The only transform is removing
  the single trailing newline before the closing fence.
- Code is split at line boundaries. It is never truncated or modified.
- The statement card uses the frontmatter `description` verbatim.

### Card layouts

Shared brand tokens:

- Background `#09090b`, white type, monochrome UI accents.
- P mark: `public/images/p-icon-dark.svg`.
- Typography: Geist Sans and Geist Mono from the installed `geist` package.
- Identity: `Pantaleone.net` and `@m_pantaleone`.
- Source article/snippet title is shown in the footer.

| Platform | Dimensions | Card set |
|---|---|---|
| Instagram | 1080×1350 | All fitting quote cards or code pages, plus statement card; up to 10 images |
| Facebook | 1200×630 | First fitting primary card, statement fallback |
| Pinterest | 1000×1500 | First fitting primary card, statement fallback |
| X | 1200×675 | First fitting primary card, statement fallback |
| LinkedIn | 1200×627 | First fitting primary card, statement fallback |

- Layouts reflow per format using shared tokens and text-fit helpers. Images
  are never cropped or stretched.
- Text that cannot fit at the platform minimum font size is rejected for that
  platform. It is not clipped.
- Code font size is chosen so the longest line fits at a legible minimum.
  Long code splits into numbered Instagram carousel cards. Single-image
  platforms show the exact opening excerpt labelled `EXCERPT` and point to the
  full snippet URL.
- Syntax colouring is presentation only. `tokenizeLine` concatenates back to
  the exact original line; tests check this invariant.

### Renderer

`lib/social-cards/render.tsx` uses `next/og` in Node (`tsx` scripts and CI).
Fonts and the logo are read from the repository; no network fetch is needed
during rendering. This is intentionally not a Worker route. The app's runtime
`app/opengraph-image/route.tsx` is separate and untouched.

## 5. Copy, UTM, and share-ready messages

Copy is deterministic and template-based in `lib/social-cards/copy.ts`:

- Hook: clipped source title, max 90–96 chars depending on platform (68 for X).
- Body: frontmatter description with any title/hook wording stripped; if it
  is too short or would trip the existing title-repeat rule, the first verified
  quote is used, then a factual fallback sentence. Clipped per platform.
- CTA: `Read the post`, `Read the snippet`, or `Read the note`.
- Hashtags: none. Editorial cards stay tag-free.

UTMs reuse the existing social wrapper:

```text
utm_medium=organic_social
utm_source=<platform>
utm_campaign=PANTALEONE_<PLATFORM>_<EDUCATION|INSIGHT>_BUILDERS_GLOBAL_<YYYYMM>
utm_content=PANTALEONE_<CODE|QUOTE>_<PLATFORM>_V1
```

Cards and share-ready messages contain the canonical URL without tracking.
Issue destinations use the tracked URL so the existing audit and analytics
rules pass.

SMS and iMessage artifacts are stored in metadata and appended to each issue
as `Share-ready SMS` / `Share-ready iMessage` code blocks:

- SMS: title, canonical URL, image URL; segment estimate is included in
  metadata.
- iMessage: title, clipped description, canonical URL, image URL.

They are not sent automatically.

## 6. Files and data contracts

### Generated files

```text
public/social-cards/<sourceType>/<slug>/<cardKey>/<platform>/<template>-<index>.png
config/social-cards/<sourceType>/<slug>.json
```

- `sourceType`: `blog` | `snippet`
- `platform`: `instagram` | `facebook` | `pinterest` | `x` | `linkedin`
- `template`: `quote` | `code` | `statement`
- `cardKey`: 12-char SHA-256 prefix of renderer version, source type, title,
  description, quotes, code and language. Bump `RENDERER_VERSION` in
  `lib/social-cards/platforms.ts` when the visual design changes.
- `sourceVersion`: 16-char SHA-256 prefix of the source MDX file.

The metadata manifest contains:

- schema and renderer version, card key, source version, canonical URL;
- selected quotes with source locations, selected code/language, statement;
- per-platform dimensions, image records (`template`, `index`, `publicPath`,
  `url`), copy (hook/body/CTA/campaign/creative/destination/hashtags);
- `shareReady.sms` and `shareReady.imessage`;
- generation status and skipped platforms with reasons.

### Social issue

One queued issue is created per native platform and content ID:

```text
[Social] pnt-<ig|fb|pin|x|linkedin>-<slug> — <hook>
```

Labels:

```text
social
site:pantaleone
platform:<platform>
spillar:<how-to|insight>      # snippet -> how-to, blog -> insight
spri:p2
status:queued
```

Editorial fields appended to the standard issue body:

```text
**Source type:** `editorial-card`
**Card key:** `<cardKey>`
**Source version:** `<sourceVersion>`
**Canonical URL:** `<canonicalUrl>`
**Images:** `<public PNG URL>`          # repeated for each image
**Share-ready SMS:** / **Share-ready iMessage:** code blocks
```

No `publish:approved` label is added.

## 7. Social pipeline integration

### Packet building

- `build-packet.ts` parses `Source type: editorial-card`, skips gallery artwork
  ID/title matching, and uses the supplied platform images.
- The standard packet, caption, UTM, copy-audit and evidence gates still run.
- Editorial issues are tag-free and use the platform-specific copy as-is.
- `build-visuals.ts` exits successfully without generating gallery crops when
  it sees an editorial issue.
- `auto-packet.ts` skips visual building and gallery paths for editorial issues.
  It also forces no re-approval: after packet merge the issue stays
  `status:packet-ready` and the owner must explicitly add `publish:approved`.
- Auto-approve rules in `auto-approve.ts` explicitly skip editorial issues.
- Gallery validation and gallery packet behavior are untouched.

### Publishing

`publish-due.ts` remains the only terminal publisher:

- Instagram, Facebook, Pinterest keep existing dispatch, scheduling, media
  ledger and proof behavior. Editorial Instagram uses the normal 1–10 image
  path; Facebook uses its 1200×630 card; Pinterest uses its 1000×1500 card.
- X has a native adapter in `scripts/social-issues/publish/x.ts`:
  OAuth 1.0a user signing, image upload, tweet creation with media ID, and a
  permalink proof record. Required envs:
  `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET`.
  The X post is rejected locally if the weighted length exceeds 280.
- LinkedIn has a native adapter in
  `scripts/social-issues/publish/linkedin.ts`: initialize image upload, upload
  bytes, create a `rest/posts` image post, and record the post URN/permalink.
  Required envs: `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_PERSON_URN`.
  Optional: `LINKEDIN_API_VERSION` (default `202601`). Commentary is limited to
  3000 chars.
- Both adapters require a public PNG first and fail before posting if
  credentials or identifiers are missing.
- A successful post writes the normal `Platform publish proof` comment with a
  provider post ID and permalink. The issue waits at `status:packet-ready` +
  `needs-screenshot` until a screenshot is attached. A rerun detects the proof
  URL and skips reposting.
- X and LinkedIn are approval-only channels. They are not added to
  Instagram/Facebook/Pinterest slot schedules.
- `.github/workflows/social-publish-on-approval.yml` passes X/LinkedIn secrets
  to `publish-due.ts`. `social-publish.yml` already had them.

### Existing channel guardrails

- No automatic approval for editorial issues.
- No changes to existing gallery schedules, reshares, caps or media ledger.
- No sending for SMS/iMessage and no recipient data.
- No `publish:approved` on creation, no manual workflow re-add, no auto-approve
  rule opt-in.

## 8. Commands for agents

### Generate and inspect manually

```bash
# Generate into the repository for an eligible snippet
npm run social:cards -- --type snippet --slug <slug>

# Preview an opted-out blog (writes files; commit or discard deliberately)
npm run social:cards -- --type blog --slug <slug> --force

# Inspect metadata and public URLs
npm run social:cards:inspect -- --type <blog|snippet> --slug <slug>

# Dry-run channel records without GitHub or network verification
npm run social:cards:enqueue -- \
  --metadata config/social-cards/<type>/<slug>.json --dry-run
```

`scripts/social-cards/cli.ts` supports `--file <mdx>` as an alternative to
`--type` + `--slug`. `--force` does not bypass `status: draft` snippets.

### Pipeline locally

```bash
# No writes: generate from one content item into a temp directory
npx tsx scripts/social-cards/pipeline.ts --type snippet --slug <slug> --dry-run

# Changed files since a deployment (used by the workflow)
npx tsx scripts/social-cards/pipeline.ts --from-deploy <sha> --dry-run
```

Do not run `--commit --wait-deploy --enqueue` locally unless you intend to push
to `main`, trigger production deployment, and create GitHub issues.

### Workflow dispatch

GitHub Actions → `social-cards` → Run workflow:

- `type`: `blog` or `snippet`
- `slug`: content slug
- `dry_run`: `true` by default; set `false` to commit, deploy and enqueue.

This is the deliberate backfill mechanism. It still respects eligibility; add
`socialCards: true` to a blog post before backfilling it.

### Inspect or run the existing publisher

```bash
# Dry-run a generated issue (never posts)
npx tsx scripts/social-issues/publish/publish-due.ts --issue <n> --dry-run

# Build a packet from an editorial issue (no network writes with --dry-run)
npx tsx scripts/social-issues/build-packet.ts --issue <n> --dry-run

# Re-check existing social behavior
npm run social:test
```

## 9. Extension points

### Change the design or template

1. Edit `lib/social-cards/render.tsx` and/or `platforms.ts`.
2. Bump `RENDERER_VERSION` in `platforms.ts`; this changes `cardKey` and URLs.
3. Add/update tests in `lib/social-cards/social-cards.test.ts`.
4. Regenerate selected content with the CLI and inspect actual PNGs.
5. Deploy before enqueueing; old URLs remain valid.

### Add a platform format

1. Add a `NativePlatform` entry and `PLATFORM_SPECS` dimensions/tokens.
2. Add platform handling in `buildCopy` and `buildPublishingRecords`.
3. Add channel label/label support, channel registry entry, publisher dispatch
   and credential contract.
4. Add renderer tests for exact dimensions and copy audit behavior.
5. Update this guide and `docs/SOCIAL_PUBLISHING.md`.

### Add a new social provider

Follow the existing adapter seam:

- pure request/signing helpers and provider fetch call;
- explicit env credentials and missing-credential behavior;
- upload image, create post, return provider ID/permalink;
- write only standard proof; no implicit retry after ambiguous success;
- fixture tests plus credential-gated live smoke test;
- explicit approval; never auto-approve editorial cards.

## 10. Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| Workflow prints `no-content-change` | No eligible changed MDX, or deploy came from a card commit | Normal no-op. For backfill use manual dispatch. |
| Blog skipped with `socialCards: true` reason | Missing or false opt-in | Add `socialCards: true` to frontmatter and publish again. |
| `content not found` | Wrong type/slug | Check `features/blog/content/` or `features/ai-snippets/content/`. |
| Platform missing from metadata | No card fit at minimum legible size | Inspect `generation.skipped`; shorten the source content or adjust layout tokens. |
| Issue not created | Enqueue verification failed (page stale, missing excerpt, image 404/non-PNG) | Confirm deploy and purge, inspect card URLs, then rerun the card workflow. |
| X/LinkedIn issue remains packet-ready | Missing credentials or not explicitly approved | Add owner credentials to Actions secrets and explicitly add `publish:approved`. |
| Post succeeded but issue needs a screenshot | Standard publisher behavior | Attach `--screenshot-url` or paste screenshot; issue closes only with proof. |
| X rejects length | Weighted caption >280 | Shorten copy source/template; `publish-due` checks before calling X. |
| Duplicate issue possible | Different cardKey after source/title/design change | Expected new immutable asset; review whether a new social post is actually desired. |
| Re-run after API timeout might duplicate | Provider may have accepted before proof was written | Verify provider timeline before rerunning; inspect issue proof comments first. |

## 11. QA and safety checklist

Before changing this system:

- `npm test` — includes all card extraction, exact quote/code validation,
  platform dimensions, PNG signature/size checks, metadata, records, copy
  audits and mocked X/LinkedIn adapters.
- `npm run social:test` — existing social publishing behavior.
- `npm run check-types`
- `npm run build`
- Target lint changed files:
  `npx eslint ...` plus `npm run lint:cms-migration` when touching workflows.
- Generate and visually inspect real PNGs for every changed platform/template.
- Never commit generated samples unless intentionally producing a new content
  card set.
- If changing schemas, run content validation appropriate to the change.
- Do not add recipient lists, providers, or auto-send behavior without an
  explicit owner decision and consent setup.

## 12. Code map

| Path | Responsibility |
|---|---|
| `lib/social-cards/source.ts` | Load MDX, infer type/eligibility, quote/code selection and exact validation |
| `lib/social-cards/platforms.ts` | Platform dimensions/layout tokens, URLs, card key version, paths |
| `lib/social-cards/render.tsx` | `next/og` renderer, brand frame, quote/statement/code cards, fitting and tokenization |
| `lib/social-cards/copy.ts` | Platform copy, UTM naming, title-repeat avoidance, share-ready messages |
| `lib/social-cards/generate.ts` | Writes PNGs and metadata, PNG dimension validation |
| `lib/social-cards/records.ts` | Builds valid per-platform issue records |
| `lib/social-cards/editorial.ts` | Parses editorial issue marker, card key, canonical URL, images |
| `lib/social-cards/metadata.ts` | Metadata and artifact types |
| `scripts/social-cards/cli.ts` | `social:cards` generate/inspect commands |
| `scripts/social-cards/pipeline.ts` | Post-deploy diff, generate, commit, deploy wait, enqueue coordinator |
| `scripts/social-cards/enqueue.ts` | Live verification, idempotent issue creation, dry-run output |
| `.github/workflows/social-cards.yml` | Post-deploy workflow and manual dispatch |
| `scripts/social-issues/publish/x.ts` | X OAuth/media/post adapter |
| `scripts/social-issues/publish/linkedin.ts` | LinkedIn image/post adapter |
| `scripts/social-issues/publish/publish-due.ts` | Terminal publisher and proof handling |
| `scripts/social-issues/build-packet.ts` | Packet/copy/UTM/audit, editorial bypass for artwork matching |
| `scripts/social-issues/build-visuals.ts` | Gallery visual builder; skips editorial cards |
| `scripts/social-issues/auto-packet.ts` | Packet flow; editorial skips visuals and never re-approves |
| `scripts/social-issues/publish/auto-approve.ts` | Auto-approval rules; skips editorial issues |
| `scripts/social-issues/publish/channels.ts` | Channel registry and credentials |
| `config/social-growth/product-matrix.ts` | Pantaleone product entry |
| `config/social-growth/platform-matrix.ts` | Pantaleone platform fit |
| `config/schemas/base-schemas.ts` | Optional `socialCards` frontmatter field |
| `docs/SOCIAL_PUBLISHING.md` | Core social publishing runbook |
| `docs/SOCIAL_CARDS.md` | This guide |

## 13. Current external limitations

- **X:** no live test without owner credentials and an API tier allowing media
  upload/write. Adapter tests are fixture-based.
- **LinkedIn:** no live test without a valid member token and person URN;
  tokens expire and require owner re-auth. Adapter tests are fixture-based.
- **SMS:** provider selection, sender verification, recipient consent,
  unsubscribe handling, and delivery credentials are not present.
- **iMessage:** no generic server API; local Mac or third-party automation
  would be a separate decision.
- **Screenshots:** X/LinkedIn posts still use the existing proof plus screenshot
  close path; they do not auto-close through API verification.
- **Card workflow push permissions:** if branch protection blocks the workflow
  token, configure `PROJECTS_TOKEN` with content write permission.
