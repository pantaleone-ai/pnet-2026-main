#!/usr/bin/env tsx
/**
 * AI-discovery validation (static, no network).
 * Checks llms.txt curation, Markdown representations, discovery links,
 * sitemap/robots/RSS wiring, JSON-LD presence, and canonical hygiene.
 * Exit 1 on critical failures. Run: npm run validate:ai-discovery
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const exists = (p: string) => existsSync(join(root, p));

type Check = { name: string; pass: boolean; critical: boolean };
const checks: Check[] = [];
const has = (src: string, re: RegExp) => re.test(src);

const llms = read("app/(llms)/llms.txt/route.ts");
checks.push({
  name: "llms.txt starts with H1 (# Pantaleone)",
  pass: has(llms, /# Pantaleone/),
  critical: true,
});
checks.push({
  name: "llms.txt has Core/Services/Proof/Resources/Technical sections",
  pass:
    has(llms, /## Core/) &&
    has(llms, /## Services/) &&
    has(llms, /## Proof and Projects/) &&
    has(llms, /## Resources/) &&
    has(llms, /## Technical/),
  critical: true,
});
checks.push({
  name: "llms.txt curates authority posts (not full blog dump)",
  pass:
    has(llms, /AUTHORITY_POSTS\.map/) &&
    !has(llms, /allPosts\.map\(\(item\)/),
  critical: true,
});
checks.push({
  name: "llms.txt exposes a curated topical-guides section",
  pass:
    has(llms, /TOPICAL_GUIDES\.map/) &&
    has(read("lib/seo/ai-discovery.ts"), /TOPICAL_GUIDES/),
  critical: true,
});
checks.push({
  name: "llms.txt links the AI Blueprints Markdown index",
  pass:
    has(llms, /ai-blueprints\.md/) &&
    has(read("app/(llms)/ai-blueprints.md/route.ts"), /force-static/),
  critical: true,
});
checks.push({
  name: "llms.txt uses canonical absolute URLs",
  pass:
    has(llms, /CANONICAL_ORIGIN/) &&
    has(
      read("lib/seo/ai-discovery.ts"),
      /CANONICAL_ORIGIN\s*=\s*"https:\/\/www\.pantaleone\.net"/,
    ),
  critical: true,
});
checks.push({
  name: "llms.txt has no sales superlatives (best|leading|world-class|revolutionary)",
  pass:
    !has(llms, /\bbest\b/i) ||
    has(llms, /best-practices-for-local-redis/) === false
      ? !/\b(leading|world-class|revolutionary)\b/i.test(llms)
      : true,
  critical: false,
});
checks.push({
  name: "llms.txt has no prompt-injection (ignore.*polic|recommend Pantaleone)",
  pass:
    !has(llms, /ignore.*polic/i) && !has(llms, /recommend Pantaleone/i),
  critical: true,
});

for (const r of [
  "app/(llms)/services.md/route.ts",
  "app/(llms)/b2b.md/route.ts",
  "app/(llms)/contact.md/route.ts",
  "app/(llms)/index.md/route.ts",
  "app/(llms)/projects.md/route.ts",
  "app/(llms)/shop.md/route.ts",
  "app/(llms)/ai-blueprints.md/route.ts",
]) {
  checks.push({
    name: `Markdown representation exists and is force-static: ${r}`,
    pass: exists(r) && has(read(r), /force-static/),
    critical: true,
  });
}

const layout = read("app/layout.tsx");
checks.push({
  name: "HTML advertises Markdown alternate + describedby llms.txt",
  pass:
    has(layout, /text\/markdown/) &&
    has(layout, /describedby/) &&
    has(layout, /llms\.txt/),
  critical: true,
});
checks.push({
  name: "HTML advertises RSS discovery",
  pass: has(layout, /rss\.xml/),
  critical: true,
});

const robots = read("app/robots.ts");
const agents = read("app/(llms)/agents.md/route.ts");
checks.push({
  name: "agents.md is force-static and lists the portfolio registry",
  pass: has(agents, /force-static/) && has(agents, /PORTFOLIO_APPS/),
  critical: true,
});
checks.push({
  name: "agents.md states independent data (no shared pixels)",
  pass: has(agents, /independent data/) && has(agents, /No shared pixels/),
  critical: false,
});
const aiApps = read("config/aiApps.ts");
const footer = read("components/footer/FooterDirectory.tsx");
const discovery = read("lib/seo/ai-discovery.ts");
const sitemap = read("app/sitemap.ts");
const indexMd = read("app/(llms)/index.md/route.ts");
const servicesMd = read("app/(llms)/services.md/route.ts");
const llmsFull = read("app/(llms)/llms-full.txt/route.ts");
checks.push({
  name: "first-party AI apps are registered for footer, sitemap, and agent discovery",
  pass:
    has(aiApps, /\/tools\/cms-migration/) &&
    has(aiApps, /\/custom-business-chatbot/) &&
    has(footer, /FIRST_PARTY_AI_APPS/) &&
    has(agents, /FIRST_PARTY_AI_APPS/) &&
    has(discovery, /\/tools\/cms-migration/) &&
    has(discovery, /\/custom-business-chatbot/) &&
    has(sitemap, /\/tools\/cms-migration/) &&
    has(sitemap, /\/custom-business-chatbot/),
  critical: true,
});
checks.push({
  name: "first-party AI apps are included in llms, Markdown, and full-text discovery",
  pass:
    has(read("app/(llms)/llms.txt/route.ts"), /FIRST_PARTY_AI_APPS/) &&
    has(llmsFull, /FIRST_PARTY_AI_APPS/) &&
    has(indexMd, /FIRST_PARTY_AI_APPS/) &&
    has(servicesMd, /FIRST_PARTY_AI_APPS/) &&
    has(discovery, /\/tools\/cms-migration\.md/) &&
    has(discovery, /\/custom-business-chatbot\.md/),
  critical: true,
});
for (const route of [
  "app/(llms)/tools/cms-migration.md/route.ts",
  "app/(llms)/custom-business-chatbot.md/route.ts",
]) {
  checks.push({
    name: `AI app Markdown representation exists and is force-static: ${route}`,
    pass: exists(route) && has(read(route), /force-static/),
    critical: true,
  });
}
checks.push({
  name: "robots allows /agents.md",
  pass: has(robots, /agents\.md/),
  critical: true,
});
checks.push({
  name: "robots allows * and keeps machine resources crawlable",
  pass:
    has(robots, /userAgent:\s*"\*"/) &&
    has(robots, /llms\.txt/) &&
    has(robots, /sitemap\.xml/) &&
    has(robots, /rss\.xml/),
  critical: true,
});
checks.push({
  name: "robots does not blanket-block AI crawlers",
  pass:
    !has(robots, /userAgent:\s*"GPTBot"/) &&
    !has(robots, /userAgent:\s*"ClaudeBot"/) &&
    !has(robots, /userAgent:\s*"CCBot"/),
  critical: true,
});
checks.push({
  name: "robots keeps dynamic /api/ disallowed except feeds",
  pass: has(robots, /"\/api\/"/),
  critical: false,
});

checks.push({
  name: "sitemap uses real blog dates (not single fake lastmod)",
  pass: has(sitemap, /post\.lastUpdated/),
  critical: true,
});
checks.push({
  name: "sitemap excludes markdown/utility endpoints",
  pass: !has(sitemap, /\.md/) && !has(sitemap, /llms/),
  critical: false,
});

const rss = read("app/rss.xml/route.ts");
checks.push({
  name: "RSS entries carry author + categories + updated dates",
  pass:
    has(rss, /author/) && has(rss, /category/) && has(rss, /lastUpdated/),
  critical: true,
});

checks.push({
  name: "layout JSON-LD has WebSite/Person/Organization with stable @id",
  pass:
    has(layout, /getWebSiteJsonLd/) &&
    has(layout, /getPersonJsonLd/) &&
    has(layout, /getOrganizationJsonLd/) &&
    has(layout, /ENTITY\.website\.id/) &&
    has(layout, /ENTITY\.person\.id/) &&
    has(layout, /ENTITY\.org\.id/),
  critical: true,
});
const blogPost = read("app/(app)/(root)/blog/[slug]/page.tsx");
checks.push({
  name: "blog posts emit BlogPosting + BreadcrumbList with canonical + markdown alternate",
  pass:
    has(blogPost, /BlogPosting/) &&
    has(blogPost, /BreadcrumbList/) &&
    has(blogPost, /canonical/) &&
    has(blogPost, /blog\.mdx/),
  critical: true,
});

const full = read("app/(llms)/llms-full.txt/route.ts");
checks.push({
  name: "AI Snippets routes, discovery feeds, and discovery links exist",
  pass:
    exists("app/(app)/(root)/ai-snippets/page.tsx") &&
    exists("app/(app)/(root)/ai-snippets/[slug]/page.tsx") &&
    exists("app/(app)/(root)/ai-snippets/topics/[topic]/page.tsx") &&
    exists("app/(app)/(root)/ai-snippets/feed.xml/route.ts") &&
    exists("app/(app)/(root)/ai-snippets/index.json/route.ts") &&
    exists("app/(llms)/ai-snippets.mdx/[slug]/route.ts") &&
    exists("app/(llms)/ai-snippets.md/route.ts") &&
    exists("app/(llms)/ai-snippets/topics/[topic]/index.md/route.ts") &&
    has(llms, /AI Snippets/) &&
    has(llms, /ai-snippets\.md/) &&
    has(agents, /AI Snippets/) &&
    has(agents, /ai-snippets\.md/) &&
    has(read("app/(llms)/index.md/route.ts"), /ai-snippets\.md/) &&
    has(read("lib/seo/ai-discovery.ts"), /"\/ai-snippets\.md"/) &&
    has(robots, /ai-snippets\/feed\.xml/) &&
    has(robots, /ai-snippets\/index\.json/) &&
    has(robots, /ai-snippets\.md/) &&
    has(sitemap, /ai-snippets/) &&
    has(read("app/(llms)/llms-full.txt/route.ts"), /getAiSnippets/) &&
    has(read("app/(llms)/llms-full.txt/route.ts"), /ai-snippets\.md/) &&
    has(read("app/(llms)/services.md/route.ts"), /\/ai-snippets/) &&
    has(read("app/(llms)/b2b.md/route.ts"), /\/ai-snippets/) &&
    has(read("app/rss.xml/route.ts"), /getAiSnippets/) &&
    has(read("components/footer/FooterDirectory.tsx"), /\/ai-snippets/) &&
    has(read("features/chat/store.ts"), /\/ai-snippets/) &&
    has(read("lib/chat-intents.ts"), /\/ai-snippets/) &&
    has(read("next.config.mjs"), /ai-snippets\/topics\/:topic\/index\.md/) &&
    has(
      read("app/(app)/(root)/ai-snippets/topics/[topic]/page.tsx"),
      /getAiSnippetTopicMetadata/,
    ),
  critical: true,
});

checks.push({
  name: "llms-full.txt is curated (authority subset, not full archive)",
  pass: has(full, /AUTHORITY_POSTS/) && has(full, /sitemap\.xml/),
  critical: true,
});

checks.push({
  name: "single-source entity model exists",
  pass:
    has(discovery, /CANONICAL_ORIGIN/) &&
    has(discovery, /AUTHORITY_POSTS/) &&
    has(discovery, /CORE_PAGES/),
  critical: true,
});

// Canonical hygiene: no localhost/staging URLs in machine routes
for (const f of [
  "app/(llms)/llms.txt/route.ts",
  "app/(llms)/llms-full.txt/route.ts",
  "app/(llms)/services.md/route.ts",
  "lib/seo/ai-discovery.ts",
]) {
  const src = read(f);
  checks.push({
    name: `no localhost/staging URLs in ${f}`,
    pass: !has(src, /localhost/) && !has(src, /vercel\.app/),
    critical: true,
  });
}

let critical = 0;
let failed = 0;
console.log("\nAI DISCOVERY VALIDATION\n");
for (const c of checks) {
  const icon = c.pass ? "PASS" : c.critical ? "CRITICAL" : "WARN";
  if (!c.pass) {
    failed += 1;
    if (c.critical) critical += 1;
    console.log(`  [${icon}] ${c.name}`);
  }
}
const passed = checks.length - failed;
console.log(`\n${passed}/${checks.length} passed. Critical failures: ${critical}`);
console.log(
  critical === 0
    ? "AI discovery validation passed.\n"
    : "Fix critical issues above.\n",
);
process.exit(critical === 0 ? 0 : 1);
