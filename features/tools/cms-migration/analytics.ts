import { isGaEnabled } from "@/lib/analytics";
import { trackEvent } from "@/lib/events";

import type { MigrationSource } from "./engine/types";

export const CMS_MIGRATION_EVENTS = [
  "cms_migration_page_view",
  "cms_migration_source_selected",
  "cms_migration_started",
  "cms_migration_completed",
  "cms_migration_warning",
  "cms_migration_exported",
  "cms_migration_failed",
] as const;

export type CmsMigrationEventName = (typeof CMS_MIGRATION_EVENTS)[number];

export interface CmsMigrationEventProperties {
  source?: MigrationSource;
  code?: string;
}

/**
 * Sends only aggregate event state to GA4. Never include source content,
 * filenames, record titles or error messages in these properties.
 */
export function trackCmsMigrationEvent(
  name: CmsMigrationEventName,
  details: CmsMigrationEventProperties = {},
): void {
  if (!isGaEnabled()) return;
  const properties: Record<string, string> = {};
  if (details.source) properties.source = details.source;
  if (details.code) properties.code = details.code;
  trackEvent({ name, properties });
}
