export interface Capability {
  id: string;
  index: string;
  name: string;
  summary: string;
  problem: string;
  example: string;
  exampleLabel: string;
  productionNote?: string;
  resource: { label: string; href: string };
  contact: { label: string; href: string };
}

export const CAPABILITIES: Capability[] = [
  {
    id: "ai-agents",
    index: "01",
    name: "AI Agents",
    summary:
      "Systems that research, reason, make decisions within defined boundaries, use tools, and complete multi-step work.",
    problem:
      "Work that needs judgment across several steps and systems, not another chat window.",
    exampleLabel: "Implementation pattern",
    example:
      "A qualification agent that researches an inbound account, checks the CRM, and drafts next steps for human review.",
    productionNote:
      "Production agents need orchestration, scoped tool permissions, evaluation, observability, exception handling, and human approval where it matters.",
    resource: {
      label: "Explore agent blueprints",
      href: "/ai-blueprints",
    },
    contact: {
      label: "Discuss an agent build",
      href: "/contact?intent=ai-agent",
    },
  },
  {
    id: "workflow-automation",
    index: "02",
    name: "Intelligent Workflow Automation",
    summary:
      "Replace repetitive, fragmented business processes with connected workflows.",
    problem:
      "Copy-paste, triage, document intake, and reporting work that consumes hours every week.",
    exampleLabel: "Working blueprint",
    example:
      "Support email filed as deduplicated GitHub issues with routing labels and an audit trail.",
    resource: {
      label: "See Inbound Email Triage",
      href: "/ai-blueprints/mixphd-inbound-triage",
    },
    contact: {
      label: "Discuss workflow automation",
      href: "/contact?intent=workflow-automation",
    },
  },
  {
    id: "enterprise-integration",
    index: "03",
    name: "Enterprise AI Integration",
    summary: "Connect AI capabilities to the systems businesses already use.",
    problem:
      "AI that cannot read from or write to the CRM, helpdesk, or document store stays a demo.",
    exampleLabel: "Working blueprint",
    example:
      "A meeting transcript turned into Jira stories and tasks through a local model, Google Drive, and Jira.",
    resource: {
      label: "See Meeting Transcript Analyzer",
      href: "/ai-blueprints/meeting-transcript-analyzer",
    },
    contact: {
      label: "Discuss an integration",
      href: "/contact?intent=enterprise-integration",
    },
  },
  {
    id: "custom-software",
    index: "04",
    name: "Custom AI Software",
    summary: "Build software when existing products cannot solve the problem.",
    problem:
      "An operating process that needs its own interface, data model, and workflow.",
    exampleLabel: "Live product",
    example:
      "A website assistant that answers from the site’s own pages, cites its sources, and captures leads.",
    resource: {
      label: "Explore Business Chatbot",
      href: "/custom-business-chatbot",
    },
    contact: {
      label: "Discuss custom software",
      href: "/contact?intent=custom-software",
    },
  },
];

export interface WorkExample {
  id: string;
  kind: string;
  origin: string;
  name: string;
  engineered: string;
  challenge: string;
  demonstrates: string;
  image?: { src: string; alt: string };
  diagram?: string;
  link: { label: string; href: string; external?: boolean };
}

export const WORK_EXAMPLES: WorkExample[] = [
  {
    id: "aiceo",
    kind: "Live product",
    origin: "aiceo.io",
    name: "AICEO",
    engineered:
      "An AI executive platform for teams: retrieval over operating documents with cited answers, deployed behind authentication.",
    challenge:
      "Teams need answers from operating docs and runbooks, not another generic chatbot.",
    demonstrates:
      "RAG over runbooks, source citations, and a production web application.",
    image: {
      src: "https://img.pantaleone.net/aiceo-hero.avif",
      alt: "AICEO AI platform preview",
    },
    link: {
      label: "Explore AICEO",
      href: "https://aiceo.io",
      external: true,
    },
  },
  {
    id: "ai-capture-lab",
    kind: "Live product",
    origin: "aicapturelab.com",
    name: "AI Capture Lab",
    engineered: "A virtual product photography studio.",
    challenge:
      "Product imagery has to be consistent and reviewable without repeating manual studio work.",
    demonstrates:
      "A generation pipeline with logged runs, retries, and human review points.",
    image: {
      src: "https://img.pantaleone.net/aicapturelab-hero.avif",
      alt: "AI Capture Lab virtual product photography preview",
    },
    link: {
      label: "Explore AI Capture Lab",
      href: "https://www.aicapturelab.com",
      external: true,
    },
  },
  {
    id: "business-chatbot",
    kind: "Live product",
    origin: "pantaleone.net",
    name: "Business Chatbot",
    engineered:
      "A self-service AI assistant trained on a business website: cited answers, lead capture, a hosted page, and an embed snippet.",
    challenge:
      "Visitors ask questions the website already answers; generic widgets cannot point back to the source.",
    demonstrates:
      "Website ingestion, grounded retrieval with sources, an embeddable widget, and subscription billing.",
    image: {
      src: "/images/projects/business-chatbot/business-chatbot-hero.avif",
      alt: "Pantaleone business chatbot conversation on a phone, with a welcome message and suggested service and product prompts",
    },
    link: {
      label: "Explore Business Chatbot",
      href: "/custom-business-chatbot",
    },
  },
  {
    id: "inbound-email-triage",
    kind: "Open technical blueprint",
    origin: "Inbound Email Triage",
    name: "Inbound Email Triage",
    engineered:
      "An n8n workflow that files support mail as queued GitHub issues with dedupe keys and routing labels.",
    challenge:
      "A shared support inbox mixes requests and duplicates the same item into separate threads.",
    demonstrates:
      "Event-driven Gmail and GitHub integration with deduplication and deterministic routing.",
    diagram: "Gmail → dedupe key → GitHub issue + label",
    link: {
      label: "Read the blueprint",
      href: "/ai-blueprints/mixphd-inbound-triage",
    },
  },
];

export interface ProcessStep {
  index: string;
  name: string;
  description: string;
  output: string;
}

export const PROCESS_STEPS: ProcessStep[] = [
  {
    index: "01",
    name: "Discover",
    description:
      "Understand the business problem, existing process, systems, constraints, and economics. Decide whether AI is appropriate; sometimes conventional software or deterministic automation is the better answer.",
    output: "Problem statement, process map, baseline measure.",
  },
  {
    index: "02",
    name: "Design",
    description:
      "Define the solution architecture, data requirements, integrations, agent boundaries, security, evaluation criteria, and success measures.",
    output: "Architecture note, integration list, acceptance criteria.",
  },
  {
    index: "03",
    name: "Engineer",
    description:
      "Build the working system, integrate it with your environment, test it against real scenarios, and establish monitoring and exception handling.",
    output: "Working system, evaluation results, runbook.",
  },
  {
    index: "04",
    name: "Deploy & Improve",
    description:
      "Deploy, document, hand over, monitor performance, and identify the next opportunity.",
    output: "Deployed system, handover pack, monitored runs.",
  },
];

export interface Engagement {
  id: string;
  index: string;
  name: string;
  price: string;
  priceAmount?: number;
  period: string;
  bestFor: string;
  badge?: string;
  description: string;
  scope: string[];
  cta: { label: string; href: string };
  featured?: boolean;
}

export const ENGAGEMENTS: Engagement[] = [
  {
    id: "assessment",
    index: "01",
    name: "Workflow Assessment",
    price: "$2,500",
    priceAmount: 2500,
    period: "one-time",
    bestFor: "When the problem or opportunity is not yet defined.",
    badge: "Recommended starting point",
    description:
      "Two weeks on one process. You get the time cost of each manual step and a ranked build list.",
    scope: [
      "One process mapped end to end",
      "Time cost per manual step",
      "Ranked list of automatable opportunities",
      "Build-versus-skip recommendation",
      "90-minute findings walkthrough",
    ],
    cta: {
      label: "Start with an assessment",
      href: "/contact?intent=assessment",
    },
    featured: true,
  },
  {
    id: "implementation",
    index: "02",
    name: "Engineering & Implementation",
    price: "$8,500",
    priceAmount: 8500,
    period: "per month",
    bestFor: "When a defined opportunity needs a working system.",
    description:
      "A monthly engagement to build and integrate the selected workflow, review progress weekly, and document the handoff.",
    scope: [
      "Implementation of the selected workflow",
      "Integration with existing business systems",
      "Logging, retries, exception handling, and a kill switch",
      "Weekly 30-minute review",
      "Documented handoff",
      "30-day fix window after handoff",
    ],
    cta: {
      label: "Discuss an implementation",
      href: "/contact?intent=implementation",
    },
  },
  {
    id: "ongoing",
    index: "03",
    name: "Ongoing AI Engineering",
    price: "Custom",
    period: "per quarter",
    bestFor: "When multiple opportunities need continuing engineering.",
    description:
      "For teams with a queue of workflows. We work it down, one system at a time.",
    scope: [
      "Named engineer (Matt)",
      "One active build at a time",
      "Shared backlog, re-ranked monthly",
      "Two team working sessions per build",
      "Runbook per system",
      "Email support on business days",
    ],
    cta: {
      label: "Discuss ongoing engineering",
      href: "/contact?intent=ongoing-engineering",
    },
  },
];

export interface Standard {
  title: string;
  description: string;
}

export const STANDARDS: Standard[] = [
  {
    title: "Human oversight",
    description:
      "High-impact actions can require human approval. Agents operate within defined boundaries and scoped tool permissions.",
  },
  {
    title: "Logging and observability",
    description:
      "Every automated run writes a log you can read without us, so failures and drift stay visible.",
  },
  {
    title: "Testing and evaluation",
    description:
      "Systems are tested against real scenarios and agreed acceptance criteria before handover.",
  },
  {
    title: "Security and permissions",
    description:
      "Credentials stay in your vault. Tool and data access is limited to what the workflow actually needs.",
  },
  {
    title: "Data handling",
    description:
      "Each design states which data the system reads, where it lives, and how long it is retained.",
  },
  {
    title: "Error handling and recovery",
    description:
      "Retries, exception handling, escalation paths, and a kill switch ship with every build.",
  },
  {
    title: "Documentation and ownership",
    description:
      "Repo, workflow definitions, credentials map, and runbook are handed over and yours to keep.",
  },
  {
    title: "Deployment and monitoring",
    description:
      "Systems deploy into your environment, are monitored after launch, and include a 30-day fix window.",
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const SERVICES_FAQS: FaqItem[] = [
  {
    question: "What types of business problems are appropriate for AI?",
    answer:
      "Work that repeats weekly, has clear inputs and outputs, costs meaningful manual time, runs inside tools with APIs, and has a person who can confirm the correct outcome. Common examples are document intake, research and qualification, support triage, reporting, reconciliation, and internal knowledge lookup.",
  },
  {
    question: "Do you work with existing systems and software?",
    answer:
      "Yes. Builds connect to the systems you already pay for — CRM, helpdesk, warehouse, document stores, and other tools with APIs. The goal is to fit your stack, not replace it.",
  },
  {
    question: "Do we need an assessment before implementation?",
    answer:
      "No. The Workflow Assessment is the recommended starting point when the problem or scope is still unclear. If the opportunity is already defined and you know what should be built, implementation can be discussed directly.",
  },
  {
    question: "What happens if AI isn’t the right solution?",
    answer:
      "The assessment includes a build-versus-skip recommendation. If AI or automation is not justified, you keep the ranked list with time costs and no build is proposed.",
  },
  {
    question: "Who owns the software and intellectual property?",
    answer:
      "You own the delivered system and its artifacts: the repo, workflow definitions, credentials map, and runbook. Credentials stay in your vault. Specific IP terms are confirmed in the engagement agreement.",
  },
  {
    question: "How do you handle security and sensitive business data?",
    answer:
      "Credentials stay in your vault, tool permissions are scoped to the workflow, and automated runs are logged. The design step defines which data the system reads, where it lives, and how long it is retained.",
  },
  {
    question: "Who actually performs the engineering?",
    answer:
      "Matt Pantaleone leads the work: scoping, architecture, implementation, and handoff. You work directly with the engineer building the system.",
  },
  {
    question: "How long do engagements typically take?",
    answer:
      "The Workflow Assessment runs for two weeks. Implementation duration is set after scoping because it depends on the number of integrations, data access, and exception paths; we do not quote a fixed delivery timeline before that.",
  },
  {
    question: "Can you support systems after deployment?",
    answer:
      "Yes. Every build includes a documented handoff and a 30-day fix window. Ongoing AI Engineering is a custom, per-quarter arrangement for teams that need a shared backlog, runbooks, and business-day support across multiple systems.",
  },
];
