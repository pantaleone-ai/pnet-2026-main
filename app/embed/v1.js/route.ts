import { getEmbedLoader } from "@/lib/embed-loader";

export const dynamic = "force-static";
export const runtime = "nodejs";

/**
 * Versioned loader path (cache-busting by version segment). Long-lived
 * edge cache — bump the path for breaking loader changes.
 */
export async function GET() {
  return new Response(getEmbedLoader(), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
