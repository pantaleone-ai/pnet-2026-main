import { describe, expect, it } from "vitest";

import { shouldPropagateConsentDecision } from "@/lib/analytics";

// Regression test: c15t's onConsentSet replays on store init with in-memory
// defaults (measurement:false) while persisting nothing. Propagating that
// default denied every new visitor before they chose anything and zeroed
// out all GA pageviews (GA is opt-out). Denials must sync only once a
// real choice is persisted.
describe("shouldPropagateConsentDecision", () => {
  it("propagates grants even with no stored choice (explicit or restored accept)", () => {
    expect(shouldPropagateConsentDecision(true, false)).toBe(true);
    expect(shouldPropagateConsentDecision(true, true)).toBe(true);
  });

  it("skips the init-default denial when nothing is persisted yet", () => {
    expect(shouldPropagateConsentDecision(false, false)).toBe(false);
  });

  it("propagates explicit denials once a choice is persisted", () => {
    expect(shouldPropagateConsentDecision(false, true)).toBe(true);
  });
});
