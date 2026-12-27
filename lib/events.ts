import { z } from "zod";

import { track as normalizeGrowthEvent } from "@/lib/growth/events";
import type { TrackInput } from "@/lib/growth/events";

const eventSchema = z.object({
  name: z.enum([
    "open_command_menu",
    "command_menu_search",
    "command_menu_action",
    "blog_search",
    "contact_form_submitted",
    "contact_form_failed",
    "project_live_demo_clicked",
    "project_github_clicked",
    "blog_post_read_more_clicked",
    "blog_share_x",
    "blog_share_linkedin",
    "blog_copy_link",
    "cta_contact_me_clicked",
    "social_link_clicked",
    "application_error",
    "error_retry_clicked",
    "featured_story_read_more_clicked",
    "select_item",
    "blueprint_read_more_clicked",
    "blueprint_view",
    "cms_migration_page_view",
    "cms_migration_source_selected",
    "cms_migration_started",
    "cms_migration_completed",
    "cms_migration_warning",
    "cms_migration_exported",
    "cms_migration_failed",
    "ai_snippets_index_view",
    "ai_snippet_view",
    "ai_snippets_search",
    "ai_snippets_filter",
    "ai_snippet_code_copy",
    "ai_snippet_source_click",
    "ai_snippet_related_click",
    "blog_to_ai_snippets_tile_clicked",
    "ai_snippets_to_blog_tile_clicked",
  ]),
  properties: z
    .record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.null()]),
    )
    .optional(),
});

export type Event = z.infer<typeof eventSchema>;

function getGtag(): ((...args: Array<unknown>) => void) | undefined {
  try {
    const gtag = (window as unknown as { gtag?: (...args: Array<unknown>) => void }).gtag;
    return typeof gtag === "function" ? gtag : undefined;
  } catch {
    return undefined;
  }
}

export function trackEvent(input: Event) {
  const event = eventSchema.parse(input);
  // GA4 fan-out (best-effort; never throws into product code).
  try {
    getGtag()?.("event", event.name, event.properties ?? {});
  } catch {
    // analytics best-effort
  }
}

export function captureException(
  error: Error,
  properties?: Record<string, unknown>,
) {
  // Client error reporting now flows through the app logger + GA4
  // application_error event (best-effort).
  try {
    getGtag()?.("event", "application_error", {
      error_message: error.message,
      ...properties,
    });
  } catch {
    // ignore
  }
  if (process.env.NODE_ENV === "development") {
    console.error("[captureException]", error, properties ?? {});
  }
}

/**
 * Growth bridge: normalize a portfolio event through `lib/growth` (injects
 * `app_id`, `event_id`, UTM, consent) then fan out to GA4.
 * `trackEvent` callers are untouched.
 */
export function trackGrowthEvent(input: TrackInput) {
  const normalized = normalizeGrowthEvent(input);
  try {
    getGtag()?.("event", normalized.event, {
      app_id: normalized.app_id,
      event_id: normalized.event_id,
      ...normalized.utm,
      ...normalized.properties,
    });
  } catch {
    // analytics best-effort
  }
  return normalized;
}
