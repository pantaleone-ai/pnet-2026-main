import { FIRST_PARTY_AI_APPS } from "@/config/aiApps";
import { ECOSYSTEM_GROUPS } from "@/config/ecosystem";
import { getBlogPosts } from "@/features/blog/data/blogSource";
import { getProjects } from "@/features/projects/data/projectSource";
import { getCategories } from "@/features/shop/data/shopSource";
import {
  AUTHORITY_POSTS,
  CANONICAL_ORIGIN,
  CORE_PAGES,
  TOPICAL_GUIDES,
} from "@/lib/seo/ai-discovery";

function abs(path: string): string {
  if (path.startsWith("http")) return path;
  return `${CANONICAL_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

function buildContent(): string {
  const allPosts = getBlogPosts();
  const bySlug = new Map(allPosts.map((p) => [p.slug, p]));
  const projects = getProjects();
  const categories = getCategories();

  const core = CORE_PAGES.map(
    (p) => `- [${p.label}](${abs(p.path)}): ${p.why}`,
  ).join("\n");

  const services = [
    `- [AI engineering services](${abs("/services")}): What Pantaleone engineers — AI agents, workflow automation, enterprise integration, custom AI software — plus live products, blueprints, and engineering standards. Canonical engagement and pricing source.`,
    `- [Workflow Assessment](${abs("/services")}#engagements): $2,500 one-time; two weeks on one process, time cost per step, ranked build list, 90-minute findings walkthrough.`,
    `- [Engineering & Implementation](${abs("/services")}#engagements): $8,500/month; selected workflow built, integrated with existing systems, logged, with documented handoff and a 30-day fix window.`,
    `- [Ongoing AI Engineering](${abs("/services")}#engagements): custom per quarter; named engineer, shared backlog, runbooks, business-day support.`,
    `- [B2B AI work for teams](${abs("/b2b")}): Integration with CRM, helpdesk, warehouse; team handoff with repo and runbook.`,
  ].join("\n");

  const proof = projects
    .slice(0, 12)
    .map(
      (p) =>
        `- [${p.title}](${abs("/apps")}): ${(p.description ?? "Pantaleone project with build notes.").trim().slice(0, 160)}`,
    )
    .join("\n");

  const products = categories
    .map(
      (c) =>
        `- [${c}](${abs(`/shop/${c === "Apps" ? "ai-apps" : "ai-workflows"}`)}): Machine-readable ${c} catalog; see also ${abs("/shop.md")}.`,
    )
    .join("\n");

  const authority = AUTHORITY_POSTS.map((a) => {
    const post = bySlug.get(a.slug);
    const title = post?.title ?? a.slug;
    const desc = post?.description ?? a.why;
    return `- [${title}](${abs(`/blog.mdx/${a.slug}`)}): ${desc} ${a.why}`;
  }).join("\n");

  const guides = TOPICAL_GUIDES.map((a) => {
    const post = bySlug.get(a.slug);
    const title = post?.title ?? a.slug;
    const desc = post?.description ?? a.why;
    return `- [${title}](${abs(`/blog.mdx/${a.slug}`)}): ${desc} ${a.why}`;
  }).join("\n");

  const ecosystem = ECOSYSTEM_GROUPS.map(
    (group) =>
      `### ${group.heading}\n\n${group.links.map((link) => `- [${link.label}](${link.href})`).join("\n")}`,
  ).join("\n\n");

  const aiAppMarkdown = FIRST_PARTY_AI_APPS.map(
    (app) =>
      `- [${app.label} (markdown)](${abs(`${app.href}.md`)}): Machine-readable overview.`,
  ).join("\n");

  return `# Pantaleone

> ${"We build AI systems that eliminate expensive manual work: AI agents, workflow automation, AI integration, and custom AI software."}

Pantaleone.net is the business site of Matt Pantaleone (Pantaleone Digital Services LLC): AI agents, workflow automation, AI integration, and custom AI software for B2B teams. Services are fixed-price starting with a $2,500 Workflow Assessment.

## Core

${core}

## Services

${services}

## Proof and Projects

- [Apps hub](${abs("/apps")}): Selected portfolio of Pantaleone software — featured products plus AI apps, creative work, developer tools, and experiments.
${proof}

## Products and Apps

- [Shop](${abs("/shop")}): AI applications, workflows, and digital products.
${products}
- [AI Apps](${abs("/shop/ai-apps")}): Purchasable AI applications.
- [AI Workflows](${abs("/shop/ai-workflows")}): Purchasable n8n and automation workflows.

## Resources

- [AI Readiness Guide](${abs("/resources/ai-readiness-guide")}): Checklist for preparing a process and site for AI agents.
- [AI Blueprints](${abs("/ai-blueprints")}): AI workflow kits and agent blueprints for n8n, ComfyUI, and business operations, with architecture, trade-offs, workflow files, and code when available.
- [AI Blueprints (markdown)](${abs("/ai-blueprints.md")}): Index of workflow kits and blueprints with types, tech stacks, code availability, canonical URLs, and per-blueprint Markdown links.
- [AI Snippets](${abs("/ai-snippets")}): Short, reusable code examples and engineering patterns for TypeScript, Python, SQL, Cloudflare Workers, Next.js, automation, and AI systems.
- [AI Snippets (markdown)](${abs("/ai-snippets.md")}): Topic and snippet index with canonical URLs and per-snippet Markdown links.
- [AI Snippets JSON index](${abs("/ai-snippets/index.json")}): Machine-readable list of published snippets with canonical URLs, dates, languages, frameworks, topics, and source URLs.
- [AI Snippets RSS](${abs("/ai-snippets/feed.xml")}): Freshness discovery for published snippets.
- [Blog](${abs("/blog")}): Practical writing on AI systems, agents, and automation.

## Technical

Selected authority articles (not the full archive; full list via sitemap and RSS):

${authority}

## Topical guides

Current reference guides with active search demand:

${guides}

## Ecosystem

External Pantaleone products referenced from the business site:

${ecosystem}

## Optional

- [llms-full.txt](${abs("/llms-full.txt")}): Consolidated company, services, projects, AI snippets, and selected articles.
- [agents.md](${abs("/agents.md")}): Machine-readable portfolio index for AI agents.
- [Sitemap](${abs("/sitemap.xml")}): Canonical URL discovery.
- [RSS feed](${abs("/rss.xml")}): Freshness discovery for posts, AI snippets, blueprints, and products.
${aiAppMarkdown}
- [Projects (markdown)](${abs("/projects.md")}): Machine-readable project list.
- [Shop (markdown)](${abs("/shop.md")}): Machine-readable product list.
`;
}

export const dynamic = "force-static";

export async function GET() {
  return new Response(buildContent(), {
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
