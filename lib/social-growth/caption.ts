/**
 * Caption optimizer for synthetic.pics Meta publishing (pure, extractable).
 *
 * Conventions (from docs/social-presence/_system.md):
 * - Hashtags: Instagram 0-3, specific, never generic hype. Facebook: none.
 * - No engagement bait, no invented claims, artwork stays the hero.
 * - One CTA per post; CTA style comes from the platform matrix.
 * - Hook 4-10 words (max 100 chars); body one short sentence (6-14 words);
 *   total copy target <= 28 words excluding URL and hashtags.
 * - Body never repeats the artwork name from the hook: hook carries
 *   "New in the gallery: {Title} in {tag}." — body is description-only
 *   ("Soft forms in black, spiral arrangement."). Strip leading
 *   "{Title} — " via stripTitlePrefix().
 */

export type CaptionPlatform =
  | "instagram"
  | "facebook"
  | "pinterest"
  | "x"
  | "linkedin";

const MAX_HASHTAGS = 3;

/**
 * Copy budgets (docs/SOCIAL_PUBLISHING.md audit section).
 * Hook/body/total are targets (warn); hook chars, CTA words, and tag counts
 * are hard limits (fail). Enforced by lib/social-growth/social-audit.ts —
 * lintCaption stays limited to banned-pattern + tag-count checks.
 */
export const COPY_BUDGETS = {
  hookTargetWords: [4, 10] as const,
  hookMaxChars: 100,
  bodyTargetWords: [6, 14] as const,
  totalTargetWords: 28,
  ctaMaxWords: 4,
  instagramMaxTags: 3,
} as const;

export function countWords(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Rule: body never repeats the artwork/recipe name already in the hook.
 * Gallery alt/desc arrive as "Title — description" — strip the leading
 * "{Title} — " / "{Title} - " / "{Title}: " prefix and capitalise.
 */
export function stripTitlePrefix(raw: string, title: string): string {
  const t = raw.trim();
  const tnorm = title.trim().toLowerCase().replace(/^["“”']+|["“”']+$/g, "");
  const m = t.match(/^(.+?)\s*[—–\-:]\s*(.+)$/);
  if (m) {
    const prefix = m[1]!.trim().replace(/^["“”']+|["“”']+$/g, "");
    const pl = prefix.toLowerCase();
    if (
      pl === tnorm ||
      tnorm.startsWith(pl) ||
      pl.startsWith(tnorm) ||
      tnorm.split(/\s+/)[0] === pl
    ) {
      const rest = m[2]!.trim();
      if (rest.length > 0) {
        return rest.charAt(0).toUpperCase() + rest.slice(1);
      }
      return t;
    }
  }
  const q = t.match(/^["“”'](.+?)["“”']\s+(.+)$/);
  if (q && q[1]!.trim().toLowerCase() === tnorm && q[2]) {
    const rest = q[2].trim();
    return rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  return t;
}

/** Platform CTA styles (mirrors config/social-growth/platform-matrix.ts). */
export const PLATFORM_CTA_STYLE: Partial<Record<CaptionPlatform, string[]>> = {
  instagram: [
    "Explore the gallery",
    "Save this artwork",
    "See the result",
    "Try it",
  ],
  facebook: ["Explore the gallery", "Learn more", "Shop the product"],
  pinterest: ["Read the note", "Learn more"],
  x: ["Read the note", "Learn more"],
  linkedin: ["Read the note", "Learn more"],
};

/** Pillar -> specific hashtag pool. Curated, art-led, no generic hype. */
export const HASHTAG_POOLS: Record<string, string[]> = {
  discovery: [
    "generativeart",
    "abstractart",
    "wallart",
    "artcollectors",
    "contemporaryart",
  ],
  comparison: [
    "generativeart",
    "abstractart",
    "wallart",
    "artvsart",
    "designinspiration",
  ],
  portfolio: [
    "generativeart",
    "artgallery",
    "wallart",
    "interiorart",
    "artforsale",
  ],
  education: [
    "arttips",
    "generativeart",
    "artprocess",
    "learnart",
    "creativetools",
  ],
  "how-to": ["arttips", "artprocess", "printmaking", "generativeart", "diyart"],
  product: ["artprint", "homedecor", "wallart", "giftideas", "artforsale"],
  proof: [
    "artcollectors",
    "gallerywall",
    "interiorart",
    "artforsale",
    "testimonialfree",
  ],
  insight: [
    "artmarket",
    "generativeart",
    "arttrends",
    "collectorscorner",
    "artresearch",
  ],
  "use-case": [
    "interiorart",
    "homedecor",
    "gallerywall",
    "officedecor",
    "artstyling",
  ],
  build: [
    "artprocess",
    "behindthescenes",
    "generativeart",
    "creativecoding",
    "workinprogress",
  ],
  default: [
    "generativeart",
    "abstractart",
    "wallart",
    "artgallery",
    "contemporaryart",
  ],
};

/** Banned: generic hype (voice rules) + engagement bait. Case-insensitive. */
export const BANNED_PHRASES: string[] = [
  "future of",
  "revolutionizing",
  "game-changing",
  "cutting-edge",
  "unlock the",
  "like and share",
  "tag a friend",
  "tag someone",
  "comment below",
  "follow for more",
  "viral",
  "everyone is talking",
  "you won't believe",
  // advertising-skills generic-language-killer (additive, 2026-10-29):
  "scale your business",
  "proven strategies",
  "optimize your campaigns",
  "secret to success",
  "limited time only",
  "act now",
  "don't miss out",
  "guaranteed results",
];

/** Banned hashtags (generic / bait / overused). */
export const BANNED_HASHTAGS = new Set([
  "art",
  "love",
  "instagood",
  "photooftheday",
  "viral",
  "follow",
  "like4like",
  "ai",
  "aiart",
]);

export interface CaptionInput {
  hook: string;
  body: string;
  cta: string;
  destinationUrl: string;
  platform: CaptionPlatform;
  pillar?: string;
  hashtags?: string[];
  /** Editorial cards stay tag-free; do not fall back to the gallery hashtag pools. */
  noHashtags?: boolean;
}

export interface CaptionLint {
  ok: boolean;
  violations: string[];
}

/** Suggest up to 5 specific hashtags for a pillar. Falls back to default pool. */
export function suggestHashtags(
  pillar: string | undefined,
  wanted?: string[],
): string[] {
  const pool: string[] =
    HASHTAG_POOLS[pillar ?? ""] ?? HASHTAG_POOLS.default ?? [];
  const picks = (wanted ?? [])
    .map((t) => t.replace(/^#/, "").toLowerCase())
    .filter(Boolean);
  const tags: string[] = [];
  for (const tag of [...picks, ...pool]) {
    const clean = tag.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!clean || BANNED_HASHTAGS.has(clean) || tags.includes(clean)) continue;
    tags.push(clean);
    if (tags.length >= MAX_HASHTAGS) break;
  }
  return tags;
}

/** Lint caption text + tags against voice/quality rules. */
export function lintCaption(text: string, hashtags: string[]): CaptionLint {
  const violations: string[] = [];
  const lower = text.toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    if (lower.includes(phrase)) violations.push(`banned phrase: "${phrase}"`);
  }
  if (hashtags.length > MAX_HASHTAGS)
    violations.push(
      `too many hashtags: ${hashtags.length} (max ${MAX_HASHTAGS})`,
    );
  for (const tag of hashtags) {
    if (BANNED_HASHTAGS.has(tag.toLowerCase()))
      violations.push(`banned hashtag: #${tag}`);
  }
  if (!text.trim()) violations.push("empty caption");
  return { ok: violations.length === 0, violations };
}

/**
 * Build the post caption: hook, body, CTA + destination, hashtags last.
 * Instagram gets hashtags (discovery surface); Facebook stays clean + link.
 */
export function buildCaption(input: CaptionInput): {
  text: string;
  hashtags: string[];
  lint: CaptionLint;
} {
  const tags =
    input.platform === "instagram" && !input.noHashtags
      ? suggestHashtags(input.pillar, input.hashtags)
      : [];
  const lines = [
    input.hook,
    "",
    input.body,
    "",
    `${input.cta}: ${input.destinationUrl}`,
  ];
  if (tags.length > 0) lines.push("", tags.map((t) => `#${t}`).join(" "));
  const text = lines.join("\n");
  return { text, hashtags: tags, lint: lintCaption(text, tags) };
}
