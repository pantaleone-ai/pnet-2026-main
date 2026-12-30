import { MIGRATION_SOURCES, MIGRATION_TOOL_ID } from "./constants";
import { MAX_INPUT_BYTES, MAX_RECORDS } from "./engine/limits";

const MAX_INPUT_MIB = MAX_INPUT_BYTES / (1024 * 1024);

export const CMS_MIGRATION_PAGE = {
  seo: {
    title: "AI Website Migration Tool: CMS to MDX | Pantaleone",
    description:
      "Browser-based AI website migration tool: convert WordPress, Wix, Webflow, or Shopify exports to MDX with redirects and a migration report. Files stay local.",
  },
  breadcrumb: {
    label: "Breadcrumb",
    items: [
      { label: "Home", href: "/" },
      { label: "Apps", href: "/apps" },
      { label: "CMS Migration" },
    ],
  },
  hero: {
    eyebrow: "Developer utility",
    title: "Move your content. Keep the important parts.",
    intro:
      "Convert CMS exports and website content into structured MDX for Next.js. Bring your posts, pages, metadata, and image references with you. See what converts, what needs attention and what doesn't make the trip.",
    primaryCta: {
      label: "Start a migration",
      href: `#${MIGRATION_TOOL_ID}`,
    },
    supporting: "Start with an export file. No CMS credentials required.",
  },
  sources: {
    id: "supported-exports",
    heading: "Supported exports",
    intro:
      "Choose the export that matches the source. The tool checks the file structure before converting.",
    items: MIGRATION_SOURCES,
    outputNote:
      "A completed run produces MDX with frontmatter, redirect examples, a migration report, a manifest and a ZIP package.",
    unsupportedNote:
      "AEM, Contentful, Sanity, Ghost, Shopify products, and multi-file site exports are not native sources in this build. Generic CSV or Generic JSON works when the export's fields match a mapping you configure.",
  },
  workflow: {
    id: "how-it-works",
    heading: "How migration works",
    intro:
      "One page, five steps. The file is inspected before you configure the output.",
    steps: [
      {
        name: "Choose source",
        text: "Select the format and load the export file. Only the selected format is accepted.",
      },
      {
        name: "Inspect content",
        text: "The tool detects the format, checks limits and counts the records it can see.",
      },
      {
        name: "Configure output",
        text: "Map CSV columns or use the WXR defaults, then set the URL prefixes used for redirect examples.",
      },
      {
        name: "Review conversion",
        text: "Conversion runs in a browser Worker. Check counts, warnings, failed records and link results before exporting.",
      },
      {
        name: "Export",
        text: "Download a ZIP with MDX files, redirect examples, reports, failed-record data and a manifest.",
      },
    ],
  },
  example: {
    id: "real-conversion",
    heading: "See a real conversion",
    intro:
      "This WordPress WXR item is converted by the same engine that runs on this page. The output below is generated from the fixture, not transcribed.",
    sourceLabel: "Source record",
    outputLabel: "Generated MDX",
    preservedFields: [
      {
        label: "Title and slug",
        text: "The record title stays in frontmatter and the WordPress post name becomes the output slug.",
      },
      {
        label: "Author and publication date",
        text: "The creator and GMT publication date are kept as frontmatter fields.",
      },
      {
        label: "Categories and tags",
        text: "WordPress terms are separated into categories and tags.",
      },
      {
        label: "SEO description",
        text: "A supported SEO meta field becomes the frontmatter description.",
      },
      {
        label: "Body and image reference",
        text: "HTML is converted to Markdown; the image URL stays in the body and is not downloaded.",
      },
    ],
    note:
      "The example keeps its shortcode as literal text and flags a link to a page that is not in the export. Both warnings appear in the report.",
  },
  preservation: {
    id: "preservation",
    heading: "What survives the transfer",
    intro:
      "The tool converts content records. It keeps the fields below when the export provides them and reports what it cannot map.",
    rows: [
      {
        area: "Body content",
        text: "HTML is converted to Markdown: paragraphs, headings, lists, quotes, code, tables and links.",
      },
      {
        area: "Metadata",
        text: "Title, slug, author, dates, categories, tags and available SEO descriptions are written to frontmatter.",
      },
      {
        area: "Source identity",
        text: "Source platform, record ID and source URL, when present, are kept under the source field.",
      },
      {
        area: "Extra fields",
        text: "Unmapped text fields and CSV columns are kept under migration.extra when text values are available.",
      },
      {
        area: "Dates",
        text: "GMT and offset-aware dates are normalized to ISO 8601. Missing dates are not invented.",
      },
      {
        area: "URL history",
        text: "Changed source URLs produce redirect examples when both the old and new paths are known.",
      },
    ],
  },
  limitations: {
    id: "limitations",
    heading: "What needs attention",
    intro:
      "Warnings identify work to review. Failed records are not written into the content directory.",
    items: [
      {
        title: "Shortcodes and Liquid",
        text: "Kept as literal text and never executed. Each detected pattern produces a warning.",
      },
      {
        title: "Gutenberg blocks",
        text: "Recognised wrappers are removed while inner content is converted. Unknown block names are reported.",
      },
      {
        title: "Slugs and collisions",
        text: "Valid source slugs are preserved. Missing or unsafe slugs are generated with a warning; empty slugs fail. Duplicate output paths, including case-only differences, fail instead of overwriting.",
      },
      {
        title: "Internal links",
        text: "Checked only against migrated and known source paths. External URLs and unexported pages are not crawled.",
      },
      {
        title: "Redirects",
        text: "Generated only for changed URLs whose old and new paths are known. Conflicts, loops and missing targets are reported as errors.",
      },
      {
        title: "Media files",
        text: "URLs are preserved in content. Binary media is not downloaded; local media references are reported as not packaged.",
      },
      {
        title: "Unsafe content",
        text: "Scripts, event handlers and unsafe URLs are removed with a warning. Content that cannot be serialized safely is not emitted as MDX.",
      },
      {
        title: "Invalid dates",
        text: "The original value is preserved with a warning instead of being replaced with today's date.",
      },
      {
        title: "Platform exports",
        text: "Wix and Webflow imports use one CMS collection CSV per file. Squarespace imports use the partial WordPress-compatible XML export. These are content imports, not complete site copies.",
      },
    ],
    excludedHeading: "Not migrated by this tool",
    excluded: [
      "Themes, templates, plugins and forms",
      "Users, passwords and comments",
      "Orders, products and customer data",
      "Media binaries and redirects without a known source URL",
      "Localised variants or other CMS-specific records",
    ],
    note:
      "A valid MDX file is not a complete website migration. Redirects, templates, data models and media still need to be applied and tested in the destination project.",
  },
  output: {
    id: "output",
    heading: "What you get back",
    intro:
      "The download is a portable package for a Next.js project. Nothing is deployed to your site.",
    tree: [
      "cms-migration-<source>.zip",
      "├── content/",
      "│   ├── posts/<slug>.mdx",
      "│   └── pages/<slug>.mdx",
      "├── redirects/",
      "│   ├── redirects.json",
      "│   ├── redirects.csv",
      "│   ├── next-config.redirects.mjs",
      "│   └── _redirects",
      "├── migration-report.json",
      "├── migration-report.md",
      "├── failed-records.json",
      "├── manifest.json",
      "└── README.md",
    ],
    note:
      "Only content collections that contain records are created. Redirect files are still included when no redirects are needed.",
    integration: [
      "Copy the generated content files into the content directory your Next.js app reads and match their frontmatter to your content schema.",
      "Review the report, resolve failed records and apply redirects with one format: Next.js config, Cloudflare _redirects or your own redirect table.",
      "Supply media files separately, test the generated routes and redirects in the destination, and confirm canonical URLs before publishing.",
    ],
  },
  faq: {
    id: "faq",
    heading: "Questions before you start",
    items: [
      {
        question: "Which CMS exports can I convert?",
        answer:
          "Published WordPress WXR posts and pages, Wix CMS collection CSV, Webflow CMS collection CSV, Squarespace WordPress-compatible XML, Shopify blog article CSV, and Generic CSV or Generic JSON with explicit field mapping. AEM, Contentful, Sanity, Ghost and Shopify products are not native adapters in this build.",
      },
      {
        question: "Are my files uploaded or processed on a server?",
        answer:
          "No. The export is read and converted in your browser, including a local Web Worker. No CMS credentials are requested and the conversion makes no network requests.",
      },
      {
        question: "Does it migrate images and other media?",
        answer:
          "Image and file URLs are preserved in the generated content, but binary media is not downloaded or included. Local media references are reported as not packaged so you can supply the files separately.",
      },
      {
        question: "Will my URLs and search rankings be preserved?",
        answer:
          "Valid source slugs are preserved and redirect examples are generated when both old and new paths are known. Metadata is kept when the export contains it. No tool can guarantee search rankings; review the report and verify the deployed redirects and canonicals.",
      },
      {
        question: "Can it migrate a whole WordPress site?",
        answer:
          "No. It migrates content records. Themes, templates, plugins, forms, users, comments and application behaviour stay outside the package. Those need a separate application migration, which is what Pantaleone's services cover.",
      },
      {
        question: `What are the conversion limits?`,
        answer: `This version accepts up to ${String(MAX_INPUT_MIB)} MiB per export, ${String(MAX_RECORDS)} records, 500,000 HTML characters per record and 15,000,000 characters of HTML in total. Larger inputs are not truncated; they are rejected with a message.`,
      },
    ],
  },
  services: {
    id: "services",
    heading: "Need the application migration too?",
    body:
      "Pantaleone handles larger content migrations, CMS and data integrations, frontend rebuilds and Cloudflare deployments. Start with the export package if it covers the content, or bring the whole migration.",
    links: [
      { label: "See engineering services", href: "/services" },
      { label: "Discuss a migration", href: "/contact?book=true" },
      { label: "Get the MigrateCMS kit", href: "/shop/ai-apps/migratecms-tool" },
    ],
    appsLink: { label: "Browse other Pantaleone apps", href: "/apps" },
  },
} as const;
