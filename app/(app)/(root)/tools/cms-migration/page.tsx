import Link from "next/link";
import type { Metadata } from "next";

import HeadingTitle from "@/components/HeadingTitle";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import { Button } from "@/components/ui/button";
import HEAD from "@/config/seo/head";
import { siteConfig } from "@/config/site";
import CmsMigrationTool from "@/features/tools/cms-migration/components/cms-migration-tool";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import type { HeadType } from "@/types";

export const dynamic = "force-static";

const PAGE = "CmsMigration";
const page = HEAD.find((item: HeadType) => item.page === PAGE) as HeadType;
const canonical = `${siteConfig.url}/tools/cms-migration`;

export const metadata: Metadata = getPageMetadata(page);

function getWebApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "CMS Migration",
    url: canonical,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web browser",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description: page.description,
  };
}

export default function CmsMigrationPage() {
  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getWebApplicationJsonLd()),
        }}
      />
      <div className="mx-auto flex w-full flex-col px-4 pb-14 text-left">
        <HeadingTitle
          title="CMS migration to MDX."
          textStyleClassName="text-3xl font-semibold md:text-4xl"
          gridId="grid-cms-migration"
          as="h1"
        />
        <p className="mx-auto max-w-2xl text-center text-lg/8 text-foreground/80">
          Convert a CMS export into MDX, redirects, and a migration report
          without uploading the file. Free, browser-based, and built for
          developers moving content into a Next.js project.
        </p>

        <div className="mx-auto mt-8 grid w-full max-w-4xl gap-4 rounded-xl border border-edge bg-muted/30 p-5 text-sm sm:grid-cols-2">
          <div>
            <h2 className="font-semibold">What it converts</h2>
            <p className="mt-1 text-muted-foreground">
              Published WordPress WXR posts and pages, Shopify blog CSV
              articles, and generic CSV with explicit column mapping. Outputs
              include validated MDX, frontmatter, a deterministic manifest,
              redirect examples, and a validation report.
            </p>
          </div>
          <div>
            <h2 className="font-semibold">What it does not migrate</h2>
            <p className="mt-1 text-muted-foreground">
              Themes, templates, plugins, forms, users, comments, orders, or
              media files. Media URLs are preserved but binaries are not
              downloaded. Redirects are generated only for changed URLs whose
              old and new paths are known. Review the report and test the
              destination; this tool does not guarantee search rankings.
            </p>
          </div>
        </div>

        <div className="mt-8">
          <CmsMigrationTool />
        </div>

        <section
          aria-labelledby="cms-migration-services-heading"
          className="mx-auto mt-12 max-w-2xl rounded-xl border border-edge p-6 text-center"
        >
          <h2 id="cms-migration-services-heading" className="text-xl font-semibold">
            Need the application migration too?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Pantaleone handles larger content migrations, CMS and data
            integrations, application rebuilds, and Cloudflare deployments.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/services">See engineering services</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/contact?book=true">Discuss a migration</Link>
            </Button>
          </div>
        </section>
      </div>
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
