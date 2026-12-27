"use client";

import LinkWrapper from "@/components/LinkWrapper";
import type { Event } from "@/lib/events";
import { trackEvent } from "@/lib/events";
import { cn } from "@/lib/utils";
import { ArrowRightIcon } from "lucide-react";

interface CrossDiscoveryTileProps {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  eventName: Extract<
    Event["name"],
    "blog_to_ai_snippets_tile_clicked" | "ai_snippets_to_blog_tile_clicked"
  >;
  location: string;
  className?: string;
}

export default function CrossDiscoveryTile({
  title,
  description,
  href,
  linkLabel,
  eventName,
  location,
  className,
}: CrossDiscoveryTileProps) {
  return (
    <LinkWrapper
      href={href}
      onClick={() =>
        trackEvent({
          name: eventName,
          properties: { destination: href, placement: location },
        })
      }
      className={cn(
        "group block rounded-xl border border-border/70 bg-card/40 p-5 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6",
        className,
      )}
    >
      <p className="text-base font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-foreground underline-offset-4 group-hover:underline">
        {linkLabel}
        <ArrowRightIcon
          className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </span>
    </LinkWrapper>
  );
}
