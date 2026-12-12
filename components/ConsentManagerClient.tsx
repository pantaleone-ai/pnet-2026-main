"use client";

import { ClientSideOptionsProvider } from "@c15t/nextjs/client";

import {
  setMeasurementConsent,
  shouldPropagateConsentDecision,
} from "@/lib/analytics";

/** c15t persists nothing for its init defaults — a stored entry means the
    visitor (or a previous sync) made a real choice. Checked in both
    localStorage and cookies, matching c15t's offline storage. */
function hasStoredConsentChoice(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem("c15t") !== null) return true;
  } catch {
    // storage unavailable — fall through to the cookie check
  }
  try {
    if (/(?:^|;\s*)c15t=/.test(document.cookie)) return true;
  } catch {
    // ignore
  }
  return false;
}

function syncVendorsFromPreferences(
  preferences: Record<string, boolean>,
): void {
  const granted = preferences.measurement === true;
  // GA is opt-out (collected by default, see the Consent Mode bootstrap in
  // app/layout.tsx), while c15t defaults measurement to false. Syncing the
  // init replay would deny every new visitor before they choose and zero
  // out all pageviews — so denials sync only once a choice is persisted.
  // Grants always sync (explicit accept or restored return-visitor state).
  if (!shouldPropagateConsentDecision(granted, hasStoredConsentChoice()))
    return;
  setMeasurementConsent(granted);
}

export function ConsentManagerClient({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientSideOptionsProvider
      callbacks={{
        onConsentSet({ preferences }) {
          syncVendorsFromPreferences(preferences);
        },
      }}
    >
      {children}
    </ClientSideOptionsProvider>
  );
}
