"use client";

import { trackEvent } from "@/lib/events";
import { useEffect } from "react";

type Props =
  | { type: "index" }
  | {
      type: "snippet";
      slug: string;
      title: string;
      language: string;
      topics: string[];
    };

export default function AiSnippetsAnalytics(props: Props) {
  useEffect(() => {
    if (props.type === "index") {
      trackEvent({ name: "ai_snippets_index_view" });
      return;
    }
    trackEvent({
      name: "ai_snippet_view",
      properties: {
        snippet_slug: props.slug,
        snippet_title: props.title,
        language: props.language,
        topics: props.topics.join(","),
      },
    });
  }, [props]);

  return null;
}
