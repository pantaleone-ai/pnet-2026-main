import { describe, expect, it } from "vitest";

import { getEmbedLoader } from "./embed-loader";

describe("getEmbedLoader", () => {
  it("phones home to the ping endpoint and opens the hosted page", () => {
    const js = getEmbedLoader();
    expect(js).toContain("/api/embed/ping");
    expect(js).toContain("?embed=1");
    expect(js).toContain("data-public-id");
    expect(js).toContain("encodeURIComponent");
  });

  it("rejects malformed public ids and stays dependency-free", () => {
    const js = getEmbedLoader();
    expect(js).toContain("A-Za-z0-9_-");
    expect(js.length).toBeLessThan(4096);
  });

  it("uses no emoji glyphs in the launcher", () => {
    const js = getEmbedLoader();
    for (const char of js) {
      const code = char.codePointAt(0) ?? 0;
      expect(code < 0x2500 || code > 0x2bff).toBe(true);
    }
  });
});
