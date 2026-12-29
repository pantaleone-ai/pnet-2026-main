import { describe, expect, it } from "vitest";
import {
  oauth1Authorization,
  publishXPost,
  type XCredentials,
} from "./x";

const creds: XCredentials = {
  apiKey: "key",
  apiSecret: "secret",
  accessToken: "token",
  accessTokenSecret: "token-secret",
};

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fakeXFetch(calls: Array<{ url: string; init?: RequestInit }>): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("/card.png")) {
      return new Response(png, { status: 200, headers: { "content-type": "image/png" } });
    }
    if (url.includes("/1.1/media/upload.json")) {
      return Response.json({ media_id_string: "media-123" });
    }
    if (url.endsWith("/2/tweets")) {
      return Response.json({ data: { id: "tweet-456" } });
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

describe("X publisher adapter", () => {
  it("builds a deterministic OAuth 1.0a authorization header", () => {
    const header = oauth1Authorization("POST", "https://api.x.com/2/tweets", creds, {
      nonce: "fixed-nonce",
      timestamp: "1700000000",
    });
    expect(header).toContain('oauth_consumer_key="key"');
    expect(header).toContain('oauth_signature_method="HMAC-SHA1"');
    expect(header).toContain('oauth_nonce="fixed-nonce"');
    expect(header).toContain("oauth_signature=");
    expect(header).not.toContain("secret");
  });

  it("uploads the image and publishes the post with its media id", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await publishXPost({
      text: "A short note https://www.pantaleone.net/x",
      imageUrl: "https://www.pantaleone.net/card.png",
      creds,
      fetchImpl: fakeXFetch(calls),
    });
    expect(result).toEqual({
      postId: "tweet-456",
      permalink: "https://x.com/i/web/status/tweet-456",
      mediaId: "media-123",
    });
    expect(calls.map((c) => new URL(c.url).hostname)).toEqual([
      "www.pantaleone.net",
      "upload.twitter.com",
      "api.x.com",
    ]);
    const upload = calls[1]!;
    expect(String(upload.init?.headers && (upload.init.headers as Record<string, string>).Authorization)).toContain(
      "OAuth",
    );
    expect(upload.init?.body).toBeInstanceOf(FormData);
    const tweet = calls[2]!;
    expect(String((tweet.init?.headers as Record<string, string>).Authorization)).toContain("OAuth");
    expect(JSON.parse(String(tweet.init?.body))).toMatchObject({
      text: expect.stringContaining("pantaleone.net"),
      media: { media_ids: ["media-123"] },
    });
  });

  it("fails loudly when media upload returns no id", async () => {
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith(".png")) return new Response(png, { status: 200 });
      if (url.includes("media/upload")) return Response.json({});
      return new Response("unexpected", { status: 500 });
    }) as typeof fetch;
    await expect(
      publishXPost({
        text: "text",
        imageUrl: "https://www.pantaleone.net/card.png",
        creds,
        fetchImpl,
      }),
    ).rejects.toThrow(/media id/i);
  });
});
