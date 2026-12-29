import { describe, expect, it } from "vitest";
import { publishLinkedInPost, type LinkedInCredentials } from "./linkedin";

const creds: LinkedInCredentials = {
  accessToken: "li-token",
  personUrn: "urn:li:person:abc123",
};
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

function fakeLinkedInFetch(calls: Array<{ url: string; init?: RequestInit }>): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("card.png")) {
      return new Response(png, { status: 200, headers: { "content-type": "image/png" } });
    }
    if (url.includes("api.linkedin.com/rest/images?action=initializeUpload")) {
      return Response.json({
        value: {
          uploadUrl: "https://upload.linkedin.example/image-upload",
          image: "urn:li:image:img123",
        },
      });
    }
    if (url === "https://upload.linkedin.example/image-upload") {
      return new Response(null, { status: 201 });
    }
    if (url.endsWith("api.linkedin.com/rest/posts")) {
      return new Response(null, {
        status: 201,
        headers: { "x-restli-id": "urn:li:share:987654" },
      });
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

describe("LinkedIn publisher adapter", () => {
  it("uploads the image and creates a feed post", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await publishLinkedInPost({
      text: "A short technical note.",
      imageUrl: "https://www.pantaleone.net/card.png",
      creds,
      fetchImpl: fakeLinkedInFetch(calls),
      version: "202601",
    });
    expect(result).toEqual({
      postId: "urn:li:share:987654",
      permalink: "https://www.linkedin.com/feed/update/urn:li:share:987654/",
      imageUrn: "urn:li:image:img123",
    });
    expect(calls).toHaveLength(4);
    const init = calls[1]!;
    expect(new URL(init.url).hostname).toBe("api.linkedin.com");
    expect(JSON.parse(String(init.init?.body))).toEqual({
      initializeUploadRequest: { owner: creds.personUrn },
    });
    expect((init.init?.headers as Record<string, string>)["LinkedIn-Version"]).toBe("202601");
    expect(calls[2]!.init?.method).toBe("PUT");
    const post = calls[3]!;
    expect(JSON.parse(String(post.init?.body))).toMatchObject({
      author: creds.personUrn,
      commentary: "A short technical note.",
      content: { media: { id: "urn:li:image:img123" } },
      visibility: "PUBLIC",
    });
  });

  it("rejects text above LinkedIn's limit before uploading", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    await expect(
      publishLinkedInPost({
        text: "x".repeat(3001),
        imageUrl: "https://www.pantaleone.net/card.png",
        creds,
        fetchImpl: fakeLinkedInFetch(calls),
      }),
    ).rejects.toThrow(/3000/);
    expect(calls).toHaveLength(0);
  });
});
