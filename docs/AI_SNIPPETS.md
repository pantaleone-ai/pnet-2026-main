# AI Snippets

AI Snippets is the code-first reference library at `/ai-snippets`. It uses the
same MDX pipeline as the blog, but is a separate collection with its own
schema, routes, discovery feeds, and related-content graph.

## Content location and schema

- Content: `features/ai-snippets/content/*.mdx`
- Schema: `config/schemas/base-schemas.ts` (`aiSnippetSchema`)
- Collection registration: `source.config.ts` (`aiSnippets`)
- Loader: `features/ai-snippets/data/aiSnippetSource.ts`
- Topics: `config/aiSnippets.ts`

Filename becomes the slug. `status: draft` (or any non-published value) is
excluded from listings, detail routes, sitemap, RSS, JSON index, and markdown
routes.

### Frontmatter

```yaml
---
title: "Upsert a record in Cloudflare D1"
description: "Insert or update a D1 row in one statement using SQLite ON CONFLICT."
date: "2026-12-27"
updatedAt: "2026-12-27"
status: "published" # published | draft
author: "Matt Pantaleone"
language: "typescript"
frameworks:
  - Cloudflare D1
topics:
  - cloudflare
  - data-engineering
difficulty: "intermediate" # beginner | intermediate | advanced
featured: true
related:
  blog:
    - migrating-vercel-postgresql-to-cloudflare-practical-guide
  snippets:
    - sql-d1-monthly-rollup
  blueprints:
    - content-pipeline
source:
  url: "https://github.com/"
  label: "View source on GitHub"
testedVersions:
  - Cloudflare Workers
  - D1
keywords:
  - d1 upsert
---
```

`slug` comes from the filename. `readingTime` is computed from the MDX body
with `reading-time`. `topics` must use curated topic slugs from
`config/aiSnippets.ts`:

- `cloudflare`
- `ai-engineering`
- `nextjs`
- `automation`
- `data-engineering`
- `developer-tooling`

Topic pages are generated only for curated topics that have at least one
published snippet.

### MDX code block features

Fumadocs MDX highlights code with Shiki and supports:

- `title="filename"` to show a filename or label.
- `lineNumbers` to show line numbers.
- `tab="filename"` on consecutive fences to group them into file tabs.

Example:

````mdx
```ts title="src/worker.ts" lineNumbers
export default {
  fetch() {
    return new Response("ok");
  },
};
```

```ts tab="a.ts"
export const a = 1;
```

```ts tab="b.ts"
export const b = 2;
```
````

Copy buttons copy the rendered code through `textContent`, preserving
whitespace and special characters. AI Snippet code blocks use horizontal
scrolling instead of wrapping.

### Page UI and MDX components

Snippet detail pages reuse the blog's `BlogPostNavigation` (back button,
Markdown copy/view options, share menu, and previous/next snippet links),
breadcrumbs, Fumadocs table of contents, and related-content blocks. They
intentionally do not use cover images or inline images.

The shared `getMDXComponents()` renderer gives snippets the same MDX baseline
as blog posts: standard Markdown, tables, code block tabs/titles/line numbers,
`Callout`, and `Card`/`Cards`. Blog/blueprint-only chrome such as
`ConsultationCTA`, `BlueprintDiagram`, and product/CTA sections is not shown
on snippets. Article-share and Markdown-view controls come from the shared
navigation component rather than being reimplemented.

Each snippet detail page also renders the shared `FeaturedProductsSection` at
the bottom with products ranked against the snippet's language, frameworks,
topics, keywords, title, and description. If fewer than three products are
strongly relevant, featured products fill the remaining slots so the module is
shown consistently.

## Related content graph

References are explicit and validated when content loads and at build time:

- Snippet `related.blog` -> `/blog/[slug]`
- Snippet `related.snippets` -> `/ai-snippets/[slug]`
- Snippet `related.blueprints` -> `/ai-blueprints/[slug]`
- Blog post `relatedSnippets` -> `/ai-snippets/[slug]`
- Blueprint `relatedBlog` -> `/blog/[slug]`
- Blueprint `relatedSnippets` -> `/ai-snippets/[slug]`

Links are shown in both directions where the metadata exists. Broken
references, duplicate snippet slugs, and unknown topics throw during
`getAiSnippets()` so static builds fail instead of shipping dead links.

## Routes

- `/ai-snippets` - searchable, filterable library
- `/ai-snippets/[slug]` - permanent snippet page
- `/ai-snippets/topics/[topic]` - curated topic collection
- `/ai-snippets/feed.xml` - RSS feed (published only)
- `/ai-snippets/index.json` - machine-readable index (published only)
- `/ai-snippets.md` - Markdown index of topics and published snippets
- `/ai-snippets/topics/[topic]/index.md` - Markdown topic collection
- `/ai-snippets.mdx/[slug]` - Markdown representation (published only)

Published snippets are also linked from the main `/rss.xml` feed, the footer
directory, `llms.txt`, `llms-full.txt`, `agents.md`, `index.md`, `services.md`,
`b2b.md`, the chat quick links, and the consolidated `/sitemap.xml`. The
snippet index and topic pages expose RSS, JSON, and Markdown alternate links.

## Adding a snippet

1. Add `features/ai-snippets/content/<slug>.mdx` with valid frontmatter.
2. Start the body with a `##` heading that adds context; the page renders the
   frontmatter title as the H1.
3. Add explicit `related.*` references using existing slugs.
4. Validate:

```bash
npm run editorial
npm test
npm run check-types
npm run validate-seo
npm run validate:ai-discovery
npm run build
```

The content collection is intentionally not exposed through a CMS or runtime
upload path. Only repository MDX is compiled.
