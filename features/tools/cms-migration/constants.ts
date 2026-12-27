import type { MigrationSource } from "./engine/types";

export const MIGRATION_TOOL_ID = "migration-tool";

export interface MigrationSourceOption {
  id: MigrationSource;
  label: string;
  format: string;
  accept: string;
  description: string;
  covers: string;
  limits: string;
}

export const MIGRATION_SOURCES = [
  {
    id: "wordpress-wxr",
    label: "WordPress WXR",
    format: "XML export",
    accept: ".xml,text/xml,application/xml",
    description: "Published posts and pages from a WordPress export.",
    covers:
      "Published posts and pages with core fields, terms, authors, dates and available SEO descriptions.",
    limits:
      "Only published posts and pages. Other post types and statuses are skipped and reported.",
  },
  {
    id: "wix-csv",
    label: "Wix CMS CSV",
    format: "CSV collection export",
    accept: ".csv,text/csv",
    description: "A Wix CMS collection exported as CSV.",
    covers:
      "Collection records with text, rich content, date, image URL, reference, and system fields when present. UTC timestamps are preserved.",
    limits:
      "One CMS collection per file, not a full Wix site. Reference values are preserved; unresolved references are not expanded.",
  },
  {
    id: "webflow-csv",
    label: "Webflow CMS CSV",
    format: "CSV collection export",
    accept: ".csv,text/csv",
    description: "A Webflow CMS collection exported as CSV.",
    covers:
      "Collection name, title, slug, rich text or plain text, image URLs, dates, SEO fields, tags, categories, and reference values when present.",
    limits:
      "Collection content only, not Webflow site code. Asset URLs are preserved but can become unavailable if the original site is deleted; binaries are not packaged.",
  },
  {
    id: "squarespace-wxr",
    label: "Squarespace XML",
    format: "WordPress-compatible XML",
    accept: ".xml,text/xml,application/xml",
    description: "A Squarespace export in WordPress-compatible XML form.",
    covers:
      "Published posts and pages detected from the Squarespace XML export using the shared WXR parser.",
    limits:
      "Partial export only. Products, all page types, drafts, custom CSS, and complete design layouts are not migrated.",
  },
  {
    id: "shopify-blog-csv",
    label: "Shopify blog CSV",
    format: "CSV export",
    accept: ".csv,text/csv",
    description: "Blog articles exported from Shopify.",
    covers:
      "Articles with Title and Body (HTML), plus handles, dates, tags, authors and descriptions when the columns are present.",
    limits:
      "Blog articles only. Product, order and customer CSVs are not supported.",
  },
  {
    id: "generic-csv",
    label: "Generic CSV",
    format: "CSV with explicit column mapping",
    accept: ".csv,text/csv",
    description: "A CSV where you choose the title and content columns.",
    covers:
      "Title and content plus optional slug, dates, description, SEO title, author, taxonomy, image URL, and URL columns that you map explicitly.",
    limits:
      "No automatic platform adapter. Map the required title and content columns before converting.",
  },
  {
    id: "generic-json",
    label: "Generic JSON",
    format: "JSON record array",
    accept: ".json,application/json",
    description: "A JSON record array or wrapped record list.",
    covers:
      "Title, content, slug, dates, authors, tags, categories, SEO fields, image URLs, and custom fields through explicit mapping. Nested fields use dot paths.",
    limits:
      "No automatic platform adapter. Use a JSON array of objects or records under items, records, data, entries, documents, posts, pages, or results.",
  },
] as const satisfies readonly MigrationSourceOption[];
