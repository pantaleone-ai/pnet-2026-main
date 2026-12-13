import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Regression test: GA4 showed zero data despite a correct tag + consent
// because gtag's beacon transport posts hits to https://www.google.com/g/collect
// (and analytics.google.com variants), which connect-src did not allow.
// sendBeacon() to a CSP-blocked URL returns true while queueing, so the
// browser silently drops every hit with no fallback and no console error.
// Google's required allowlist (no Ads features):
// https://developers.google.com/tag-platform/security/guides/csp
// connect-src must keep www.googletagmanager.com, *.google-analytics.com
// AND *.google.com or collection is dead on arrival.
describe("Content-Security-Policy connect-src (GA4 collection)", () => {
  const config = readFileSync(join(process.cwd(), "next.config.mjs"), "utf8");
  const match = config.match(/connect-src ([^"]+)/);
  expect(match, "connect-src directive must exist in next.config.mjs").not.toBeNull();
  const connectSrc = match![1];

  it.each([
    "https://www.googletagmanager.com",
    "https://*.google-analytics.com",
    "https://*.google.com",
  ])("allows %s", (host) => {
    expect(connectSrc).toContain(host);
  });
});
