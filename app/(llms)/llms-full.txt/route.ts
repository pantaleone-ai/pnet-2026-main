import dayjs from "dayjs";

import { FIRST_PARTY_AI_APPS } from "@/config/aiApps";
import { SITE_INFO } from "@/config/seo/site";
import { getAiSnippets } from "@/features/ai-snippets/data/aiSnippetSource";
import { getBlogPosts } from "@/features/blog/data/blogSource";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import { getLLMText } from "@/features/blog/lib/get-llm-text";
import { getProjects } from "@/features/projects/data/projectSource";
import { getCategories, getProductsByCategory } from "@/features/shop/data/shopSource";
import SOCIAL_LINKS from "@/config/socialLinks";
import { TECH_STACK } from "@/config/techStack";
import { USER } from "@/config/user";
import { AUTHORITY_POSTS, CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

const allCategories = getCategories();

const allPosts = getBlogPosts();
const PROJECTS = getProjects();
const AI_SNIPPETS = getAiSnippets();
const BLUEPRINTS = getBlueprints();

const aboutText = `## About

${USER.about.trim()}

### Personal Information

- First Name: ${USER.firstName}
- Last Name: ${USER.lastName}
- Display Name: ${USER.displayName}
- Location: ${USER.address}
- Website: ${USER.website}

### Social Links

${SOCIAL_LINKS.map((item) => `- [${item.label}](${item.href})`).join("\n")}

### Tech Stack

${TECH_STACK.map((item) => `- [${item.title}](${item.href})`).join("\n")}\n`;

const servicesText = `## Services (canonical pricing source: ${CANONICAL_ORIGIN}/services)

- Workflow Assessment: $2,500 one-time. Two weeks on one process; time cost per manual step; ranked list of automatable opportunities; build-versus-skip recommendation; 90-minute findings walkthrough.
- Engineering & Implementation: $8,500 per month. Implementation and integration of the selected workflow against client systems; logging, retries, exception handling, kill switch; weekly 30-minute review; documented handoff; 30-day fix window.
- Ongoing AI Engineering: custom per quarter. Named engineer, one active build at a time, shared backlog re-ranked monthly, working sessions, runbooks, business-day support.
- Scoping: free 30-minute scoping conversation at ${CANONICAL_ORIGIN}/contact?intent=business-problem; distinct from the paid Workflow Assessment.
- Engagement: handoff includes repo, workflow definitions, credentials map, and runbook. Contact: ${CANONICAL_ORIGIN}/contact (replies within two business days).
`;

const aiAppsText = `## AI apps

${FIRST_PARTY_AI_APPS.map(
  (app) =>
    `### ${app.label}\n\n${app.description}\n\nURL: ${CANONICAL_ORIGIN}${app.href}`,
).join("\n\n")}
`;

const projectsText = `## Projects

${PROJECTS.map((item) => {
  const skills = item.techStacks?.length
    ? `\n\nSkills: ${item.techStacks.join(", ")}`
    : "";
  const description = item.description ? `\n\n${item.description.trim()}` : "";
  const link =
    item.websiteUrl || item.githubUrl
      ? `\n\nProject URL: ${item.websiteUrl || item.githubUrl}`
      : "";
  return `### ${item.title}${link}${skills}${description}`;
}).join("\n\n")}
`;

async function getBlogContent() {
  const bySlug = new Map(allPosts.map((p) => [p.slug, p]));
  const selected = AUTHORITY_POSTS.map((a) => bySlug.get(a.slug)).filter(
    (p): p is NonNullable<typeof p> => Boolean(p),
  );
  const text = await Promise.all(
    selected.map(
      async (item) =>
        `---\ntitle: "${item.title}"\ndescription: "${item.description}"\nlast_updated: "${dayjs(item.lastUpdated || item.created).format("MMMM D, YYYY")}"\nsource: "${SITE_INFO.url}/blog.mdx/${item.slug}"\n---\n\n${await getLLMText(item)}`,
    ),
  );
  return text.join("\n\n");
}

const blueprintsText = `## AI Workflow Kits & Blueprints

AI workflow kits and agent blueprints for n8n, ComfyUI, and business operations. Markdown index: ${CANONICAL_ORIGIN}/ai-blueprints.md

${BLUEPRINTS.map(
  (blueprint) =>
    `### ${blueprint.title}\n\n${blueprint.description}\n\nURL: ${CANONICAL_ORIGIN}/ai-blueprints/${blueprint.slug}\nMarkdown: ${CANONICAL_ORIGIN}/ai-blueprints.mdx/${blueprint.slug}\nType: ${blueprint.blueprintType}\nCode included: ${blueprint.hasCodePackage ? "yes" : "no"}`,
).join("\n\n")}
`;

const aiSnippetsText = `## AI Snippets

Short, reusable code examples and engineering patterns. Markdown index: ${CANONICAL_ORIGIN}/ai-snippets.md. Machine-readable index: ${CANONICAL_ORIGIN}/ai-snippets/index.json

${AI_SNIPPETS.map(
  (snippet) =>
    `### ${snippet.title}\n\n${snippet.description}\n\nURL: ${CANONICAL_ORIGIN}/ai-snippets/${snippet.slug}\nMarkdown: ${CANONICAL_ORIGIN}/ai-snippets.mdx/${snippet.slug}`,
).join("\n\n")}
`;

async function getContent() {
  const shopText = `## Shop

${allCategories.map((category) => {
  const products = getProductsByCategory(category);

  return `### ${category}

${products.map((product) => {
  const techStack = product.techStacks?.length
    ? `\n\nTechnology Stack: ${product.techStacks.join(", ")}`
    : "";
  const price = product.price ? `\n\nPrice: $${product.price} ${product.currency || 'USD'}` : "";
  const description = product.description ? `\n\n${product.description.trim()}` : "";

  return `#### ${product.title}${price}${techStack}${description}`;
}).join("\n\n")}
`;
}).join("\n\n")}
`;

  return `<SYSTEM>This document contains curated company, services, AI apps, project, product, AI workflow kits and blueprints, AI snippet, and selected authority-article content from pantaleone.net, formatted for LLMs. Pricing is canonical at ${CANONICAL_ORIGIN}/services. For the full article archive use the sitemap at ${CANONICAL_ORIGIN}/sitemap.xml and per-article Markdown at ${CANONICAL_ORIGIN}/blog.mdx/[slug]. For the blueprint index use ${CANONICAL_ORIGIN}/ai-blueprints.md and per-blueprint Markdown at ${CANONICAL_ORIGIN}/ai-blueprints.mdx/[slug]. For the snippet index use ${CANONICAL_ORIGIN}/ai-snippets.md and ${CANONICAL_ORIGIN}/ai-snippets/index.json, topic Markdown at ${CANONICAL_ORIGIN}/ai-snippets/topics/[topic]/index.md, and per-snippet Markdown at ${CANONICAL_ORIGIN}/ai-snippets.mdx/[slug].</SYSTEM>

# pantaleone.net

> Matt Pantaleone builds AI agents, n8n workflows, and Next.js applications that eliminate expensive manual work.

${aboutText}
${servicesText}
${aiAppsText}
${projectsText}
${blueprintsText}
${shopText}
${aiSnippetsText}

## Selected authority articles (full archive excluded to keep this file cacheable; see sitemap and /blog.mdx/[slug])

${await getBlogContent()}`;
}

export const dynamic = "force-static";

export async function GET() {
  return new Response(await getContent(), {
    headers: {
      "Content-Type": "text/markdown;charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000",
      "Vercel-CDN-Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
    },
  });
}
