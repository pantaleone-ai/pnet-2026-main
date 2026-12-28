import { createMDX } from "fumadocs-mdx/next";

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // Externalize heavy Node.js libraries so they are required at runtime
  // instead of being bundled (and duplicated) into all 27 serverless
  // route-handler zips. Only packages present in dependencies are listed —
  // sharp / @aws-sdk/client-s3 are not installed, so they are omitted.
  serverExternalPackages: ["stripe", "resend"],
  experimental: {
    // Multi-process SSG parallelism for Vercel 2-core build instances.
    // NOTE: workerThreads is intentionally NOT enabled — the fumadocs MDX
    // plugin injects non-serializable webpack functions into the config,
    // which crashes static-page workers with DataCloneError.
    cpus: 2,
    optimizePackageImports: [
      "lucide-react",
      "@radix-ui/react-*",
      "react-icons",
      "date-fns",
      "@tanstack/react-query",
      "nuqs",
      "motion",
      "embla-carousel",
      "embla-carousel-react",
      "cmdk",
      "sonner",
      "country-flag-icons",
    ],
  },
  // NOTE: legacy-URL redirects (apex->www single-hop 301s, /grid->/shop,
  // /blog/post/*->/blog/*, /feed->/rss.xml) and 410 Gone responses for dead
  // prefixes (/p, /tag, /product, ...) live in middleware.ts, which
  // runs before next.config redirects and collapses host+path fixes into one
  // hop. /nft-art/* is the exception: it 301s cross-domain to synthetic.pics
  // (edge Single Redirect + middleware backstop). Do not re-add redirects
  // here without removing them there first.
  images: {
    // Keep images fully unoptimized (zero Image Optimization requests on
    // Vercel); originals are served directly from the edge/CDN.
    loader: "default",
    unoptimized: true,
  },
  // Brotli/gzip compression for text responses served from the edge.
  compress: true,
  compiler: {
    // Strip console.* (except console.error) from production client bundles.
    removeConsole: true,
  },
  async headers() {
    return [
      {
        // HTML caching split for Cloudflare-proxy safety: Vercel purges its
        // CDN on deploy, and cf-purge-on-deploy.yml purges Cloudflare by
        // tag/file on every main merge, so a short shared-cache TTL buys
        // nothing — it only re-drives origin MISS traffic. Keep Vercel edge
        // long (1yr), keep shared-cache TTL at 24h (86400) so Cloudflare
        // serves HITs between deploys; deploys purge instantly by tag.
        // NOTE: no `immutable` here — only valid for fingerprinted assets.
        source:
          "/((?!api|_next|_vercel|checkout|robots\\.txt|sitemap|favicon\\.ico|opengraph-image|llms\\.txt|llms-full\\.txt|shop\\.md|projects\\.md|index\\.md|services\\.md|b2b\\.md|contact\\.md|blog\\.mdx|ai-snippets\\.md|ai-snippets\\.mdx|ai-snippets/topics/[^/]+/index\\.md|ai-snippets/feed\\.xml|ai-snippets/index\\.json|rss\\.xml).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=86400, stale-while-revalidate=86400",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
        ],
      },
      {
        // Flight-data backstop (probe-verified 2026-10: the Vercel layer was
        // caching `text/x-component` with the 24h HTML TTL above while
        // Cloudflare correctly bypassed). These blocks match the SAME paths
        // as the HTML block but only for flight/prefetch requests, and MUST
        // stay AFTER it (later matching sources override earlier keys).
        // Middleware stamps no-store too, but the headers() layer wins for
        // matched routes — this is the authoritative origin signal. CF
        // bypass rule remains primary at the outer layer.
        source:
          "/((?!api|_next|_vercel|checkout|robots\\.txt|sitemap|favicon\\.ico|opengraph-image|llms\\.txt|llms-full\\.txt|shop\\.md|projects\\.md|index\\.md|services\\.md|b2b\\.md|contact\\.md|blog\\.mdx|ai-snippets\\.md|ai-snippets\\.mdx|ai-snippets/topics/[^/]+/index\\.md|ai-snippets/feed\\.xml|ai-snippets/index\\.json|rss\\.xml).*)",
        has: [{ type: "header", key: "rsc", value: "1" }],
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        ],
      },
      {
        source:
          "/((?!api|_next|_vercel|checkout|robots\\.txt|sitemap|favicon\\.ico|opengraph-image|llms\\.txt|llms-full\\.txt|shop\\.md|projects\\.md|index\\.md|services\\.md|b2b\\.md|contact\\.md|blog\\.mdx|ai-snippets\\.md|ai-snippets\\.mdx|ai-snippets/topics/[^/]+/index\\.md|ai-snippets/feed\\.xml|ai-snippets/index\\.json|rss\\.xml).*)",
        has: [{ type: "header", key: "next-router-prefetch", value: "1" }],
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        ],
      },
      {
        source:
          "/((?!api|_next|_vercel|checkout|robots\\.txt|sitemap|favicon\\.ico|opengraph-image|llms\\.txt|llms-full\\.txt|shop\\.md|projects\\.md|index\\.md|services\\.md|b2b\\.md|contact\\.md|blog\\.mdx|ai-snippets\\.md|ai-snippets\\.mdx|ai-snippets/topics/[^/]+/index\\.md|ai-snippets/feed\\.xml|ai-snippets/index\\.json|rss\\.xml).*)",
        has: [{ type: "query", key: "_rsc" }],
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        ],
      },
      {
        // Fingerprinted-immutable public assets. Served directly from the
        // edge/CDN; long TTLs keep MISS-driven origin transfer near zero.
        // NOTE: no `immutable` on HTML — only on hashed/static assets below.
        source: "/(fonts|images|favicons|files)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=31536000, immutable, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        // LLM-text routes are force-static, rebuilt on redeploy (Vercel
        // purges CDN on deploy). llms-full.txt is the largest single
        // origin payload on the site — pin it to the CDN for a year.
        source: "/(llms.txt|llms-full.txt|shop.md|projects.md|index.md|services.md|b2b.md|contact.md)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/blog.mdx/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/ai-snippets.mdx/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/ai-snippets.md",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/ai-snippets/topics/:topic/index.md",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/ai-snippets/feed.xml",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/ai-snippets/index.json",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        // Sitemaps + robots are deploy-time static (revalidate=false /
        // public/ files). Excluded from the HTML block above, so they need
        // their own long CDN TTL — otherwise they re-hit origin on the
        // short default route TTL on every crawler wave.
        source: "/(sitemap.xml|robots.txt)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/products/sitemap.xml",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        // Product/merchant feeds are force-static, rebuilt on redeploy.
        // 1yr CDN TTL (was 7d in-route) is safe: Vercel purges CDN on
        // deploy, so crawlers stop re-pulling origin weekly for identical
        // bytes. In-route headers stay as fallback.
        source: "/(rss.xml)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/api/(feeds|products)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        // OG image is edge-rendered once per deploy. NOTE (probe-verified
        // 2026-10): the `opengraph-image.tsx` file-route convention ignores
        // this header block — live origin still emits
        // `public, max-age=0, must-revalidate`. The block is kept as intent
        // documentation only; the AUTHORITATIVE pin is the Cloudflare
        // `[pnet-2026] OG image pin, 1 month edge` rule in
        // scripts/cf-cache-rules.sh (override_origin 2592000, live HIT with
        // growing age), plus the files-purge entry on every deploy. Do not
        // delete this block thinking the route sets its own TTL — it does not.
        source: "/opengraph-image",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=31536000",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value:
              "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            // AI crawler policy signal: allow search + retrieval-time AI use,
            // disallow training use. Mirrors robots.ts intent (allow "*").
            // Signal only — private routes stay protected by auth, and APIs
            // remain disallowed in robots.txt. See app/robots.ts.
            key: "Content-Signal",
            value: "search=yes, ai-input=yes, ai-train=no",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' data: https://vercel.live https://www.googletagmanager.com https://platform.twitter.com https://va.vercel-scripts.com https://connect.facebook.net https://challenges.cloudflare.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https: blob: https://i.ebayimg.com https://ebayimg.com https://www.facebook.com",
              "font-src 'self' data:",
              "connect-src 'self' https://vercel.live https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com https://*.googleadservices.com https://*.doubleclick.net https://cdn.syndication.twimg.com https://api.github.com https://www.facebook.com https://graph.facebook.com https://*.an.facebook.com https://challenges.cloudflare.com",
              "frame-src 'self' https://www.youtube.com https://platform.twitter.com https://challenges.cloudflare.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
      {
        // Block indexing of _next static files
        source: "/_next/static/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Block indexing of all _next paths (static, data, chunks, etc.)
        source: "/_next/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        // Block indexing of URLs with dpl query params (Vercel cache busting)
        source: "/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex",
          },
        ],
        has: [
          {
            key: "dpl",
            type: "query",
          },
        ],
      },
      {
        // Block indexing of _vercel files
        source: "/_vercel/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex",
          },
        ],
      },
      // Edge-cache tags for targeted Cloudflare purges (never purge_everything).
      // Static config: zero runtime cost (replaces proxy.ts, now deleted).
      { source: "/", headers: [{ key: "Cache-Tag", value: "pnet-html" }] },
      { source: "/about/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-about" }] },
      { source: "/apps/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-apps" }] },
      { source: "/b2b/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-b2b" }] },
      { source: "/blog/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-blog" }] },
      { source: "/ai-snippets/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-ai-snippets" }] },
      { source: "/changelog/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-changelog" }] },
      { source: "/checkout/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-checkout" }] },
      { source: "/contact/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-contact" }] },
      { source: "/education/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-education" }] },
      { source: "/experience/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-experience" }] },
      { source: "/privacy/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-privacy" }] },
      { source: "/products/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-products" }] },
      { source: "/resources/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-resources" }] },
      { source: "/services/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-services" }] },
      { source: "/shop/:path*", headers: [{ key: "Cache-Tag", value: "pnet-html,pnet-shop" }] },
      { source: "/sitemap.xml", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      // OG image has no tag purge today — it is purged by exact file
      // (`/opengraph-image` in AGG_PATHS). Tag added so a future
      // `pnet-feeds` tag purge also clears it; harmless if unused.
      { source: "/opengraph-image", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/robots.txt", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/llms.txt", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/llms-full.txt", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/shop.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/projects.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/index.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/services.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/b2b.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/contact.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/rss.xml", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/products/sitemap.xml", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/feeds/:path*", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/blog.mdx/:path*", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/ai-snippets.mdx/:path*", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/ai-snippets.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/ai-snippets/topics/:topic/index.md", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/ai-snippets/feed.xml", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/ai-snippets/index.json", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/api/feeds/:path*", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
      { source: "/api/products/:path*", headers: [{ key: "Cache-Tag", value: "pnet-feeds" }] },
    ];
  },
};
const withMDX = createMDX({
  // customise the config file path
  // configPath: "source.config.ts"
});

// Bundle treemap only when ANALYZE=true (local audit tooling). Lazily
// imported so Vercel builds — which skip devDependencies — never have to
// resolve @next/bundle-analyzer.
let finalConfig = withMDX(config);
if (process.env.ANALYZE === "true") {
  const { default: bundleAnalyzer } = await import("@next/bundle-analyzer");
  finalConfig = bundleAnalyzer({ enabled: true, openAnalyzer: false })(
    finalConfig,
  );
}
export default finalConfig;

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
