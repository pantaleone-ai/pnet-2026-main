import { describe, expect, it } from "vitest";
import {
  handleEmailMessage,
  type SnippetInboxEnv,
  type SnippetInboxMessage,
} from "./index";

function rawEmail(opts: {
  from?: string;
  to?: string;
  subject?: string;
  messageId?: string;
  body?: string;
  extraHeaders?: string;
} = {}): string {
  return [
    `From: ${opts.from ?? "Matt <matt@pantaleone.net>"}`,
    `To: ${opts.to ?? "snippets@pantaleone.net"}`,
    `Subject: ${opts.subject ?? "Example email snippet"}`,
    `Message-ID: ${opts.messageId ?? "<worker-test-1@example.com>"}`,
    "Date: Tue, 29 Dec 2026 10:00:00 +0000",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    ...(opts.extraHeaders ? [opts.extraHeaders] : []),
    "",
    opts.body ??
      [
        "Description: A short description from an email.",
        "Topics: developer-tooling",
        "",
        "## Keep it reviewed",
        "",
        "A prose paragraph.",
        "",
        "```ts",
        "const reviewed = true;",
        "```",
      ].join("\n"),
  ].join("\r\n");
}

function message(raw: string): SnippetInboxMessage {
  return {
    from: "matt@pantaleone.net",
    to: "snippets@pantaleone.net",
    rawSize: Buffer.byteLength(raw),
    raw: new Response(raw).body!,
    headers: new Headers(),
  };
}

function env(overrides: Partial<SnippetInboxEnv> = {}) {
  const sent: Array<{ from: string; to: string; subject: string; text: string }> = [];
  const e: SnippetInboxEnv = {
    GITHUB_TOKEN: "test-token",
    GITHUB_REPO: "pantaleone-ai/pnet-2026-main",
    INBOX_ADDRESS: "snippets@pantaleone.net",
    ALLOWED_SENDERS: "matt@pantaleone.net,mattpantaleone@gmail.com",
    EMAIL: {
      async send(payload) {
        sent.push(payload);
      },
    },
    ...overrides,
  };
  return { e, sent };
}

function fakeFetch(calls: Array<{ url: string; init?: RequestInit }>, status = 204): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response(null, { status });
  }) as typeof fetch;
}

describe("snippet-inbox Worker", () => {
  it("validates and dispatches a valid allowlisted email", async () => {
    const { e, sent } = env();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await handleEmailMessage(
      message(rawEmail()),
      e,
      fakeFetch(calls),
    );
    expect(result).toEqual({ status: "dispatched", code: "ok" });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(
      "https://api.github.com/repos/pantaleone-ai/pnet-2026-main/dispatches",
    );
    const body = JSON.parse(String(calls[0]!.init?.body)) as {
      event_type: string;
      client_payload: { from: string; to: string; subject: string };
    };
    expect(body.event_type).toBe("snippet-email");
    expect(body.client_payload.from).toBe("matt@pantaleone.net");
    expect(body.client_payload.to).toBe("snippets@pantaleone.net");
    expect(body.client_payload.subject).toBe("Example email snippet");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toContain("Example email snippet");
    const auth = (calls[0]!.init?.headers as Record<string, string>).Authorization;
    expect(auth).toBe("Bearer test-token");
    expect((calls[0]!.init?.headers as Record<string, string>)["User-Agent"]).toBe(
      "pnet-snippet-inbox",
    );
  });

  it("falls back to workflow_dispatch when repository_dispatch is rejected", async () => {
    const { e, sent } = env();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fallbackFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.endsWith("/actions/workflows/snippet-email.yml/dispatches")) {
        return new Response(null, { status: 204 });
      }
      return new Response("Request forbidden", { status: 403 });
    }) as typeof fetch;
    const result = await handleEmailMessage(message(rawEmail()), e, fallbackFetch);
    expect(result).toEqual({ status: "dispatched", code: "ok" });
    expect(calls).toHaveLength(2);
    expect(calls[1]!.url).toBe(
      "https://api.github.com/repos/pantaleone-ai/pnet-2026-main/actions/workflows/snippet-email.yml/dispatches",
    );
    const fallbackBody = JSON.parse(String(calls[1]!.init?.body)) as {
      ref: string;
      inputs: Record<string, string>;
    };
    expect(fallbackBody.ref).toBe("main");
    expect(fallbackBody.inputs.subject).toBe("Example email snippet");
    expect(fallbackBody.inputs.from).toBe("matt@pantaleone.net");
    expect(fallbackBody.inputs.message_id).toBe("<worker-test-1@example.com>");
    expect(sent).toHaveLength(1);
  });

  it("rejects malformed snippets and replies with actionable guidance", async () => {
    const { e, sent } = env();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await handleEmailMessage(
      message(rawEmail({ body: "Description: no code here.\n\n## A heading" })),
      e,
      fakeFetch(calls),
    );
    expect(result).toMatchObject({ status: "rejected", code: "missing_code" });
    expect(calls).toHaveLength(0);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toContain("needs changes");
    expect(sent[0]!.text).toContain("at least one fenced code block");
  });

  it("drops unknown senders without dispatch or reply", async () => {
    const { e, sent } = env();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await handleEmailMessage(
      message(rawEmail({ from: "attacker@example.com" })),
      e,
      fakeFetch(calls),
    );
    expect(result).toMatchObject({ status: "ignored", code: "sender_not_allowed" });
    expect(calls).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("ignores automated messages", async () => {
    const { e, sent } = env();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await handleEmailMessage(
      message(rawEmail({ extraHeaders: "Auto-Submitted: auto-replied" })),
      e,
      fakeFetch(calls),
    );
    expect(result).toMatchObject({ status: "ignored", code: "ignored_automated" });
    expect(calls).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("replies with a temporary failure when GitHub dispatch fails", async () => {
    const { e, sent } = env();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await handleEmailMessage(
      message(rawEmail()),
      e,
      fakeFetch(calls, 500),
    );
    expect(result).toMatchObject({ status: "failed", code: "dispatch_failed" });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toContain("temporarily failed");
    expect(sent[0]!.text).toContain("resend");
  });

  it("does not lose a valid email if the acknowledgement send fails", async () => {
    const { e } = env({
      EMAIL: {
        async send() {
          throw new Error("E_RECIPIENT_NOT_ALLOWED");
        },
      },
    });
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const result = await handleEmailMessage(
      message(rawEmail()),
      e,
      fakeFetch(calls),
    );
    expect(result).toEqual({ status: "dispatched", code: "ok" });
    expect(calls).toHaveLength(1);
  });

  it("rejects oversized raw messages before parsing", async () => {
    const { e, sent } = env();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const raw = rawEmail();
    const oversized: SnippetInboxMessage = {
      ...message(raw),
      rawSize: 2 * 1024 * 1024,
    };
    const result = await handleEmailMessage(oversized, e, fakeFetch(calls));
    expect(result).toMatchObject({ status: "rejected", code: "too_large" });
    expect(calls).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });
});
