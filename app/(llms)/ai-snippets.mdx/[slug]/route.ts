import { notFound } from "next/navigation";

import {
  getAiSnippetBySlug,
  getAiSnippets,
} from "@/features/ai-snippets/data/aiSnippetSource";
import { getAiSnippetLLMText } from "@/features/ai-snippets/lib/get-llm-text";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return getAiSnippets().map((snippet) => ({ slug: snippet.slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const snippet = getAiSnippetBySlug(slug);
  if (!snippet) notFound();

  return new Response(await getAiSnippetLLMText(snippet), {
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
