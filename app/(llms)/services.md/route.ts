import { FIRST_PARTY_AI_APPS } from "@/config/aiApps";
import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

const firstPartyAiApps = FIRST_PARTY_AI_APPS.map(
  (app) =>
    `- [${app.label}](${CANONICAL_ORIGIN}${app.href}) — Live product (pantaleone.net). ${app.description}`,
).join("\n");

const content = `# AI systems. Engineered for real work.

> Canonical URL: ${CANONICAL_ORIGIN}/services
> Summary: Pantaleone engineers AI agents, intelligent workflows, enterprise integrations, and custom AI software. Engagements: $2,500 Workflow Assessment, $8,500/month Engineering & Implementation, custom Ongoing AI Engineering.

We identify where businesses lose time, money, and capacity — then engineer the AI agents, workflows, integrations, and software to change that.

## What Pantaleone engineers

- AI Agents: research, reason, make decisions within defined boundaries, use tools, and complete multi-step work. Production agents include orchestration, scoped tool permissions, evaluation, observability, exception handling, and human approval where it matters.
- Intelligent Workflow Automation: replace repetitive, fragmented business processes with connected workflows (document intake, data enrichment, support triage, reporting, reconciliation).
- Enterprise AI Integration: connect AI capabilities to existing systems — CRM, ERP, helpdesk, enterprise knowledge, APIs, data pipelines, identity, permissions, and legacy systems.
- Custom AI Software: build software when existing products cannot solve the problem — internal AI apps, business platforms, customer experiences, and workflow applications.

## Built, not just proposed

- [AICEO](${CANONICAL_ORIGIN}/apps) — Live product (aiceo.io). Retrieval over operating documents with cited answers, deployed behind authentication. Demonstrates RAG over runbooks, source citations, and a production web application.
- [AI Capture Lab](${CANONICAL_ORIGIN}/apps) — Live product (aicapturelab.com). Virtual product photography studio with logged runs, retries, and human review points.
${firstPartyAiApps}
- [Inbound Email Triage](${CANONICAL_ORIGIN}/ai-blueprints/mixphd-inbound-triage) — Open technical blueprint. n8n workflow that files support mail as queued GitHub issues with dedupe keys and routing labels.

Labels distinguish live products from open technical blueprints. No client names or revenue claims are attached to these examples.

## How we work

1. Discover — business problem, existing process, systems, constraints, economics. Output: problem statement, process map, baseline measure.
2. Design — solution architecture, data requirements, integrations, agent boundaries, security, evaluation criteria, success measures. Output: architecture note, integration list, acceptance criteria.
3. Engineer — build the working system, integrate with the environment, test against real scenarios, establish monitoring and exception handling. Output: working system, evaluation results, runbook.
4. Deploy & Improve — deploy, document, hand over, monitor performance, identify the next opportunity. Output: deployed system, handover pack, monitored runs.

## How to engage

A free 30-minute scoping conversation is not the paid Workflow Assessment. Bring one workflow; we scope it or rule it out at no charge: ${CANONICAL_ORIGIN}/contact?intent=business-problem

### Workflow Assessment — $2,500 one-time

Recommended starting point when the problem or opportunity is not yet defined.

- One process mapped end to end
- Time cost per manual step
- Ranked list of automatable opportunities
- Build-versus-skip recommendation
- 90-minute findings walkthrough
- Start: ${CANONICAL_ORIGIN}/contact?intent=assessment

### Engineering & Implementation — $8,500 per month

For a defined opportunity that needs a working system. Monthly engagement covering build, integration, weekly review, and handover.

- Implementation of the selected workflow
- Integration with existing business systems
- Logging, retries, exception handling, and a kill switch
- Weekly 30-minute review
- Documented handoff
- 30-day fix window after handoff
- Start: ${CANONICAL_ORIGIN}/contact?intent=implementation

### Ongoing AI Engineering — custom per quarter

For teams with a queue of workflows, worked down one system at a time.

- Named engineer (Matt)
- One active build at a time
- Shared backlog, re-ranked monthly
- Two team working sessions per build
- Runbook per system
- Email support on business days
- Start: ${CANONICAL_ORIGIN}/contact?intent=ongoing-engineering

## Technical and operational standards

- Human oversight: high-impact actions can require human approval; agents operate within defined boundaries and scoped tool permissions.
- Logging and observability: every automated run writes a log readable without Pantaleone.
- Testing and evaluation: tested against real scenarios and agreed acceptance criteria before handover.
- Security and permissions: credentials stay in the client vault; access is limited to what the workflow needs.
- Data handling: each design states what data the system reads, where it lives, and how long it is retained.
- Error handling and recovery: retries, exception handling, escalation paths, and a kill switch ship with every build.
- Documentation and ownership: repo, workflow definitions, credentials map, and runbook are handed over and owned by the client.
- Deployment and monitoring: systems deploy into the client environment, are monitored after launch, and include a 30-day fix window.

## Related

- Apps: ${CANONICAL_ORIGIN}/apps
- AI Workflow Kits & Blueprints: ${CANONICAL_ORIGIN}/ai-blueprints
- AI Snippets: ${CANONICAL_ORIGIN}/ai-snippets
- B2B: ${CANONICAL_ORIGIN}/b2b
- AI Readiness Guide: ${CANONICAL_ORIGIN}/resources/ai-readiness-guide
- Contact: ${CANONICAL_ORIGIN}/contact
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
