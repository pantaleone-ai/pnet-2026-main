/**
 * Contact intent routing — one source for /contact query params on the
 * client (context copy + submitted payload) and the server (email + logs).
 *
 * Canonical form is `?intent=<id>`. Legacy flags (`?book=true`,
 * `?assessment=true`, `?implementation=true`, `?enterprise=true`,
 * `?b2b=true`) stay supported so existing links keep working.
 */

export const CONTACT_INTENT_IDS = [
  "business-problem",
  "ai-agent",
  "workflow-automation",
  "enterprise-integration",
  "custom-software",
  "assessment",
  "implementation",
  "ongoing-engineering",
  "b2b",
] as const;

export type ContactIntentId = (typeof CONTACT_INTENT_IDS)[number];

export interface ContactIntent {
  id: ContactIntentId;
  label: string;
  description: string;
}

export const CONTACT_INTENTS: Record<ContactIntentId, ContactIntent> = {
  "business-problem": {
    id: "business-problem",
    label: "Business problem",
    description:
      "Working session: bring one business problem or workflow. We scope it or rule it out in 30 minutes, no charge.",
  },
  "ai-agent": {
    id: "ai-agent",
    label: "AI agents",
    description:
      "AI agent inquiry: research, decisions within defined boundaries, tools, and multi-step work.",
  },
  "workflow-automation": {
    id: "workflow-automation",
    label: "Workflow automation",
    description:
      "Workflow automation inquiry: repetitive, fragmented processes connected into reliable workflows.",
  },
  "enterprise-integration": {
    id: "enterprise-integration",
    label: "Enterprise AI integration",
    description:
      "Enterprise integration inquiry: connecting AI capabilities to existing systems, data, and permissions.",
  },
  "custom-software": {
    id: "custom-software",
    label: "Custom AI software",
    description:
      "Custom software inquiry: a focused AI application or platform for a problem existing tools do not cover.",
  },
  assessment: {
    id: "assessment",
    label: "Workflow Assessment",
    description:
      "Workflow Assessment: two weeks on one process, ranked build list with time costs, 90-minute findings walkthrough.",
  },
  implementation: {
    id: "implementation",
    label: "Engineering & Implementation",
    description:
      "Engineering & Implementation: building the selected workflow against your systems, logged and handed over.",
  },
  "ongoing-engineering": {
    id: "ongoing-engineering",
    label: "Ongoing AI Engineering",
    description:
      "Ongoing AI Engineering: a shared backlog of workflows worked down one system at a time.",
  },
  b2b: {
    id: "b2b",
    label: "B2B team engagement",
    description:
      "Team engagement: assessment, build with your stack, and handoff with a runbook.",
  },
};

const LEGACY_INTENT_PARAMS: Array<[param: string, id: ContactIntentId]> = [
  ["book", "business-problem"],
  ["assessment", "assessment"],
  ["implementation", "implementation"],
  ["enterprise", "ongoing-engineering"],
  ["b2b", "b2b"],
];

export function isContactIntentId(value: string): value is ContactIntentId {
  return (CONTACT_INTENT_IDS as readonly string[]).includes(value);
}

/** Resolve the first valid intent from URLSearchParams, preferring `intent`. */
export function resolveContactIntent(params: {
  get(name: string): string | null;
}): ContactIntent | null {
  const raw = params.get("intent");
  if (raw && isContactIntentId(raw)) return CONTACT_INTENTS[raw];

  for (const [key, id] of LEGACY_INTENT_PARAMS) {
    if (params.get(key) !== null) return CONTACT_INTENTS[id];
  }
  return null;
}

export function parseContactIntentFromSearch(
  search: string,
): ContactIntent | null {
  return resolveContactIntent(
    new URLSearchParams(search.startsWith("?") ? search.slice(1) : search),
  );
}

/**
 * Payload helper used by the contact form submit: carries the intent id into
 * the existing POST body without adding a visible form field.
 */
export function buildContactSubmission<T extends Record<string, unknown>>(
  data: T,
  metaEventId: string,
  search: string,
): T & { meta_event_id: string; intent?: ContactIntentId } {
  const intent = parseContactIntentFromSearch(search);
  return {
    ...data,
    ...(intent ? { intent: intent.id } : {}),
    meta_event_id: metaEventId,
  };
}
