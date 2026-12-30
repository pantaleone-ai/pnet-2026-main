/**
 * Single source of truth for AI-discovery entities.
 * Used to generate llms.txt, llms-full.txt, Markdown representations,
 * JSON-LD, sitemap priorities, and validation.
 *
 * Canonical content remains the HTML pages; this file only centralizes
 * titles, descriptions, URLs, and curation so machine surfaces stay in sync.
 */

export const CANONICAL_ORIGIN = "https://www.pantaleone.net";

/**
 * Canonical entity model — the single source of truth for site identity.
 *
 * Rules enforced here:
 * - Person `name` is the real human name ("Matt Pantaleone"); the role
 *   lives in `jobTitle`/`description`, never in the name string.
 * - `sameAs` lists only genuinely equivalent profiles of the same entity
 *   (social/profile pages). Owned product domains are NOT sameAs — they
 *   are linked from ecosystem/project data with explicit relationships.
 * - No specific business locality is claimed in structured data: public
 *   signals conflict and no authoritative canonical source exists, so the
 *   field is omitted rather than guessed. Service area is country-level.
 */
export const ENTITY = {
  siteName: "Pantaleone",
  org: {
    name: "Pantaleone Digital Services LLC",
    brand: "Pantaleone",
    url: CANONICAL_ORIGIN,
    id: `${CANONICAL_ORIGIN}/#organization`,
    description:
      "We build AI systems that eliminate expensive manual work: AI agents, workflow automation, AI integration, and custom AI software.",
    logo: `${CANONICAL_ORIGIN}/apple-touch-icon.png`,
    ogImage: `${CANONICAL_ORIGIN}/opengraph-image`,
    areaServed: ["United States", "Canada", "Europe"],
    sameAs: [
      "https://twitter.com/m_pantaleone",
      "https://github.com/pantaleone-ai",
      "https://linkedin.com/in/m_pantaleone",
      "https://www.facebook.com/101092449202509",
      "https://www.instagram.com/pantaleonenet",
    ],
  },
  person: {
    name: "Matt Pantaleone",
    id: `${CANONICAL_ORIGIN}/#person`,
    url: `${CANONICAL_ORIGIN}/about`,
    jobTitle: "Founder & Lead Developer",
    description:
      "Matt Pantaleone builds AI agents, workflow automation, and custom AI software for businesses through Pantaleone Digital Services LLC.",
    image: `${CANONICAL_ORIGIN}/images/horizontal-profile-about.jpg`,
    worksFor: `${CANONICAL_ORIGIN}/#organization`,
    sameAs: [
      "https://twitter.com/m_pantaleone",
      "https://github.com/pantaleone-ai",
      "https://linkedin.com/in/m_pantaleone",
      "https://www.facebook.com/101092449202509",
      "https://www.instagram.com/pantaleonenet",
    ],
    knowsAbout: [
      "AI agents",
      "Workflow automation",
      "LLM integration",
      "Next.js",
      "TypeScript",
      "N8N Workflows",
      "RAG pipelines",
    ],
  },
  website: {
    id: `${CANONICAL_ORIGIN}/#website`,
    name: "Pantaleone",
    url: CANONICAL_ORIGIN,
  },
} as const;

export type CorePage = {
  path: string;
  label: string;
  why: string;
};

export const CORE_PAGES: CorePage[] = [
  {
    path: "/",
    label: "Homepage",
    why: "What Pantaleone is and who it serves; start here for company facts.",
  },
  {
    path: "/services",
    label: "AI engineering services",
    why: "What Pantaleone engineers (AI agents, workflow automation, enterprise integration, custom AI software), live products and blueprints, delivery lifecycle, engagement options ($2,500 Workflow Assessment, $8,500/mo Engineering & Implementation, custom Ongoing AI Engineering), and standards.",
  },
  {
    path: "/b2b",
    label: "B2B AI work for teams",
    why: "Team outcomes, measurement approach, and service breakdown for B2B buyers.",
  },
  {
    path: "/contact",
    label: "Contact",
    why: "How to start an engagement; replies within two business days.",
  },
  {
    path: "/resources/ai-readiness-guide",
    label: "AI Readiness Guide",
    why: "Authoritative resource on preparing sites and processes for AI agents.",
  },
  {
    path: "/ai-blueprints",
    label: "AI Workflow Kits & Blueprints",
    why: "AI workflow kits and agent blueprints for n8n, ComfyUI, and business operations, with architecture, trade-offs, workflow files, and code when available.",
  },
  {
    path: "/ai-snippets",
    label: "AI Snippets",
    why: "Short, reusable code examples and engineering patterns for TypeScript, Python, SQL, Cloudflare Workers, Next.js, automation, and AI systems.",
  },
  {
    path: "/custom-business-chatbot",
    label: "B2B AI Chatbot",
    why: "B2B AI chatbot for business websites: cited answers from indexed pages, lead capture, a hosted chat page, and an embed snippet. Free to set up and test; paid plans from $29/mo after a 3-day trial.",
  },
  {
    path: "/tools/cms-migration",
    label: "AI CMS Migrator (website migration tool)",
    why: "Free browser-based AI website migration tool that converts WordPress WXR, Wix, Webflow, Squarespace, Shopify blog, mapped CSV, and mapped JSON exports to validated MDX with redirects and a conversion report. Files are not uploaded.",
  },
];

export const SERVICES: CorePage[] = [
  {
    path: "/services",
    label: "Workflow Assessment ($2,500 one-time)",
    why: "Two-week assessment of one process with time costs, ranked build list, and 90-minute findings walkthrough.",
  },
  {
    path: "/services",
    label: "Engineering & Implementation ($8,500/mo)",
    why: "Selected workflow built, integrated with existing systems, logged, with documented handoff and 30-day fix window.",
  },
  {
    path: "/services",
    label: "Ongoing AI Engineering (custom per quarter)",
    why: "Named engineer, one active build at a time, shared backlog, runbooks, and business-day support.",
  },
  {
    path: "/b2b",
    label: "B2B integration and handoff",
    why: "Integration with existing stack, team working sessions, repo plus runbook handoff.",
  },
  {
    path: "/resources/ai-readiness-guide",
    label: "AI readiness assessment",
    why: "Checklist for determining whether a workflow is ready to automate.",
  },
];

/**
 * Curated authority articles for llms.txt.
 * Selected for originality, first-hand expertise, service relevance,
 * longevity, and citation potential. Excludes duplicates, outdated
 * llms.txt claims post, off-pillar, and thin prompt-teardown news items.
 */
export type AuthorityPost = { slug: string; why: string };

export const AUTHORITY_POSTS: AuthorityPost[] = [
  {
    slug: "agentdna-enterprise-ai-agent-infrastructure",
    why: "Core Pantaleone framework for production AI agents; answers what AgentDNA is.",
  },
  {
    slug: "ai-readiness-assessment-checklist",
    why: "Strategic checklist for enterprise AI readiness; maps to audit service.",
  },
  {
    slug: "measuring-ai-agent-roi",
    why: "How agent ROI is measured; supports pricing and B2B measurement claims.",
  },
  {
    slug: "ai-agent-workflows",
    why: "Technical overview of agent workflow patterns used in builds.",
  },
  {
    slug: "building-ai-agent-workflows-n8n-langchain",
    why: "Practical n8n plus LangChain implementation guide matching the build stack.",
  },
  {
    slug: "mcp-ai-server-for-highquality-ai",
    why: "Building MCP servers for high-quality AI tool use.",
  },
  {
    slug: "private-ai-stack-setup-in-minutes",
    why: "Private AI stack setup; infrastructure approach behind client builds.",
  },
  {
    slug: "best-practices-for-local-redis-use-with-local-N8N",
    why: "n8n infrastructure detail: local Redis usage and reliability.",
  },
  {
    slug: "free-authentication-nextjs-ai-agent-saas-app-quickstart",
    why: "Next.js AI SaaS starter with auth; base for custom AI software offers.",
  },
  {
    slug: "activate-top-oauth-providers-inapp",
    why: "OAuth provider integration for shipped AI apps.",
  },
];

/**
 * Topical guides with active search demand. Listed separately from the
 * business authority set so llms.txt can point agents at current reference
 * content without expanding llms-full.txt with long prompt libraries.
 */
export const TOPICAL_GUIDES: AuthorityPost[] = [
  {
    slug: "claude-opus-5-6-prompting-guide",
    why: "Current Opus 5.6 prompting guide: effort, focused research, progress updates, visual work, and refusals.",
  },
  {
    slug: "claude-opus-4.6-system-prompt-analysis-tuning-insights-template",
    why: "Opus 4.6 system prompt analysis and reusable template.",
  },
  {
    slug: "claude-opus-5-5-system-prompt-analysis-prompting-guide",
    why: "Opus 5.5 system prompt analysis and eleven prompt patterns.",
  },
  {
    slug: "how-to-reduce-cloudflare-workers-cpu-time",
    why: "Cloudflare Workers CPU limits, profiling, caching, and OpenNext optimization.",
  },
  {
    slug: "nano-banana-pro-prompt-collection",
    why: "Nano Banana Pro, Lyria, and Veo 3.1 prompt library.",
  },
];

export const MARKDOWN_ROUTES = [
  "/index.md",
  "/services.md",
  "/b2b.md",
  "/contact.md",
  "/projects.md",
  "/shop.md",
  "/ai-blueprints.md",
  "/ai-snippets.md",
  "/agents.md",
  "/custom-business-chatbot.md",
  "/tools/cms-migration.md",
] as const;

export function abs(path: string): string {
  if (path.startsWith("http")) return path;
  return `${CANONICAL_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}
