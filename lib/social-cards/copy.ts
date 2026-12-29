import {
  buildSocialCampaign,
  buildSocialCreative,
  buildSocialUrl,
} from "@/lib/social-growth/social-utm";
import { hookTitlePhrase } from "@/lib/social-growth/social-audit";
import type { CardSource } from "./source";
import type { NativePlatform } from "./platforms";

export interface ChannelCopy {
  hook: string;
  body: string;
  cta: string;
  destinationUrl: string;
  campaignId: string;
  creativeId: string;
  hashtags: string[];
}

export function clipAtWord(value: string, maxChars: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars - 1).trimEnd();
  const boundary = sliced.lastIndexOf(" ");
  return `${sliced.slice(0, boundary > maxChars * 0.6 ? boundary : sliced.length).trimEnd()}…`;
}

function stripPhrase(text: string, phrase: string): string {
  const words = phrase
    .replace(/[.?!…]+$/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return text;
  const pattern = new RegExp(words.join("[\\s\\p{P}]+"), "giu");
  return text.replace(pattern, " ").replace(/\s+/g, " ").replace(/^[\s:;—–-]+/, "").trim();
}

/** Mirrors the social audit's gallery rule so editorial copy never trips it. */
function repeatsHookTitle(body: string, hook: string): boolean {
  const title = hookTitlePhrase(hook);
  if (!title) return false;
  const norm = (s: string): string =>
    ` ${s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim()} `;
  const bodyNorm = norm(body);
  const words = title.split(" ").filter((w) => w.length >= 3);
  const wholeWord = (phrase: string): boolean =>
    phrase.length >= 4 && bodyNorm.includes(` ${phrase} `);
  if (words.length <= 2) return wholeWord(words.join(" "));
  if (wholeWord(words.join(" "))) return true;
  for (let i = 0; i < words.length - 1; i += 1) {
    const pair = `${words[i]} ${words[i + 1]}`;
    if (words[i]!.length >= 4 && words[i + 1]!.length >= 4 && wholeWord(pair)) {
      return true;
    }
  }
  return false;
}

function bodyText(source: CardSource, platform: NativePlatform, hook: string): string {
  const max =
    platform === "x" ? 90 : platform === "linkedin" ? 280 : platform === "instagram" ? 220 : 180;
  const original = source.description || "A technical note from Pantaleone.net.";
  const cleaned = stripPhrase(original, source.title)
    .replace(/\b(with|using|for|on)\s*$/i, "")
    .trim();
  const candidates = [
    cleaned,
    ...source.quotes.map((q) => stripPhrase(q.text, source.title)),
    "A technical note with the full source and working code.",
  ];
  const chosen =
    candidates.find(
      (candidate) => candidate.length >= 32 && !repeatsHookTitle(candidate, hook),
    ) ?? "A technical note with the full source and working code.";
  return clipAtWord(chosen, max);
}

function pillarFor(source: CardSource): string {
  return source.sourceType === "snippet" ? "how-to" : "insight";
}

export function buildCopy(
  source: CardSource,
  platform: NativePlatform,
  yyyymm: string,
): ChannelCopy {
  const pillar = pillarFor(source);
  const platformName = platform === "x" ? "x" : platform;
  const campaignId = buildSocialCampaign({
    app: "pantaleone",
    platform: platformName,
    objective: pillar === "how-to" ? "education" : "insight",
    audience: "builders",
    geo: "global",
    yyyymm,
  });
  const creativeId = buildSocialCreative(
    "pantaleone",
    source.sourceType === "snippet" ? "code" : "quote",
    platform,
    "v1",
  );
  const destinationUrl = buildSocialUrl(source.canonicalUrl, {
    platform,
    campaign: campaignId,
    creative: creativeId,
  });
  const hookMax =
    platform === "x"
      ? 68
      : platform === "linkedin"
        ? 96
        : platform === "instagram"
          ? 90
          : 92;
  const cta =
    platform === "pinterest"
      ? "Read the note"
      : source.sourceType === "snippet"
        ? "Read the snippet"
        : "Read the post";
  const hook = clipAtWord(source.title, hookMax);
  return {
    hook: clipAtWord(source.title, hookMax),
    body: bodyText(source, platform, hook),
    cta,
    destinationUrl,
    campaignId,
    creativeId,
    hashtags: [],
  };
}

/** X counts each URL as 23 characters regardless of its raw length. */
export function xWeightedLength(text: string): number {
  return [...text.replace(/https?:\/\/\S+/g, "x".repeat(23))].length;
}

export function buildXCaption(copy: ChannelCopy): string {
  return `${copy.hook}\n\n${copy.body}\n\n${copy.cta}: ${copy.destinationUrl}`;
}

export function buildShareReadyMessages(
  source: CardSource,
  imageUrl: string,
): {
  sms: { text: string; canonicalUrl: string; imageUrl: string; segments: number };
  imessage: { text: string; canonicalUrl: string; imageUrl: string };
} {
  const smsText = `${source.title}\n${source.canonicalUrl}\n${imageUrl}`;
  const imessageText = `${source.title}\n\n${clipAtWord(source.description, 240)}\n\n${source.canonicalUrl}\n${imageUrl}`;
  return {
    sms: {
      text: smsText,
      canonicalUrl: source.canonicalUrl,
      imageUrl,
      segments: Math.max(1, Math.ceil([...smsText].length / 160)),
    },
    imessage: {
      text: imessageText,
      canonicalUrl: source.canonicalUrl,
      imageUrl,
    },
  };
}
