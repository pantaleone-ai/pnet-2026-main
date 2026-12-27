import Link from "next/link";
import type { Metadata } from "next";

import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import { Button } from "@/components/ui/button";
import HEAD from "@/config/seo/head";
import CmsMigrationStaticSections from "@/features/tools/cms-migration/components/cms-migration-static-sections";
import CmsMigrationTool from "@/features/tools/cms-migration/components/cms-migration-tool";
import { MIGRATION_TOOL_ID } from "@/features/tools/cms-migration/constants";
import { CMS_MIGRATION_PAGE } from "@/features/tools/cms-migration/content";
import { getCmsMigrationExample } from "@/features/tools/cms-migration/example";
import {
  getCmsMigrationBreadcrumbJsonLd,
  getCmsMigrationSoftwareJsonLd,
} from "@/features/tools/cms-migration/structured-data";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import type { HeadType } from "@/types";

export const dynamic = "force-static";

const PAGE = "CmsMigration";
const page = HEAD.find((item: HeadType) => item.page === PAGE) as HeadType;

export const metadata: Metadata = getPageMetadata(
  page,
  "/tools/cms-migration.md",
);

const structuredData = [
  getCmsMigrationSoftwareJsonLd(),
  getCmsMigrationBreadcrumbJsonLd(),
];

export default async function CmsMigrationPage() {
  const example = await getCmsMigrationExample();
  const { breadcrumb, hero } = CMS_MIGRATION_PAGE;

  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      {structuredData.map((data) => (
        <script
          key={data["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(data).replace(/</g, "\\u003c"),
          }}
        />
      ))}
      <link
        rel="alternate"
        type="text/markdown"
        href="/tools/cms-migration.md"
      />
      <link rel="describedby" href="/llms.txt" />

      <div className="mx-auto w-full max-w-5xl px-6 pb-16 text-left">
        <nav aria-label={breadcrumb.label} className="pt-5">
          <ol className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {breadcrumb.items.map((item, index) => {
              const current = index === breadcrumb.items.length - 1;
              const itemHref = "href" in item ? item.href : undefined;
              return (
                <li key={item.label} className="flex items-center gap-2">
                  {current ? (
                    <span aria-current="page" className="text-foreground">
                      {item.label}
                    </span>
                  ) : itemHref ? (
                    <Link
                      href={itemHref}
                      className="underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span>{item.label}</span>
                  )}
                  {!current ? <span aria-hidden="true">/</span> : null}
                </li>
              );
            })}
          </ol>
        </nav>

        <header className="max-w-3xl pt-4 pb-4">
          <p className="font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {hero.eyebrow}
          </p>
          <h1
            id="cms-migration-title"
            className="mt-2 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl"
          >
            {hero.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base/7 text-foreground/80 sm:text-lg/8">
            {hero.intro}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button asChild size="lg">
              <a href={hero.primaryCta.href}>{hero.primaryCta.label}</a>
            </Button>
            <p className="max-w-md text-sm/6 text-muted-foreground">
              {hero.supporting}
            </p>
          </div>
        </header>

        <section
          id={MIGRATION_TOOL_ID}
          aria-label="CMS migration tool"
          className="scroll-mt-24"
        >
          <CmsMigrationTool />
        </section>

        <div className="mt-14">
          <CmsMigrationStaticSections example={example} />
        </div>
      </div>
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
