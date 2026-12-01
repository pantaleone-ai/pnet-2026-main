import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import HEAD from "@/config/seo/head";
import { CHAT_PLANS } from "@/config/plans";
import { siteConfig } from "@/config/site";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import type { HeadType } from "@/types";
import type { Metadata } from "next";
import {
  BookOpen,
  Globe,
  Link2,
  MessageSquareIcon,
  Rocket,
  ShieldCheck,
  ShieldCheckIcon,
  SlidersHorizontal,
  UserPlus,
  UsersIcon,
  ZapIcon,
} from "lucide-react";
import PricingSection from "./PricingSection";
import UrlCaptureForm from "./UrlCaptureForm";
import HeroDemo from "./HeroDemo";
import Link from "next/link";

export const dynamic = "force-static";

const PAGE = "CustomBusinessChatbot";
const page = HEAD.find((p: HeadType) => p.page === PAGE) as HeadType;

export const metadata: Metadata = getPageMetadata(
  page,
  "/custom-business-chatbot.md",
);

const STEPS = [
  {
    title: "Connect your website",
    text: "Enter your URL. We read your public pages — services, pricing, FAQs, policies — and turn them into a knowledge base. You choose which pages the assistant may answer from.",
  },
  {
    title: "Shape the assistant",
    text: "Set its name, welcome message, and tone. Add the questions visitors ask most, plus the answers only you can give. Test it against your own site before it goes live.",
  },
  {
    title: "Publish and embed",
    text: "Get a hosted chat page plus a small snippet for your site. Visitors get answers in seconds; you get the conversation history and captured leads.",
  },
];

const STEP_ICONS = [Globe, SlidersHorizontal, Rocket];

const HERO_HIGHLIGHTS = [
  { label: "Answers from your website", icon: ZapIcon },
  { label: "Cites its sources", icon: ShieldCheckIcon },
  { label: "Captures qualified leads", icon: UsersIcon },
];

const DIFFERENTIATORS = [
  {
    title: "Your business knowledge",
    text: "Answers are grounded in the website pages and knowledge sources you select — nothing else.",
  },
  {
    title: "Answers with sources",
    text: "Visitors can see exactly which page each answer came from.",
  },
  {
    title: "Controlled responses",
    text: "When your content does not cover a question, the assistant says so instead of inventing an answer.",
  },
  {
    title: "Lead capture",
    text: "Buying-intent conversations turn into contact details stored with the full conversation.",
  },
];

const DIFFERENTIATOR_ICONS = [BookOpen, Link2, ShieldCheck, UserPlus];

const EXAMPLE_QAS = [
  {
    q: "Do you take walk-ins on Saturdays?",
    a: "It answers from your hours page — including the Saturday exception you posted in March — and cites the page it used.",
  },
  {
    q: "What is your return window for sale items?",
    a: "It quotes your returns policy verbatim for the sale-item clause instead of guessing the standard window.",
  },
  {
    q: "Can you handle a 200-guest wedding?",
    a: "It pulls capacity and catering details from your services pages, then offers to take the inquiry as a lead.",
  },
  {
    q: "Do you offer same-day delivery?",
    a: "When your pages do not cover it, it says so plainly and offers to connect the visitor with you — no confident fabrication.",
  },
];

type FaqGroup =
  | "Getting started"
  | "Usage and pricing"
  | "Data and capabilities";

const FAQS: { q: string; a: string; group: FaqGroup }[] = [
  {
    q: "How long does setup take?",
    a: "Connecting a website takes minutes. Most of the time goes to reviewing which pages the assistant may use and adding the handful of answers only you know. Small sites typically publish the same day.",
    group: "Getting started",
  },
  {
    q: "What happens when my website changes?",
    a: "Knowledge sources re-index on a schedule. Update a page on your site and the assistant picks it up without you touching the chatbot.",
    group: "Getting started",
  },
  {
    q: "When does billing start?",
    a: "Setting up and testing your assistant is free and needs no credit card. You choose a plan at checkout before publishing; billing starts when your subscription becomes active, and your monthly AI replies reset from then. Until you publish, visitors see nothing and nothing is charged.",
    group: "Getting started",
  },
  {
    q: "What is an AI reply?",
    a: "One completed, visitor-facing response from your assistant. A visitor message alone does not count, and neither does opening the widget. Each additional AI response counts as one. Failed requests and our internal testing never count. Included replies are pooled across all assistants on your plan and reset every month — unused replies do not roll over.",
    group: "Usage and pricing",
  },
  {
    q: "What happens if I reach my monthly AI reply limit?",
    a: "Your workspace shows usage as it grows, and we email you at 80% and 100%. We never charge overages silently. At the limit you upgrade to a higher plan to keep answering; until then visitors see a clear message instead of an error, and every lead already captured stays in your inbox.",
    group: "Usage and pricing",
  },
  {
    q: "How does annual billing save money?",
    a: "Annual plans cost 10 times the monthly price, so two months are free. Starter is $290 instead of $348, Growth $790 instead of $948, Pro $1,990 instead of $2,388, and Agency $4,990 instead of $5,988. Prices are in USD.",
    group: "Usage and pricing",
  },
  {
    q: "Can it capture leads, not just answer questions?",
    a: "Yes — on every plan. Each assistant can be set to never ask, to ask when the conversation looks like buying intent, or to always offer. When a visitor shares details, they are stored with the conversation for you to follow up.",
    group: "Data and capabilities",
  },
  {
    q: "Does my business data leak into other customers' chatbots?",
    a: "No. Every chatbot retrieves only from its own knowledge sources — your pages are filtered by your workspace at query time, and automated isolation tests verify cross-customer reads are impossible. Your content is never used to train shared models.",
    group: "Data and capabilities",
  },
];

const FAQ_GROUPS: FaqGroup[] = [
  "Getting started",
  "Usage and pricing",
  "Data and capabilities",
];

const COMPARISON_ROWS: {
  label: string;
  values: [string, string, string, string];
}[] = [
  { label: "Monthly price", values: ["$29", "$79", "$199", "$499"] },
  {
    label: "AI replies / month (pooled)",
    values: ["1,000", "4,000", "12,000", "40,000"],
  },
  { label: "Assistants", values: ["1", "3", "10", "25"] },
  { label: "Websites / domains", values: ["1", "3", "10", "25"] },
  {
    label: "Indexed pages per assistant",
    values: ["100", "500", "2,000", "2,000"],
  },
  { label: "Knowledge sources per assistant", values: ["5", "10", "25", "25"] },
  { label: "Team members", values: ["1", "3", "10", "10"] },
  {
    label: "Conversation history",
    values: ["30 days", "90 days", "1 year", "1 year"],
  },
  {
    label: "Lead capture",
    values: ["Basic", "Lead inbox + search", "Advanced", "Advanced"],
  },
  { label: "Analytics", values: ["—", "Standard", "Advanced", "Advanced"] },
  { label: "Embed + hosted page", values: ["Yes", "Yes", "Yes", "Yes"] },
  {
    label: "Branding",
    values: [
      "Pantaleone branding",
      "Pantaleone branding",
      "Branding controls",
      "Contact us",
    ],
  },
  {
    label: "Support",
    values: ["Email", "Priority email", "Priority", "Priority"],
  },
];

function getServiceJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Custom business chatbot",
    provider: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    areaServed: "US",
    description: page.description,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Business chatbot plans",
      itemListElement: CHAT_PLANS.map((tier) => ({
        "@type": "Offer",
        name: tier.name,
        price: tier.monthlyPrice,
        priceCurrency: "USD",
        description: tier.positioning,
      })),
    },
  };
}

function getFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

function getBreadcrumbJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
      {
        "@type": "ListItem",
        position: 2,
        name: "Custom business chatbot",
        item: `${siteConfig.url}/custom-business-chatbot`,
      },
    ],
  };
}

export default function CustomBusinessChatbotPage() {
  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(getServiceJsonLd()) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(getFaqJsonLd()) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd()),
        }}
      />
      <link
        rel="alternate"
        type="text/markdown"
        href="/custom-business-chatbot.md"
      />
      <link rel="describedby" href="/llms.txt" />
      <main className="mx-auto flex flex-col">
        <section
          aria-labelledby="chatbot-hero-heading"
          className="mx-auto grid w-full max-w-5xl items-center gap-10 px-6 py-10 md:grid-cols-2 md:py-16"
        >
          <div className="flex min-w-0 flex-col">
            <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <MessageSquareIcon className="size-3.5" aria-hidden="true" />
              Business AI
            </p>
            <h1
              id="chatbot-hero-heading"
              className="mt-4 text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl"
            >
              A chatbot that
              <br />
              knows your business.
            </h1>
            <p className="mt-4 max-w-md text-lg/8 text-muted-foreground">
              Turn your website into an AI assistant that answers customer
              questions, cites its sources, and captures leads.
            </p>
            <div className="mt-6">
              <UrlCaptureForm id="hero-website-url" />
            </div>
            <hr className="my-8 border-border" />
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:divide-x sm:divide-border">
              {HERO_HIGHLIGHTS.map((h) => (
                <li
                  key={h.label}
                  className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2 sm:px-4 sm:first:pl-0 sm:last:pr-0"
                >
                  <h.icon className="size-5 shrink-0" aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground sm:[text-wrap:balance]">
                    {h.label}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <HeroDemo />
          </div>
        </section>

        <SeparatorHorizontal short={true} />

        <div className="mx-auto grid max-w-5xl gap-6 px-6 pb-16 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const Icon = STEP_ICONS[i] ?? Globe;
            return (
              <div
                key={step.title}
                className="flex flex-col rounded-lg border border-border p-6"
              >
                <Icon
                  className="size-5 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-medium text-muted-foreground">
                  Step {i + 1}
                </p>
                <h2 className="mt-1 text-xl font-semibold">{step.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {step.text}
                </p>
              </div>
            );
          })}
        </div>

        <SeparatorHorizontal short={true} />

        <div className="mx-auto max-w-5xl px-6 pb-16">
          <h2 className="text-2xl font-semibold text-center mb-2">
            Built around your business, not generic AI
          </h2>
          <p className="text-center text-muted-foreground mb-8">
            Four properties every assistant ships with, on every plan.
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {DIFFERENTIATORS.map((d, i) => {
              const Icon = DIFFERENTIATOR_ICONS[i] ?? BookOpen;
              return (
                <div
                  key={d.title}
                  className="flex gap-3 rounded-lg border border-border p-4"
                >
                  <Icon
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-medium">{d.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {d.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <SeparatorHorizontal short={true} />

        <div className="prose dark:prose-invert mx-auto max-w-3xl px-6 py-8">
          <h2 className="text-2xl font-semibold mb-4">What visitors get</h2>
          <ul className="list-disc pl-6 space-y-2 mb-8">
            <li>Answers drawn from your pages, not generic AI guesses</li>
            <li>Every answer cites the page it came from</li>
            <li>
              “I don’t know” instead of a confident fabrication when your site
              has no answer
            </li>
            <li>Handoff to you as a lead the moment they are ready to talk</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4">What it sounds like</h2>
          <p className="mb-4">
            Illustrative examples — your assistant answers from <em>your</em>{" "}
            pages, in your voice. Try the live demo above for the real
            interaction.
          </p>
          <div className="space-y-4 mb-8 not-prose">
            {EXAMPLE_QAS.map((ex) => (
              <div key={ex.q} className="rounded-lg border border-border p-4">
                <p className="font-medium">{ex.q}</p>
                <p className="mt-2 text-sm text-muted-foreground">{ex.a}</p>
              </div>
            ))}
          </div>
        </div>

        <SeparatorHorizontal short={true} />

        <div className="mx-auto max-w-6xl px-6 pb-16">
          <h2 className="text-2xl font-semibold text-center mb-2">
            Plans priced by answers, not seats
          </h2>
          <p className="text-center text-muted-foreground mb-8">
            Every plan includes unlimited visitor questions — you pay for the AI
            replies your assistants send. Annual billing costs 10× monthly: two
            months free. Setting up and testing is free on every plan.
          </p>
          <PricingSection />
        </div>

        <SeparatorHorizontal short={true} />

        <div className="mx-auto max-w-5xl px-6 pb-16">
          <h2 className="text-2xl font-semibold text-center mb-2">
            Compare plans
          </h2>
          <p className="text-center text-muted-foreground mb-8">
            The full picture, in one table.
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">
                Feature comparison across Starter, Growth, Pro, and Agency plans
              </caption>
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th
                    scope="col"
                    className="sticky left-0 bg-muted text-left font-medium p-3"
                  >
                    <span className="sr-only">Feature</span>
                  </th>
                  {CHAT_PLANS.map((tier) => (
                    <th
                      key={tier.id}
                      scope="col"
                      className="text-left font-semibold p-3"
                    >
                      {tier.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-border last:border-0"
                  >
                    <th
                      scope="row"
                      className="sticky left-0 bg-background text-left font-medium p-3"
                    >
                      {row.label}
                    </th>
                    {row.values.map((value, i) => (
                      <td
                        key={`${row.label}-${i}`}
                        className="p-3 text-muted-foreground"
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <SeparatorHorizontal short={true} />

        <div className="prose dark:prose-invert mx-auto max-w-3xl px-6 py-8">
          <h2 className="text-2xl font-semibold mb-4" id="usage">
            What is an AI reply?
          </h2>
          <p className="mb-4">
            An AI reply is one completed, visitor-facing response from your
            assistant. That is the only thing that counts against your plan:
          </p>
          <ul className="list-disc pl-6 space-y-2 mb-8">
            <li>A visitor message alone does not count.</li>
            <li>
              A completed AI response counts as one; each additional AI response
              counts as one more.
            </li>
            <li>Opening the widget does not count.</li>
            <li>Failed requests and our internal testing do not count.</li>
            <li>
              Included replies are pooled across all assistants on your plan and
              reset every month. Unused replies do not roll over.
            </li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4">No surprise bills</h2>
          <p className="mb-4">
            Your workspace shows usage as it grows, and we email you when you
            reach 80% and 100% of your monthly replies. We never charge overages
            silently: at the limit you upgrade to a higher plan to keep
            answering. Until then, visitors see a clear message instead of an
            error, and every lead already captured stays in your inbox.
          </p>
        </div>

        <SeparatorHorizontal short={true} />

        <div
          id="usage-faq"
          className="mx-auto max-w-3xl px-6 py-8 scroll-mt-16"
        >
          <h2 className="text-2xl font-semibold mb-6">
            Frequently asked questions
          </h2>
          <div className="flex flex-col gap-8">
            {FAQ_GROUPS.map((group) => (
              <section key={group} aria-label={group}>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">
                  {group}
                </h3>
                <div className="space-y-4">
                  {FAQS.filter((f) => f.group === group).map((f) => (
                    <details
                      key={f.q}
                      className="border border-border rounded-lg p-4"
                    >
                      <summary className="font-medium cursor-pointer">
                        {f.q}
                      </summary>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {f.a}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-8">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">
              Keep reading
            </h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/blog/introducing-business-chatbot"
                  className="text-sm underline underline-offset-4"
                >
                  Introducing the Pantaleone Business Chatbot
                </Link>
              </li>
              <li>
                <Link
                  href="/blog/add-ai-chatbot-business-website"
                  className="text-sm underline underline-offset-4"
                >
                  How to add an AI chatbot to your business website
                </Link>
              </li>
              <li>
                <Link
                  href="/blog/ai-chatbot-vs-live-chat"
                  className="text-sm underline underline-offset-4"
                >
                  AI chatbot vs. traditional live chat
                </Link>
              </li>
              <li>
                <Link
                  href="/apps"
                  className="text-sm underline underline-offset-4"
                >
                  More software built by Pantaleone
                </Link>
              </li>
            </ul>
          </div>

          <div className="mt-8 p-6 bg-muted rounded-lg">
            <p className="text-center mb-4">
              <strong>See what your website can answer</strong>
            </p>
            <p className="text-center text-muted-foreground mb-4">
              Enter your website — your site becomes the demo. Free to set up;
              pay only when you publish.
            </p>
            <div className="flex justify-center">
              <UrlCaptureForm
                id="final-website-url"
                buttonLabel="Build my assistant"
              />
            </div>
          </div>
        </div>
      </main>
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
