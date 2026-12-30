# SEO Keyword Coverage — Search Console Audit

Source: `pantaleone.net-Performance-on-Search-2026-12-30` (web search, last 3 months: 2026-09-29 to 2026-12-28).
Totals: 1,841 impressions, 2 clicks. Desktop 1,557 impressions, mobile 268.
This file maps meaningful query clusters to the canonical page that owns them so
future content and metadata work does not chase unrelated brand names or create
duplicate landing pages.

## Cluster map

| Cluster | Search Console demand | Canonical owner | Action taken |
|---|---|---|---|
| Claude Opus 5.6 prompting | 49 queries, 205 impressions. Top: `prompting claude opus 5.6` (37, pos 6.2), `prompting opus 5.6` (25, pos 4.8), `claude opus 5.6 prompts` (16), `opus 5.6 prompt` (14, pos 4.3), `how to prompt opus 5.6` (7), `opus 5.6 prompting guide` (4) | No page existed. Older Opus teardowns were absorbing the demand. | Added [`claude-opus-5-6-prompting-guide`](/blog/claude-opus-5-6-prompting-guide) from Anthropic's official 5.6 prompting, model, migration, and system-prompt docs. Linked from 4.6, 4.7, and 5.5 posts and listed in `llms.txt`. |
| CMS / website migration | 6 queries, 101 impressions. `ai website migration tool` (75, pos 52.6), `website content migration tools` (15, pos 23.7), `tool to migrate cms content with images` (3) | `/tools/cms-migration` (free browser tool). `/shop/ai-apps/migratecms-tool` was taking the impressions instead. | Retitled the tool page to `AI Website Migration Tool: CMS to MDX`, updated description, hero intro, structured data, and AI-discovery copy. Added cross-links between the free tool and the paid kit. Product metadata now uses `targetKeywords`. |
| Claude system prompt / Opus 4.6 | `claude opus 4.6` page: 790 impressions, pos 12.6. Queries: `claude system prompt` (16), `opus 4.6 system card` (3), `use opus 4.6 in claude code`, `claude opus 4.6 system prompt` | `/blog/claude-opus-4.6-system-prompt-analysis-tuning-insights-template` | Added `seo` metadata, `imageAlt`, taxonomy, and a visible link to the current 5.6 guide. Blog metadata no longer falls back to `blog, mdx, next.js`. |
| Claude Opus 4.7 / 5.5 / Sonnet 4.5 | Opus 4.7 page 72 impressions; Opus 5.5 page 52; Sonnet 4.5 page 38. Queries include `claude opus 4.7 system prompt`, `claude sonnet 4.5 system prompt`, `claude sonnet 4.5 prompts`, `opus 5.5 prompt` | Existing teardown posts | Added `seo` metadata and taxonomy to the 4.5, 4.6, 4.7, 5.5, and Sonnet 4.5 posts. Linked 5.5 to 5.6. Wired the existing related-articles scorer into the blog template so the cluster links itself. |
| Nano Banana Pro prompts | Page: 151 impressions, pos 8.5. Queries: `nano banana pro prompts` (5), `nano banana pro prompt library`, `nano banana prompt gallery`, `opennana prompt word gallery` (6), `lyria prompt guide` | `/blog/nano-banana-pro-prompt-collection` | Title now says `Nano Banana Pro Prompt Collection`; description includes prompt formulas and examples; added exact Pro/Lyria/Vee query terms to `seo` metadata. |
| Cloudflare Workers CPU / limits | Page: 101 impressions, pos 3.6. Queries: `cloudflare optimisation` (5, pos 4), `cloudflare workers performance`, `cloudflare workers cpu limit`, `cloudflare workers free plan limits requests per day cpu time 2026`, `cloudflare workers benchmark` | `/blog/how-to-reduce-cloudflare-workers-cpu-time` | Added `seo` terms for CPU limits, free-plan limits, performance, and benchmarks. Added the Free plan daily request limit (100,000 requests/day, error 1027) beside the CPU table so the page answers the combined limit query. |
| AI chatbot vs live chat | Page: `/blog/ai-chatbot-vs-live-chat`, 14 impressions, pos 5.1. Queries: `ai chatbot versus live chat`, `difference between chatbot and live chat`, `live chat vs chatbot` (all near pos 2) | `/blog/ai-chatbot-vs-live-chat` | Title and description now match the comparison phrase directly; added exact query variants to `seo`. |
| AI workflow kits / blueprints | `/ai-blueprints` 107 impressions, pos 17.2. Queries: `ai workflow kits`, `blueprint workflow`, `ai service blueprint`, `ai blueprint classifier`, `ai operational blueprints software` | `/ai-blueprints` | Retargeted title and H1 to `AI Workflow Kits & Blueprints`, expanded the category copy, added related resource links, `CollectionPage` + `BreadcrumbList` JSON-LD, and a `/ai-blueprints.md` machine-readable index. |
| Blog hub | `/blog` 142 impressions, pos 40.6, 1 click | `/blog` | Added a short topic intro under the H1 and updated the hub description. |
| AI readiness | `affordable ai readiness assessment for my company`, `ai readiness playbook` | `/resources/ai-readiness-guide`, `/blog/ai-readiness-assessment-checklist` | Added playbook and company-assessment terms to the checklist `seo` metadata. |

## Pages with impressions but no content change

| Page | Impressions | Why unchanged |
|---|---:|---|
| `/` | 103 | Homepage title, H1, Organization/Person JSON-LD, and service pages already match the business intent. Brand queries are low volume and split by other Pantaleone entities. |
| `/apps` | 104 | Portfolio index; product descriptions and links are current. |
| `/shop/ai-apps/migratecms-tool` | 130 | Kept as the paid kit page. Its copy now points buyers to the free tool and uses kit-specific target keywords instead of the generic tool phrase. |
| `/privacy`, `/b2b`, `/projects`, `/services`, `/custom-business-chatbot` | 15–22 each | Existing metadata and copy already cover the query intent; `/projects` redirects to `/apps`. |
| `/blog/claude-opus-5-5-system-prompt-analysis-prompting-guide` | 52 | Already has `seo` metadata; added a link to 5.6 and bumped `lastUpdated`. |

## Human and agent coverage

- **Humans**: every changed page keeps visible copy short. Query variants live in
  `seo` frontmatter, page metadata, structured data, and `llms.txt`, not stuffed
  into paragraphs or titles.
- **Search engines**: blog posts emit BlogPosting JSON-LD with `keywords`,
  `articleSection`, and real `dateModified`; blog metadata uses `seo` or tags
  instead of a generic fallback; product metadata includes `targetKeywords`.
- **AI agents**: `/llms.txt` now has a curated `Topical guides` section sourced
  from `TOPICAL_GUIDES` in `lib/seo/ai-discovery.ts`. Every guide has a
  `/blog.mdx/[slug]` Markdown representation and is in the sitemap and RSS.
- **Internal linking**: `RelatedArticles` now renders up to four scored related
  posts plus one continue-reading link on every blog post, matching
  `docs/CONTENT_ENGINE.md`.

## Not targeted

- Competitor and unrelated brand queries (`adalflow`, `moderne prethink`,
  `tackleai.com`, `sprayjoy limited`, and similar): no matching product or
  content, and adding pages for them would be doorway content.
- Jailbreak and viral-prompt queries (`opus 5.6 response to the death prompt`,
  `claude jailbreak prompt`): not a content target. Refusal mechanics are covered
  in the 5.6 guide because they are part of the official prompting guide.
- Queries about another tool or company (`frascati app`, `patewayai`,
  `prototipal`) that happen to surface the site: no content change.

## Verification

```bash
npm run editorial
npm run content:validate
npm run validate-seo
npm run validate:ai-discovery
npm run check-types
npm test
npm run build
```
