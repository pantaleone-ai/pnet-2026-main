import { getAiSnippets } from "@/features/ai-snippets/data/aiSnippetSource";
import { buildAiSnippetsFeed } from "@/features/ai-snippets/lib/discovery";

export const dynamic = "force-static";

export async function GET() {
  return new Response(buildAiSnippetsFeed(getAiSnippets()), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000",
      "Vercel-CDN-Cache-Control":
        "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
    },
  });
}
