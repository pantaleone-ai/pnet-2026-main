# Updated Prompt: Pantaleone.net AI Snippets Publishing System

This is the codebase-adjusted version of the implementation prompt. It keeps
the product requirements and maps every integration point to the actual
repository architecture.

## Codebase constraints discovered in the audit

- Next.js 16 App Router. Public pages live under
  `app/(app)/(root)/<route>/page.tsx`. Route handlers that must bypass the
  app shell live under `app/(llms)/` or their own route segment.
- MDX collections are registered in `source.config.ts` with `defineDocs` and
  `defineCollections`, use a Zod schema in `config/schemas/base-schemas.ts`,
  and store content under `features/<feature>/content/`. Do not create a
  parallel `content/` root.
- Fumadocs MDX handles compilation, TOC generation, code highlighting
  (Shiki via `rehypeCode`), code-fence `title="..."`, `tab="..."` file tabs,
  and `lineNumbers`. The shared renderer is
  `components/mdx/mdxComponents.tsx` and `components/mdx/codeblock.tsx`.
- Existing data loaders use `loader()` from `fumadocs-core/source`, `cache()`
  from React, `fs` for reading raw MDX, and `reading-time` for reading stats.
- Navigation is one config array in `config/navigationLinks.ts`.
  `DesktopHeader` renders custom dropdown content for labels mapped in
  `navigationComponents`; `MenuButton` renders `subNavigationLinks` as a Radix
  accordion on mobile. Updating the shared config updates mobile, while
  desktop needs a component in
  `components/header/desktop/navigations/`.
- Reciprocal tiles use existing design tokens (`border-border`, `bg-card`,
  `text-muted-foreground`, `rounded-xl`) and `LinkWrapper`.
- Analytics use `trackEvent` from `lib/events.ts` with Zod-validated event
  names and scalar properties only. No new analytics provider.
- SEO metadata uses `config/seo/head.ts` (`HEAD`) plus
  `getPageMetadata()` for index routes, and per-page `generateMetadata()` for
  detail routes. JSON-LD is emitted as escaped `application/ld+json` scripts.
- Discovery surfaces: `app/sitemap.ts`, `app/rss.xml/route.ts`,
  `app/(llms)/llms.txt/route.ts`, `app/(llms)/agents.md/route.ts`,
  `app/(llms)/index.md/route.ts`, `app/robots.ts`, and
  `next.config.mjs` cache rules/tags.
- QA uses existing Vitest (`npm test`), `npm run check-types`,
  `npm run validate-seo`, `npm run validate:ai-discovery`, `npm run editorial`,
  and the Cloudflare/OpenNext build commands. Do not add Jest or Playwright.
- Cloudflare Workers via OpenNext with cache headers in `next.config.mjs`,
  edge exclusions in `middleware.ts`, and purge tags. New static feeds must
  be excluded from HTML cache rules and pinned to long CDN TTLs.

## Adjusted content architecture

Use `features/ai-snippets/content/*.mdx`. Register the `aiSnippets` collection
in `source.config.ts` with schema `aiSnippetSchema` in
`config/schemas/base-schemas.ts`.

Frontmatter (aligned with existing collections where it makes sense):

- `title`, `description`
- `date`, `updatedAt` (`YYYY-MM-DD`)
- `status`: `published` | `draft` (defaults to `published`)
- `author` (defaults to Matt Pantaleone)
- `language` (e.g. `typescript`, `python`, `sql`, `json`, `bash`)
- `frameworks`: string array
- `topics`: curated topic slug array (`cloudflare`, `ai-engineering`,
  `nextjs`, `automation`, `data-engineering`, `developer-tooling`)
- `difficulty`: `beginner` | `intermediate` | `advanced`
- `featured`: boolean
- `related.blog`, `related.snippets`, `related.blueprints`: explicit slug arrays
- `source.url`, optional `source.label`
- `testedVersions`, optional `keywords`, optional `seo`, optional `image` /
  `imageAlt`

`slug` is derived from the filename, matching blog and blueprint collections.
`readingTime` is computed with `reading-time` like blog posts, not authored.

Seed the library with real, useful snippets covering each curated topic. Keep
one draft file to test public-surface exclusion.

## Routes

- `app/(app)/(root)/ai-snippets/page.tsx`
- `app/(app)/(root)/ai-snippets/[slug]/page.tsx`
- `app/(app)/(root)/ai-snippets/topics/[topic]/page.tsx`
- `app/(app)/(root)/ai-snippets/feed.xml/route.ts`
- `app/(app)/(root)/ai-snippets/index.json/route.ts`
- `app/(llms)/ai-snippets.md/route.ts`
- `app/(llms)/ai-snippets/topics/[topic]/index.md/route.ts`
- `app/(llms)/ai-snippets.mdx/[slug]/route.ts`

All pages are `force-static`; dynamic routes use `dynamicParams = false` and
`generateStaticParams` from published content only.

## Navigation and discovery

- Keep `AI Snippets` out of the top-level header navigation. Add it as a
  submenu item under `Blog` in `config/navigationLinks.ts`, alongside the
  `/blog` link.
- Add desktop Blog menu content under
  `components/header/desktop/navigations/blog/` and map `Blog` in
  `DesktopHeader`; treat `/ai-snippets` as active under Blog.
- Mobile reuses `MenuButton` accordion for the Blog submenu; verify it closes
  through `handleNavigation` and is keyboard/touch accessible.
- Add a reusable `CrossDiscoveryTile` component with configurable title,
  description, destination, link label, analytics event, and placement.
- Add the Blog -> AI Snippets tile to the `/blog` landing page near the title.
- Do not add a reciprocal tile to `/ai-snippets`.

## Related content

- Snippet detail resolves `related.blog`, `related.snippets`,
  `related.blueprints` to existing content.
- Blog posts may declare optional `relatedSnippets`; blog detail pages also
  show snippets whose `related.blog` references them.
- Blueprints may declare optional `relatedBlog` and `relatedSnippets`;
  blueprint detail pages also show snippets that reference them.
- Validation rejects missing references, duplicate snippet slugs, unknown
  topics, and invalid frontmatter before public routes build.

## SEO and technical discovery

- Unique per-snippet metadata with canonical URL, OG/Twitter metadata, and
  markdown alternate.
- TechArticle JSON-LD, BreadcrumbList JSON-LD, Person author, WebSite comes
  from root layout.
- Index and topic pages emit ItemList/CollectionPage JSON-LD.
- Add `/ai-snippets` to `HEAD`, sitemap (index + published snippets + topics),
  robots allow list, `llms.txt`, `agents.md`, and `index.md`.
- `/ai-snippets/feed.xml` publishes RSS for published snippets only.
- `/ai-snippets/index.json` publishes metadata fields and canonical URLs.
- Extend `scripts/validate-seo.ts` and `scripts/validate-ai-discovery.ts`.
- Exclude feed/index/markdown paths from HTML cache headers and pin them to
  long CDN TTLs with `pnet-feeds`; tag HTML routes for purge.

## Analytics

Add events to `lib/events.ts` and fire through `trackEvent`:

- `ai_snippets_index_view`
- `ai_snippet_view`
- `ai_snippets_search`
- `ai_snippets_filter`
- `ai_snippet_code_copy`
- `ai_snippet_source_click`
- `ai_snippet_related_click`
- `blog_to_ai_snippets_tile_clicked`

Never record clipboard contents or sensitive user data.

## Testing

Extend Vitest under `features/ai-snippets/` to cover schema, content files,
draft exclusion, graph validation, search/filter, navigation config/source,
Blog -> AI Snippets tile placement, metadata/JSON-LD, sitemap/feed/JSON index
builders, existing blog content counts, and code-block copy/line-number
behavior.
Verify with `npm test`, `npm run check-types`, `npm run validate-seo`,
`npm run validate:ai-discovery`, `npm run editorial`, targeted ESLint, build,
and local route smoke tests.
