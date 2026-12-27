"use client";

import LinkWrapper from "@/components/LinkWrapper";
import { trackEvent } from "@/lib/events";
import { ExternalLinkIcon } from "lucide-react";

interface Props {
  href: string;
  label: string;
  slug: string;
}

export default function AiSnippetSourceLink({ href, label, slug }: Props) {
  return (
    <LinkWrapper
      href={href}
      onClick={() =>
        trackEvent({
          name: "ai_snippet_source_click",
          properties: { snippet_slug: slug, source_url: href },
        })
      }
      className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 hover:underline"
    >
      {label}
      <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
    </LinkWrapper>
  );
}
