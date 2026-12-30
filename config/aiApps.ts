export interface FirstPartyAiApp {
  id: string;
  label: string;
  href: string;
  description: string;
}

export const FIRST_PARTY_AI_APPS = [
  {
    id: "ai-cms-migrator",
    label: "AI CMS Migrator",
    href: "/tools/cms-migration",
    description:
      "AI website migration tool for Next.js. Converts WordPress WXR, Wix, Webflow, Squarespace, Shopify blog, mapped CSV, and mapped JSON exports into validated MDX with redirect examples and a migration report; runs locally in the browser.",
  },
  {
    id: "b2b-ai-chatbot",
    label: "B2B AI Chatbot",
    href: "/custom-business-chatbot",
    description:
      "B2B AI chatbot for business websites. Answers visitor questions from indexed pages with citations, captures leads, and embeds on any site. Free to set up and test; paid plans from $29/mo.",
  },
] as const satisfies readonly FirstPartyAiApp[];
