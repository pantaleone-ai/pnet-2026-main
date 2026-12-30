import HEAD from "@/config/seo/head";
import { getBlueprints } from "@/features/blueprints/data/blueprintSource";
import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

const TYPE_LABELS = {
  "ai-agent": "AI Agent",
  "automation-workflow": "Automation Workflow",
  "agentic-workflow": "Agentic Workflow",
} as const;

function buildContent(): string {
  const page = HEAD.find((item) => item.page === "AI Blueprints");
  const description =
    page?.description ??
    "AI workflow kits and agent blueprints with architecture, workflow files, and code when available.";

  const blueprints = getBlueprints();
  const entries = blueprints
    .map((blueprint, index) => {
      const canonicalUrl = `${CANONICAL_ORIGIN}/ai-blueprints/${blueprint.slug}`;
      return `### ${index + 1}. ${blueprint.title}

${blueprint.description}

- Type: ${TYPE_LABELS[blueprint.blueprintType]}
- Category: ${blueprint.category}
- Code included: ${blueprint.hasCodePackage ? "yes" : "no"}${blueprint.workflowFile ? `\n- Workflow file: ${blueprint.workflowFile}` : ""}${blueprint.codeUrl ? `\n- Code: ${blueprint.codeUrl}` : ""}
- Tech stack: ${(blueprint.techStacks ?? []).join(", ") || "not listed"}
- Canonical URL: ${canonicalUrl}
- Markdown: ${CANONICAL_ORIGIN}/ai-blueprints.mdx/${blueprint.slug}`;
    })
    .join("\n\n");

  return `# AI Workflow Kits & Blueprints

> Canonical URL: ${CANONICAL_ORIGIN}/ai-blueprints
> Summary: ${description}

AI workflow kits and agent blueprints for n8n, ComfyUI, and business operations. Cards marked Code included ship a workflow file or code package; guides document the design without a download.

## Blueprints

${entries}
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
