import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

const content = `# B2B AI Chatbot (Custom Business Chatbot)

> Canonical URL: ${CANONICAL_ORIGIN}/custom-business-chatbot
> Summary: B2B AI chatbot trained on your website content. Answers customer questions with source citations, captures leads, and embeds on any site. Free to set up and test; paid plans start at $29/mo after a 3-day free trial.

## What it does

- Answers visitor questions from your indexed website pages, not generic AI guesses
- Every answer cites the page it came from
- Says it does not know instead of fabricating when content has no answer
- Asks visitors for contact details when an answer needs a human; everything kept on record with the conversation

## How it works

1. Enter your website URL; public pages are indexed into a knowledge base you control
2. Configure the assistant: name, welcome message, tone, suggested questions, lead capture
3. Test responses against your own content (testing is free and unmetered)
4. Publish to a hosted page, embed the widget with one script tag, verify installation from the dashboard

## Plans

Starter $29/mo, Growth $79/mo, Pro $199/mo, Agency $499/mo. AI replies pooled monthly per workspace. Annual billing is 10x monthly (two months free). Every plan starts with a 3-day free trial; card required at checkout, cancel before day 3 and pay nothing. Publishing requires an active subscription plus at least one ready knowledge source.

## Data isolation

Each chatbot retrieves only from its own knowledge sources, filtered by workspace at query time. Vectors carry workspace IDs; cross-customer reads are blocked by construction and verified by automated isolation tests. Content is never used to train shared models.

## Related

- Apps: ${CANONICAL_ORIGIN}/apps
- AI CMS Migrator: ${CANONICAL_ORIGIN}/tools/cms-migration
- Services (custom AI builds): ${CANONICAL_ORIGIN}/services
- B2B AI work for teams: ${CANONICAL_ORIGIN}/b2b
- Chatbot vs live chat: ${CANONICAL_ORIGIN}/blog/ai-chatbot-vs-live-chat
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
