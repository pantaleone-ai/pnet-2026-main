import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { middleware } from "./middleware";

function request(path: string, host = "www.pantaleone.net"): NextRequest {
  return new NextRequest(new URL(path, `https://${host}`), {
    headers: { host },
  });
}

function expectRedirect(path: string, location: string) {
  const response = middleware(request(path));
  expect(response.status).toBe(301);
  expect(response.headers.get("location")).toBe(location);
}

describe("middleware legacy redirects", () => {
  it("maps /admin and /agent to their live equivalents", () => {
    expectRedirect("/admin", "https://www.pantaleone.net/login");
    expectRedirect("/agent", "https://www.pantaleone.net/chat");
  });

  it("maps old /shop/apps paths to /shop/ai-apps and preserves suffix + query", () => {
    expectRedirect(
      "/shop/apps/qr-generator-tool?ref=google",
      "https://www.pantaleone.net/shop/ai-apps/qr-generator-tool?ref=google",
    );
    expectRedirect("/shop/apps", "https://www.pantaleone.net/shop/ai-apps");
  });

  it("redirects removed blog slugs to the closest live page", () => {
    expectRedirect(
      "/blog/ai-agency-client-acquisition",
      "https://www.pantaleone.net/services",
    );
    expectRedirect(
      "/blog/ai-agency-pricing-models-2026",
      "https://www.pantaleone.net/services",
    );
    expectRedirect(
      "/blog/ai-agent-vs-traditional-automation",
      "https://www.pantaleone.net/blog/ai-agent-workflows",
    );
  });

  it("redirects renamed snippet slugs to the new slug", () => {
    expectRedirect(
      "/ai-snippets/upsert-a-record-in-ai-engineering",
      "https://www.pantaleone.net/ai-snippets/meta-muse-video-2-is-a-gamechanger",
    );
  });

  it("redirects the apex host to the canonical www host in one hop", () => {
    const response = middleware(request("/blog?ref=search", "pantaleone.net"));
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe(
      "https://www.pantaleone.net/blog?ref=search",
    );
  });

  it("keeps dead legacy prefixes as 410 Gone", () => {
    expect(middleware(request("/p/sV248L8a")).status).toBe(410);
    expect(middleware(request("/tag/mountains")).status).toBe(410);
  });

  it("does not match partial legacy prefixes", () => {
    const response = middleware(request("/shop/apps-extra"));
    expect(response.status).not.toBe(301);
    expect(response.headers.get("location")).toBeNull();
  });
});
