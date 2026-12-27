# Content preservation matrix

Statuses are fixed. Every diagnostic and report entry uses one of them:

- **Supported** — represented directly.
- **Transformed** — converted to an equivalent destination representation.
- **Preserved as literal** — retained as inert text or structured metadata; never executed.
- **Unsupported** — cannot be represented and is reported.
- **Omitted** — excluded only by explicit selection or absence in the source.

| Content | WordPress WXR | CSV / JSON | Failure/notification behaviour |
|---|---|---|---|
| Standard HTML formatting | Transformed to GFM Markdown via `htmlToMarkdown` and mdast serialisation | Same, from the mapped content column | HTML-shaped issues are warnings; unsafe input is removed and reported |
| Headings, lists, tables, code blocks | Transformed | Transformed | MDX parser must accept the output or the record fails |
| Gutenberg block wrappers | Supported; known wrappers removed, inner content retained | Not applicable | Unknown block names warn with `GUTENBERG_BLOCK_UNSUPPORTED` |
| Nested blocks | Transformed recursively through the HTML tree | Not applicable | Unsupported inner blocks warn; the record remains reviewable |
| Authors | Preserved as display name in `author` | Preserved from the mapped author column | User accounts are not migrated |
| Categories and tags | Preserved from term `domain` values | Preserved from mapped comma/semicolon lists | Missing/unmapped values stay reported in extras or diagnostics |
| Custom post types | Unsupported for emission | Not applicable | Skipped with `SOURCE_TYPE_SKIPPED`; no output file |
| Non-published status | Unsupported for emission | Unsupported for emission when a status column is mapped | Skipped with `NON_PUBLISHED_SKIPPED`; no output file |
| Custom fields | Preserved in `migration.extra` as strings | Unmapped columns and JSON fields preserved in `migration.extra` | Retained values count toward metadata preservation |
| Shortcodes | Preserved as literal text | Preserved as literal text | `SHORTCODE_PRESERVED_LITERAL`; not expanded |
| Liquid syntax | Preserved as literal text | Preserved as literal text | `LIQUID_PRESERVED_LITERAL`; not evaluated |
| Scripts, styles, forms, controls | Omitted from content | Omitted from content | `ACTIVE_HTML_REMOVED`; never emitted |
| Embedded media (`iframe`, `video`, `audio`, `object`, `embed`) | Unsupported | Unsupported | `EMBED_NOT_MIGRATED`; a safe URL is retained as a literal placeholder when available |
| Source images | URL preserved; binary not packaged | URL preserved; binary not packaged | External URLs are counted separately; local references warn with `LOCAL_MEDIA_NOT_PACKAGED` and are never fetched |
| Canonical source URL | Preserved in `source.url` from `<link>` | Preserved from the mapped URL column | Missing URLs mean redirects cannot be measured for that record |
| Dates and timezones | GMT fields preferred; transformed to ISO 8601 | ISO 8601 values transformed; date-only preserved | Invalid or zone-less values remain with their original string plus `INVALID_DATE` |
| Missing dates | Omitted (not invented) | Omitted | No current-time fallback |
| Slugs | Preserved when safe; generated from title when missing | Preserved when safe; generated from title when missing | `SLUG_GENERATED` or `SLUG_INVALID`; empty slug fails the record |
| Duplicate output paths | Failed | Failed | Both records fail with `OUTPUT_PATH_COLLISION`; nothing overwritten |
| Localisation | Unsupported | Unsupported | Multi-locale input is not flattened; locale fields stay in diagnostics/extras until a locale-aware adapter exists |
| Comments, users, forms, theme/template markup, orders | Not imported | Not imported | Outside the content model; stated in the UI and package README |
| Wix/Webflow collection scope | Not applicable | One collection CSV per file; unmapped fields preserved | Collection names and asset URLs are retained as metadata where present; multi-file merges are not supported |
| Squarespace partial XML | Shared WXR parser | Same content scope with `SQUARESPACE_PARTIAL_EXPORT` warning | Products, drafts, custom CSS and complete layouts are not migrated |

## MDX serialisation rules

- HTML is parsed into a tree, cleaned, converted to Markdown, parsed into mdast, normalised structurally, and serialised with the MDX stringifier.
- Text braces, angle brackets, JSX-like source, and expressions are escaped by the serializer, not by regular expressions.
- Raw HTML nodes are converted to escaped text before serialisation.
- Unsafe link and image URLs are removed with a warning.
- Generated Markdown is parsed again with `remark-gfm` and `remark-mdx` to verify there are no raw HTML or executable MDX nodes.
- Frontmatter is serialised from typed values through the YAML library with quoted strings, then parsed back for validation.

## Not silently discarded

A skipped or failed record always has a diagnostic and appears in its report. Failed records include their original extracted record in `failed-records.json` and are never written under `content/`.
