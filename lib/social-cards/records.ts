import {
  socialIssueBody,
  socialIssueTitle,
} from "@/lib/social-growth/issue-body";
import {
  validateCampaignName,
  validateCreativeName,
} from "@/lib/growth/utm";
import type { SocialContent } from "@/lib/social-growth/content-model";
type SocialContentType = SocialContent["contentType"];
type SocialPillar = SocialContent["pillar"];
import type { SocialCardMetadata } from "./metadata";
import { PLATFORM_IDS, SITE_URL, type NativePlatform } from "./platforms";

export interface PublishingRecord {
  channel: NativePlatform;
  contentId: string;
  cardKey: string;
  sourceSlug: string;
  title: string;
  labels: string[];
  body: string;
  images: string[];
  destinationUrl: string;
  copy: SocialCardMetadata["platforms"][NativePlatform] extends infer T
    ? T extends { copy: infer C }
      ? C
      : never
    : never;
}

function contentType(platform: NativePlatform): SocialContentType {
  if (platform === "instagram") return "carousel";
  if (platform === "facebook") return "facebook-post";
  if (platform === "pinterest") return "pin";
  if (platform === "linkedin") return "linkedin-post";
  return "x-post";
}

function platformSlug(platform: NativePlatform): string {
  if (platform === "instagram") return "ig";
  if (platform === "facebook") return "fb";
  if (platform === "pinterest") return "pin";
  return platform;
}

function cleanSlug(slug: string): string {
  return slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 64);
}

export function buildPublishingRecords(metadata: SocialCardMetadata): PublishingRecord[] {
  const pillar: SocialPillar = metadata.sourceType === "snippet" ? "how-to" : "insight";
  const records: PublishingRecord[] = [];
  for (const platform of PLATFORM_IDS) {
    const set = metadata.platforms[platform];
    if (!set || set.images.length === 0) continue;
    const copy = set.copy;
    if (
      !validateCampaignName(copy.campaignId).valid ||
      !validateCreativeName(copy.creativeId).valid
    ) {
      throw new Error(`invalid UTM naming for ${platform}`);
    }
    if (platform === "instagram" && (set.images.length < 1 || set.images.length > 10)) {
      throw new Error(`instagram needs 1-10 images, got ${set.images.length}`);
    }
    const contentId = `pnt-${platformSlug(platform)}-${cleanSlug(metadata.source.slug)}`;
    const content: SocialContent = {
      contentId,
      appId: "pantaleone",
      platform,
      contentType: contentType(platform),
      pillar,
      topic: "pantaleone",
      hook: copy.hook,
      body: copy.body,
      cta: copy.cta,
      destinationUrl: copy.destinationUrl,
      campaignId: copy.campaignId,
      creativeId: copy.creativeId,
      status: "idea",
      priority: "p2",
      audience: "builders",
      format: `${set.width}x${set.height} editorial card`,
      sourceAsset: metadata.source.canonicalUrl,
    };
    const extra = [
      ``,
      `**Source type:** \`editorial-card\``,
      `**Card key:** \`${metadata.cardKey}\``,
      `**Source version:** \`${metadata.source.sourceVersion}\``,
      `**Canonical URL:** \`${metadata.source.canonicalUrl}\``,
      ...set.images.map((image) => `**Images:** \`${image.url}\``),
      `**Share-ready SMS:**`,
      ``,
      "```text",
      metadata.shareReady.sms.text,
      "```",
      ``,
      `**Share-ready iMessage:**`,
      ``,
      "```text",
      metadata.shareReady.imessage.text,
      "```",
    ];
    const body = `${socialIssueBody(content)}\n${extra.join("\n")}`;
    records.push({
      channel: platform,
      contentId,
      cardKey: metadata.cardKey,
      sourceSlug: metadata.source.slug,
      title: socialIssueTitle(contentId, copy.hook),
      labels: [
        "social",
        "site:pantaleone",
        `platform:${platform}`,
        `spillar:${pillar}`,
        "spri:p2",
        "status:queued",
      ],
      body,
      images: set.images.map((image) => image.url),
      destinationUrl: copy.destinationUrl,
      copy,
    });
  }
  return records;
}

export function imageUrlForPath(publicPath: string): string {
  return `${SITE_URL}/${publicPath.replace(/^public\//, "")}`;
}
