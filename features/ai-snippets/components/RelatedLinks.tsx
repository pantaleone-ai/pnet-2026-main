"use client";

import LinkWrapper from "@/components/LinkWrapper";
import { trackEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

export type RelatedLinkItem = {
  title: string;
  href: string;
  description?: string;
  type: "blog" | "snippet" | "blueprint";
};

interface RelatedLinksProps {
  title: string;
  items: RelatedLinkItem[];
  source: string;
  className?: string;
}

export default function RelatedLinks({
  title,
  items,
  source,
  className,
}: RelatedLinksProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label={title}
      className={cn("mx-auto w-full max-w-3xl px-6 py-6 text-left", className)}
    >
      <h2 className="text-sm font-medium tracking-wide text-muted-foreground">
        {title}
      </h2>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li key={item.href}>
            <LinkWrapper
              href={item.href}
              onClick={() =>
                trackEvent({
                  name: "ai_snippet_related_click",
                  properties: {
                    source,
                    target_type: item.type,
                    target_href: item.href,
                    target_title: item.title,
                  },
                })
              }
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {item.title}
            </LinkWrapper>
            {item.description ? (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {item.description}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
