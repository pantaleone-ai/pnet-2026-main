import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const APEX_HOST = "pantaleone.net";
const CANONICAL_HOST = "www.pantaleone.net";

/**
 * First path segments with no equivalent live page. These are dead legacy
 * photo-blog / directory URLs (old `/p/*`, `/tag/*` etc.).
 * They return 410 Gone instead of a soft-404 301 to the homepage so Google
 * drops them instead of reporting them as "Page with redirect" forever.
 *
 * NOTE: `/nft-art/*` is NOT here — it 301s to https://www.synthetic.pics
 * (edge Single Redirect + middleware backstop, GA-tagged) because it has
 * a true new home on that domain.
 */
const GONE_SEGMENTS = new Set([
  "p",
  "tag",
  "product",
  "digital-asset-nft-tag",
  "buy-nfts-and-custom-artwork",
]);

function isGonePath(pathname: string): boolean {
  const firstSegment = pathname.split("/").filter(Boolean)[0] ?? "";
  return GONE_SEGMENTS.has(firstSegment);
}

/**
 * External legacy home for the retired `/nft-art/*` section.
 * Permanent cross-domain move (SEO: 301) to the new gallery domain, with
 * GA UTM so this traffic is filterable in GA4:
 *   utm_source=pantaleone.net&utm_medium=redirect&utm_campaign=nft-art-legacy
 *
 * NOTE (CF-verified 2026-11-25): Single Redirect `preserve_query_string=true`
 * DISCARDS any query on the target URL — even when the request has no query.
 * So the edge rule uses preserve=false with the UTM baked into the static
 * target (legacy `?add-to-cart=2614` etc. is intentionally dropped — it is
 * WooCommerce noise meaningless on synthetic.pics). This backstop matches:
 * UTM only, no original-query merge.
 */
const NFT_ART_REDIRECT_BASE = "https://www.synthetic.pics/";
const NFT_ART_UTM: Record<string, string> = {
  utm_source: "pantaleone.net",
  utm_medium: "redirect",
  utm_campaign: "nft-art-legacy",
};

function isNftArtPath(pathname: string): boolean {
  return (
    pathname === "/nft-art" ||
    pathname === "/nft-art/" ||
    pathname.startsWith("/nft-art/")
  );
}

function getNftArtDestination(): URL {
  const url = new URL(NFT_ART_REDIRECT_BASE);
  for (const [k, v] of Object.entries(NFT_ART_UTM)) {
    url.searchParams.set(k, v);
  }
  return url;
}

/**
 * Removed blog posts that have a closest live equivalent. The posts were
 * deleted 2026-09-18; 301 preserves any external links instead of serving
 * a 404 from the static [slug] route.
 */
const REMOVED_BLOG_DESTINATIONS: Record<string, string> = {
  "/blog/ai-agency-client-acquisition": "/services",
  "/blog/ai-agency-pricing-models-2026": "/services",
  "/blog/ai-agent-vs-traditional-automation": "/blog/ai-agent-workflows",
};

const RENAMED_SNIPPET_DESTINATIONS: Record<string, string> = {
  "/ai-snippets/upsert-a-record-in-ai-engineering":
    "/ai-snippets/meta-muse-video-2-is-a-gamechanger",
};

/**
 * Legacy paths that DO have a true equivalent. Returns the destination
 * pathname, or null when the path is not a legacy redirect.
 *
 * NOTE: production serves /blog/post/*, /shop/apps/*, the removed blog
 * slugs, and imgsquash.pantaleone.net root at the Cloudflare edge first
 * (Single Redirect, scripts/cf-redirect-rules.sh — zero origin hit). This
 * function is the backstop for localhost, preview deployments, and any CF
 * bypass — keep it in sync with that rule. /admin and /agent are handled
 * here only: the Free zone is at the 10 Single Redirect rule limit and
 * those paths are low-volume.
 */
function getLegacyDestination(pathname: string): string | null {
  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  if (normalized === "/grid" || normalized === "/sets") return "/shop";
  if (normalized === "/feed") return "/rss.xml";
  if (
    normalized === "/about" ||
    normalized === "/education" ||
    normalized === "/experience"
  )
    return "/";
  if (normalized === "/admin") return "/login";
  if (normalized === "/agent") return "/chat";
  if (normalized === "/blog/post" || normalized.startsWith("/blog/post/")) {
    return `/blog${normalized.slice("/blog/post".length)}`;
  }
  if (normalized === "/shop/apps" || normalized.startsWith("/shop/apps/")) {
    return `/shop/ai-apps${normalized.slice("/shop/apps".length)}`;
  }
  const removedBlogDestination = REMOVED_BLOG_DESTINATIONS[normalized];
  if (removedBlogDestination) return removedBlogDestination;
  const renamedSnippetDestination = RENAMED_SNIPPET_DESTINATIONS[normalized];
  if (renamedSnippetDestination) return renamedSnippetDestination;
  // Projects consolidation (2026-10-24): /apps is the single canonical
  // portfolio page. No /projects/[slug] detail routes ever existed — only
  // the /projects index — so every legacy path maps to /apps.
  if (normalized === "/projects" || normalized.startsWith("/projects/")) {
    return "/apps";
  }
  return null;
}

/**
 * App Router flight backstop (origin layer). The AUTHORITATIVE origin signal
 * is the `next.config.mjs` flight `has:` blocks (verified: `RSC:1` renders
 * `no-store`/`no-store`, `text/x-component`). This middleware branch is a
 * second backstop for routes no config block matches.
 *
 * NOTE (verified 2026-10, Next 16): edge middleware receives `RSC` /
 * `Next-Router-*` request headers as NULL, so only the `?_rsc=` query
 * branch below ever fires. The header branches are kept for documentation
 * and forward-compat. Cloudflare bypass (`[pnet-2026] bypass dynamic + RSC`
 * rule) remains primary at the outer layer. See scripts/check-cache-headers.sh.
 */
function isFlightRequest(request: NextRequest): boolean {
  if (request.headers.get("rsc") === "1") return true;
  if (request.headers.get("next-router-prefetch") === "1") return true;
  if (request.headers.get("next-router-state-tree") !== null) return true;
  if (request.headers.get("next-router-segment-prefetch") !== null) return true;
  return request.nextUrl.searchParams.has("_rsc");
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
} as const;

/**
 * HTML pages that are safe to edge-cache (public, no per-user content).
 * Feeds/APIs carry their own TTLs (1yr force-static in-route), checkout
 * is per-visitor dynamic, and anything with a file extension is a static
 * or feed asset with its own cache story — middleware must not touch them.
 */
function isPublicHtmlPath(pathname: string): boolean {
  return (
    !pathname.includes(".") &&
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/checkout") &&
    !pathname.startsWith("/feeds/") &&
    !pathname.startsWith("/blog.mdx/")
  );
}

// Public HTML edge TTL (mirrors the next.config.mjs HTML block intent).
// REQUIRED on Cloudflare Workers: OpenNext drops the `public` directive
// (and Vercel-CDN-Cache-Control) from next.config headers(), so without
// this stamp the origin emits bare `s-maxage` and the Cloudflare
// "HTML + feeds respect origin" cache rule never caches — every page view
// executes the worker instead of serving an edge HIT. See issue #351.
const PUBLIC_HTML_HEADERS = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
  "Vercel-CDN-Cache-Control":
    "public, s-maxage=31536000, stale-while-revalidate=31536000",
} as const;

function applyNoStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", NO_STORE_HEADERS["Cache-Control"]);
  response.headers.set(
    "Vercel-CDN-Cache-Control",
    NO_STORE_HEADERS["Vercel-CDN-Cache-Control"],
  );
  return response;
}

const GONE_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Gone</title></head><body><h1>410 Gone</h1><p>This page no longer exists. <a href="https://www.pantaleone.net/">Return to the homepage</a>.</p></body></html>`;

/**
 * Canonical-host enforcement + legacy-URL handling in a single edge hop.
 *
 * The edge (Cloudflare) already 308-redirects apex -> www, but if that
 * rule is ever bypassed or removed, every apex URL would serve a 200 with
 * apex canonicals stripped — a duplicate-host SEO split. Handling legacy
 * paths here (instead of only in `next.config.mjs` redirects) collapses
 * apex + legacy URLs (e.g. `pantaleone.net/grid`) into a single 301 to
 * the canonical target, instead of a two-hop chain
 * (apex -> www -> destination).
 *
 * Only the exact apex host is rewritten. Localhost, preview deployments,
 * and www pass through untouched (except for legacy/gone handling, which
 * applies on every host so behavior is identical everywhere).
 */
export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Retired NFT gallery: permanent move to synthetic.pics (has a true new
  // home, so 301 — not a 410). Edge Single Redirect serves this first;
  // this is the backstop for localhost / preview / CF bypass. Keep in sync
  // with scripts/cf-redirect-rules.sh.
  if (isNftArtPath(pathname)) {
    return NextResponse.redirect(getNftArtDestination(), 301);
  }

  // Dead content with no equivalent: 410 regardless of host. no-store so
  // neither CDN layer pins the Gone body (observed: 404/410 HTML inheriting
  // the 24h HTML block, 2026-10).
  if (isGonePath(pathname)) {
    return new NextResponse(GONE_HTML, {
      status: 410,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
        "Vercel-CDN-Cache-Control": "no-store",
      },
    });
  }

  // Legacy path with a true equivalent: single-hop 301 to the canonical
  // absolute URL (host + path fixed in one redirect).
  const legacyDestination = getLegacyDestination(pathname);
  if (legacyDestination) {
    const url = request.nextUrl.clone();
    url.hostname = CANONICAL_HOST;
    url.protocol = "https:";
    url.pathname = legacyDestination;
    return NextResponse.redirect(url, 301);
  }

  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (host === APEX_HOST) {
    const url = request.nextUrl.clone();
    url.hostname = CANONICAL_HOST;
    url.protocol = "https:";
    return NextResponse.redirect(url, 301);
  }

  const response = NextResponse.next();
  // Flight responses must never be cacheable at origin (CF bypass is
  // primary; this is the Vercel-layer backstop). Plain public HTML gets
  // the edge-cacheable stamp here (not next.config — OpenNext drops
  // `public` from next.config headers on Workers, see PUBLIC_HTML_HEADERS).
  // Feeds/APIs/checkout keep their own TTLs via isPublicHtmlPath.
  if (isFlightRequest(request)) {
    applyNoStore(response);
    response.headers.set("Vary", "RSC");
  } else if (isPublicHtmlPath(pathname)) {
    response.headers.set("Cache-Control", PUBLIC_HTML_HEADERS["Cache-Control"]);
    response.headers.set(
      "Vercel-CDN-Cache-Control",
      PUBLIC_HTML_HEADERS["Vercel-CDN-Cache-Control"],
    );
  }
  return response;
}

// Matcher excludes fingerprinted/static assets so the edge function never
// runs (and never bills Fluid CPU) for cacheable bytes. Dynamic HTML,
// /api/*, /checkout, legacy redirects (/grid, /blog/post/*, /feed) and
// 410 prefixes (/p, /tag, ...) still run — apex->www single-hop 301,
// legacy 301s, and 410 Gone are preserved. RSC/prefetch bypass lives in
// Cloudflare cache rules (never cache flight data); middleware stamps
// no-store on flight responses as the origin/Vercel-layer backstop.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.*|rss.xml|opengraph-image|fonts|images|favicons|files).*)",
  ],
};
