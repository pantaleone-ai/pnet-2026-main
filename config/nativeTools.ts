export interface NativeTool {
  id: string;
  name: string;
  href: string;
  category: string;
  description: string;
  image: { src: string; alt: string };
  status: "live";
}

export const NATIVE_TOOLS: NativeTool[] = [
  {
    id: "cms-migration",
    name: "AI CMS Migrator",
    href: "/tools/cms-migration",
    category: "Developer tool",
    description:
      "Convert WordPress WXR, Wix, Webflow, Squarespace, Shopify blog, mapped CSV, or mapped JSON exports into validated MDX with redirect examples, a report, and a migration package. Free and browser-based.",
    image: {
      src: "/images/projects/cms-migration/cms-migration-hero.avif",
      alt: "CMS migration utility on a phone showing WordPress WXR, Shopify blog CSV, and generic CSV source options",
    },
    status: "live",
  },
];
