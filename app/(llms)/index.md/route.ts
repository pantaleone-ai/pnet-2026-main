import { FIRST_PARTY_AI_APPS } from "@/config/aiApps";
import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

const aiApps = FIRST_PARTY_AI_APPS.map(
  (app) => `- ${app.label}: ${CANONICAL_ORIGIN}${app.href}`,
).join("\n");

const content = `# Pantaleone — AI systems that eliminate expensive manual work

> Canonical URL: ${CANONICAL_ORIGIN}/

Pantaleone (Pantaleone Digital Services LLC, founder Matt Pantaleone) builds AI agents, workflow automation, AI integrations, and custom AI software for B2B teams.

## What Pantaleone does

- AI agents and agent builds (N8N, LangChain)
- Workflow automation with logging, retries, and kill switch
- AI integration with CRM, helpdesk, and warehouse tools
- Custom AI software (Next.js, TypeScript)

## Engagement

- Workflow Assessment: $2,500 one-time. Canonical pricing: ${CANONICAL_ORIGIN}/services
- Engineering & Implementation: $8,500/mo
- Ongoing AI Engineering: custom per quarter
- Free 30-minute scoping conversation: ${CANONICAL_ORIGIN}/contact?intent=business-problem
- Contact: ${CANONICAL_ORIGIN}/contact (replies within two business days)

## Key pages

- Services and pricing: ${CANONICAL_ORIGIN}/services
- B2B: ${CANONICAL_ORIGIN}/b2b
- Apps: ${CANONICAL_ORIGIN}/apps
${aiApps}
- Shop (AI apps and workflows): ${CANONICAL_ORIGIN}/shop
- AI Workflow Kits & Blueprints: ${CANONICAL_ORIGIN}/ai-blueprints
- AI Snippets: ${CANONICAL_ORIGIN}/ai-snippets
- Blog: ${CANONICAL_ORIGIN}/blog
- AI Readiness Guide: ${CANONICAL_ORIGIN}/resources/ai-readiness-guide
- Contact: ${CANONICAL_ORIGIN}/contact

## Machine resources

- llms.txt: ${CANONICAL_ORIGIN}/llms.txt
- Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml
- RSS: ${CANONICAL_ORIGIN}/rss.xml
- AI Blueprints (markdown): ${CANONICAL_ORIGIN}/ai-blueprints.md
- AI Snippets (markdown): ${CANONICAL_ORIGIN}/ai-snippets.md
- AI Snippets JSON index: ${CANONICAL_ORIGIN}/ai-snippets/index.json
- AI Snippets RSS: ${CANONICAL_ORIGIN}/ai-snippets/feed.xml
- AI Snippets topic Markdown: ${CANONICAL_ORIGIN}/ai-snippets/topics/[topic]/index.md
- AI Snippets article Markdown: ${CANONICAL_ORIGIN}/ai-snippets.mdx/[slug]
`;

export const dynamic = "force-static";

export async function GET() {
  return new Response(content, {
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
