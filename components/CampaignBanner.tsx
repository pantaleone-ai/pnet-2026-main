"use client";

import { useEffect, useRef, useState } from "react";

import LinkWrapper from "@/components/LinkWrapper";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import {
  getCampaignBanner,
  type CampaignBannerConfig,
  type CampaignBannerId,
  type CampaignBannerVariant,
} from "@/config/campaign-banners";
import { ArrowRight, X } from "lucide-react";

interface CampaignBannerProps {
  bannerId?: CampaignBannerId;
  /** Allows one-off overrides without touching config. */
  banner?: CampaignBannerConfig;
  variant?: CampaignBannerVariant;
  /** Analytics slot, e.g. "apps-after-grid". Required for clean reporting. */
  placement: string;
  dismissible?: boolean;
  className?: string;
}

const DISMISS_PREFIX = "pnet-banner-dismissed:";

export default function CampaignBanner({
  bannerId = "business-chatbot",
  banner: bannerOverride,
  variant = "wide",
  placement,
  dismissible = false,
  className,
}: CampaignBannerProps) {
  const banner = bannerOverride ?? getCampaignBanner(bannerId);
  const sectionRef = useRef<HTMLElement>(null);
  const impressionSent = useRef(false);
  // Lazy init reads persisted dismissal without a setState-in-effect.
  // Server renders `false` (banner visible); client hydrates from storage.
  const [dismissed, setDismissed] = useState(() => {
    if (!dismissible) return false;
    try {
      if (typeof window === "undefined") return false;
      return (
        window.localStorage.getItem(`${DISMISS_PREFIX}${banner.id}`) != null
      );
    } catch {
      return false;
    }
  });

  // Fire view_promotion once when the banner enters the viewport.
  // track.* helpers are consent-aware no-ops when consent is absent.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || impressionSent.current) return;
    if (typeof IntersectionObserver === "undefined") {
      impressionSent.current = true;
      track.viewPromotion({
        promotionId: banner.id,
        promotionName: banner.analyticsName,
        creativeName: variant,
        creativeSlot: placement,
      });
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !impressionSent.current) {
            impressionSent.current = true;
            track.viewPromotion({
              promotionId: banner.id,
              promotionName: banner.analyticsName,
              creativeName: variant,
              creativeSlot: placement,
            });
            observer.disconnect();
          }
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [banner.analyticsName, banner.id, placement, variant, dismissed]);

  if (dismissed) return null;

  const handleClick = () => {
    track.selectPromotion({
      promotionId: banner.id,
      promotionName: banner.analyticsName,
      creativeName: variant,
      creativeSlot: placement,
    });
    track.ctaClicked(
      banner.ctaType,
      `${banner.ctaLabel} — ${placement}`,
      banner.ctaHref,
    );
  };

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(`${DISMISS_PREFIX}${banner.id}`, "1");
    } catch {
      // ignore persistence failures
    }
    setDismissed(true);
  };

  const isCompact = variant === "compact";
  const isEditorial = variant === "editorial";

  return (
    <section
      ref={sectionRef}
      aria-label={`${banner.eyebrow}: ${banner.title}`}
      className={cn("mx-auto w-full max-w-5xl px-6", className)}
    >
      <div
        className={cn(
          "relative rounded-lg border border-border bg-card text-card-foreground",
          isCompact ? "p-5" : "p-6 md:p-8",
        )}
      >
        {dismissible ? (
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={`Dismiss ${banner.analyticsName} banner`}
            className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}

        <div
          className={cn(
            "flex flex-col gap-4",
            !isEditorial &&
              "md:flex-row md:items-center md:justify-between md:gap-6",
          )}
        >
          <div className={cn("min-w-0", !isEditorial && "md:max-w-2xl")}>
            <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
              {banner.eyebrow}
            </p>
            <h2
              className={cn(
                "mt-2 font-semibold tracking-tight text-foreground",
                isCompact
                  ? "text-lg"
                  : isEditorial
                    ? "text-2xl md:text-3xl"
                    : "text-xl md:text-2xl",
              )}
            >
              {banner.title}
            </h2>
            <p
              className={cn(
                "mt-2 text-muted-foreground",
                isCompact ? "text-sm" : "text-sm md:text-base",
              )}
            >
              {banner.description}
            </p>
          </div>
          <div className="shrink-0">
            <LinkWrapper
              href={banner.ctaHref}
              prefetch={false}
              onClick={handleClick}
              aria-label={`${banner.ctaLabel} — ${banner.title}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {banner.ctaLabel}
              <ArrowRight className="size-4" aria-hidden="true" />
            </LinkWrapper>
          </div>
        </div>
      </div>
    </section>
  );
}
