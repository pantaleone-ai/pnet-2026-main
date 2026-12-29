import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

const content = `# AI CMS Migrator

> Canonical URL: ${CANONICAL_ORIGIN}/tools/cms-migration
> Summary: Free browser-based AI CMS migration tool that converts WordPress WXR, Wix, Webflow, Squarespace, Shopify blog, mapped CSV, and mapped JSON exports into validated MDX for Next.js, with a migration report, redirect examples, manifest, and ZIP package. Files are processed locally and are not uploaded.

## What it converts

- WordPress WXR: published posts and pages with core fields, terms, authors, dates, and available SEO descriptions. Other post types and non-published records are skipped and reported.
- Wix CMS CSV: one CMS collection per file with text, rich content, dates treated as UTC, image URLs, references, and system fields when present. It is collection content only, not a full Wix site.
- Webflow CMS CSV: one collection export with name, slug, rich text or plain text, dates, SEO fields, tags, categories, and image URLs. It does not include Webflow site code, and asset URLs can expire if the original site is deleted.
- Squarespace XML: partial WordPress-compatible XML export. Posts and pages are supported; products, drafts, custom CSS, and complete design layouts are not migrated.
- Shopify blog CSV: blog articles with Title and Body (HTML), plus available handles, dates, tags, authors, and descriptions. Products, orders, and customers are not supported.
- Generic CSV and Generic JSON: title and content plus optional slug, dates, description, SEO title, author, taxonomy, featured image, and URL fields mapped explicitly. JSON arrays or supported wrapped record arrays are flattened to dot-path fields. AEM, Contentful, Sanity, Ghost, and Shopify products are not native sources.

## How it works

1. Choose source: select the format and load the export file.
2. Inspect content: detect the format, check limits, and count visible records.
3. Configure output: map CSV columns or use WXR defaults, then set URL prefixes for redirect examples.
4. Review conversion: inspect counts, warnings, failed records, and internal-link results from the browser Worker.
5. Export: download a ZIP with MDX files, redirect examples, reports, failed-record data, and a manifest.

## Output

The ZIP contains content/posts and/or content/pages MDX files with frontmatter, redirect files (redirects.json, redirects.csv, next-config.redirects.mjs, _redirects), migration-report.json, migration-report.md, failed-records.json, manifest.json, and README.md.

## Limits and review items

- Current limits: 10 MiB per export, 5,000 records, 500,000 HTML characters per record, and 15,000,000 characters of HTML in total.
- Shortcodes and Liquid are kept as literal text with warnings; Gutenberg wrappers are handled while unknown block names are reported.
- Internal links are checked only against migrated and known source paths. External URLs and unexported pages are not crawled.
- Redirect examples are generated only when both the old and new paths are known; conflicts, loops, and missing targets are reported.
- Wix and Webflow imports are one CMS collection CSV per file. Multiple-file collection merges, archive uploads, and native Contentful, Sanity, Ghost, Shopify product, and AEM adapters are not implemented.
- Binary media is not downloaded or packaged; image and file URLs stay in the content.
- Themes, templates, plugins, forms, users, passwords, comments, orders, products, customer data, and localised variants are not migrated.
- A valid MDX file is not a complete website migration. Review the report and verify redirects, templates, data models, media, and canonical URLs in the destination project.

## Privacy

No account, CMS credentials, upload endpoint, or database are used. Conversion runs in the browser, including a local Web Worker, and makes no network requests.

## Related

- Apps: ${CANONICAL_ORIGIN}/apps
- B2B AI Chatbot: ${CANONICAL_ORIGIN}/custom-business-chatbot
- Services (custom AI builds): ${CANONICAL_ORIGIN}/services
- B2B AI work for teams: ${CANONICAL_ORIGIN}/b2b
- Contact: ${CANONICAL_ORIGIN}/contact
`;

export const dynamic = "force-static";

export async function GET() {
  return new Response(content, {
    headers: {
      "Content-Type": "text/markdown;charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000",
      "Vercel-CDN-Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
    },
  });
}
