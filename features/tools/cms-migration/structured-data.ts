import { siteConfig } from "@/config/site";

import { CMS_MIGRATION_PAGE } from "./content";

export function getCmsMigrationSoftwareJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "AI Website Migration Tool",
    url: `${siteConfig.url}/tools/cms-migration`,
    description: CMS_MIGRATION_PAGE.seo.description,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web browser",
    isAccessibleForFree: true,
  };
}

export function getCmsMigrationBreadcrumbJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteConfig.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Apps",
        item: `${siteConfig.url}/apps`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "CMS Migration",
        item: `${siteConfig.url}/tools/cms-migration`,
      },
    ],
  };
}
