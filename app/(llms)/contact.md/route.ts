import { CANONICAL_ORIGIN } from "@/lib/seo/ai-discovery";

const content = `# Contact

> Canonical URL: ${CANONICAL_ORIGIN}/contact
> Summary: Discuss a business problem, start a Workflow Assessment, or ask about implementation and ongoing engineering. Replies within two business days.

- General inquiries: ${CANONICAL_ORIGIN}/contact
- Business problem working session: ${CANONICAL_ORIGIN}/contact?intent=business-problem
- Workflow Assessment intake: ${CANONICAL_ORIGIN}/contact?intent=assessment
- Engineering & Implementation: ${CANONICAL_ORIGIN}/contact?intent=implementation
- Ongoing AI Engineering: ${CANONICAL_ORIGIN}/contact?intent=ongoing-engineering
- B2B team engagement: ${CANONICAL_ORIGIN}/contact?intent=b2b

Legacy query flags (book, assessment, implementation, enterprise, b2b) remain supported.
Pricing is canonical at ${CANONICAL_ORIGIN}/services.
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
