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
      "Title and content plus optional slug, date, description, author, taxonomy and URL columns that you map explicitly.",
    limits:
      "No automatic platform detection. Map the title and content columns before converting.",
  },
] as const satisfies readonly MigrationSourceOption[];
