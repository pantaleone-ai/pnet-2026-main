export interface NativeTool {
  id: string;
  name: string;
  href: string;
  category: string;
  description: string;
  status: "live";
}

export const NATIVE_TOOLS: NativeTool[] = [
  {
    id: "cms-migration",
    name: "CMS Migration",
    href: "/tools/cms-migration",
    category: "Developer tool",
    description:
      "Convert WordPress WXR, Shopify blog CSV, or generic CSV exports into validated MDX with redirects and a migration report. Free and browser-based.",
    status: "live",
  },
];
