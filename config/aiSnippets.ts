export const AI_SNIPPET_STATUSES = ["published", "draft"] as const;
export const AI_SNIPPET_DIFFICULTIES = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export type AiSnippetTopicSlug =
  | "cloudflare"
  | "ai-engineering"
  | "nextjs"
  | "automation"
  | "data-engineering"
  | "developer-tooling";

export type AiSnippetTopic = {
  slug: AiSnippetTopicSlug;
  name: string;
  description: string;
  intro: string;
};

export const AI_SNIPPET_TOPICS: AiSnippetTopic[] = [
  {
    slug: "cloudflare",
    name: "Cloudflare",
    description:
      "Cloudflare Workers, D1, KV, R2, and cache patterns that hold up in production.",
    intro:
      "Cloudflare snippets cover the primitives this site runs on: Workers, D1, KV, R2, and cache rules. Each example is small enough to drop into a route handler or Worker and concrete enough to verify against the docs.",
  },
  {
    slug: "ai-engineering",
    name: "AI Engineering",
    description:
      "Agent loops, RAG helpers, prompts, and evaluator patterns for applied AI systems.",
    intro:
      "AI engineering snippets are the small implementation pieces behind agent and RAG systems: tool loops, chunking, retrieval filters, and structured outputs. They stay focused on code you can test rather than model hype.",
  },
  {
    slug: "nextjs",
    name: "Next.js",
    description:
      "App Router metadata, static generation, and route handler patterns for Next.js.",
    intro:
      "Next.js snippets cover App Router behavior that is easy to get wrong: metadata, static params, route handlers, and cache headers. Each example uses the current Next.js route conventions and avoids extra runtime dependencies.",
  },
  {
    slug: "automation",
    name: "Automation",
    description:
      "Webhook verification, workflow glue, retries, and n8n automation examples.",
    intro:
      "Automation snippets show the code between systems: verifying webhooks, retrying failed calls, and shaping payloads for workflow engines like n8n. The focus is explicit failure handling and predictable retries.",
  },
  {
    slug: "data-engineering",
    name: "Data Engineering",
    description:
      "SQL, D1, Drizzle, and data movement snippets for small production datasets.",
    intro:
      "Data engineering snippets cover SQL, D1, and Drizzle patterns for applications that need reliable writes without a separate data platform. Queries include constraints and conflict handling so they are safe to rerun.",
  },
  {
    slug: "developer-tooling",
    name: "Developer Tooling",
    description:
      "TypeScript scripts, shell commands, CI checks, and local workflow helpers.",
    intro:
      "Developer tooling snippets are small scripts and configuration patterns that remove repetitive local work. They favor built-in Node APIs and shell commands over new dependencies.",
  },
];

const TOPIC_BY_SLUG = new Map(
  AI_SNIPPET_TOPICS.map((topic) => [topic.slug, topic]),
);

export function getAiSnippetTopicBySlug(
  slug: string,
): AiSnippetTopic | undefined {
  return TOPIC_BY_SLUG.get(slug as AiSnippetTopicSlug);
}

export function slugifyAiSnippetTopic(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
