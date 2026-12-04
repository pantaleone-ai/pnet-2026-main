import type { TrackedCtaType } from "@/components/TrackedCta";

export type CampaignBannerId = "business-chatbot" | "ai-apps" | "ai-automation";

export type CampaignBannerVariant = "compact" | "wide" | "editorial";

export interface CampaignBannerConfig {
  id: CampaignBannerId;
  /** Short name used for GA4 promotion_name / PostHog props. */
  analyticsName: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  /** Maps to the existing track.ctaClicked taxonomy — never "contact"
   *  for banners so promo clicks can't inflate lead conversions. */
  ctaType: TrackedCtaType;
}

/**
 * Single source of truth for campaign banners.
 * Phase 1 ships the business-chatbot banner; ai-apps and ai-automation
 * are defined so future placements need no component changes.
 */
export const CAMPAIGN_BANNERS: Record<CampaignBannerId, CampaignBannerConfig> =
  {
    "business-chatbot": {
      id: "business-chatbot",
      analyticsName: "Business Chatbot",
      eyebrow: "Business chatbots",
      title: "Your website. Your answers. Always available.",
      description:
        "Turn your website into a chatbot that answers questions, cites sources, and captures leads.",
      ctaLabel: "Build your chatbot",
      ctaHref: "/custom-business-chatbot",
      ctaType: "apps",
    },
    "ai-apps": {
      id: "ai-apps",
      analyticsName: "AI Applications",
      eyebrow: "Practical AI software",
      title: "Useful AI. Built for real work.",
      description:
        "Explore focused applications that help people create, analyze, and get more done.",
      ctaLabel: "Explore the apps",
      ctaHref: "/apps",
      ctaType: "apps",
    },
    "ai-automation": {
      id: "ai-automation",
      analyticsName: "Business Automation",
      eyebrow: "AI automation",
      title: "Stop doing work software can handle.",
      description:
        "Replace repetitive manual processes with practical AI-powered workflows.",
      ctaLabel: "Explore automation",
      ctaHref: "/services",
      ctaType: "projects",
    },
  };

export function getCampaignBanner(id: CampaignBannerId): CampaignBannerConfig {
  return CAMPAIGN_BANNERS[id];
}

/** Blog slugs where a chatbot banner is contextually relevant. */
export const CHATBOT_BANNER_SLUGS = new Set([
  "introducing-business-chatbot",
  "add-ai-chatbot-business-website",
  "ai-chatbot-vs-live-chat",
]);
