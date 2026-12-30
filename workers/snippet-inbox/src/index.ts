import PostalMime, {
  type Address,
  type Email as ParsedEmail,
} from "postal-mime";
import {
  SNIPPET_EMAIL_ADDRESS,
  extractEmailAddress,
  parseSnippetEmail,
  type SnippetEmailPayload,
} from "../../../lib/snippet-email";

const MAX_RAW_BYTES = 1024 * 1024;

export interface SnippetInboxMessage {
  from: string;
  to: string;
  raw: ReadableStream<Uint8Array> | ArrayBuffer;
  rawSize?: number;
  headers: Headers;
}

export interface SnippetInboxEmailSender {
  send(payload: {
    from: string;
    to: string;
    subject: string;
    text: string;
  }): Promise<void>;
}

export interface SnippetInboxEnv {
  GITHUB_TOKEN: string;
  GITHUB_REPO: string;
  INBOX_ADDRESS?: string;
  ALLOWED_SENDERS?: string;
  EMAIL?: SnippetInboxEmailSender;
}

export type SnippetInboxResult =
  | { status: "dispatched"; code: "ok" }
  | { status: "rejected"; code: string }
  | { status: "ignored"; code: string }
  | { status: "failed"; code: string };

function addressText(address: Address | undefined): string {
  if (!address) return "";
  if (address.group) {
    return address.group
      .map((member) => member.address)
      .filter(Boolean)
      .join(", ");
  }
  return address.address ?? "";
}

function parsedFromText(email: ParsedEmail): string {
  if (!email.from) return "";
  return addressText(email.from) || email.from.name || "";
}

function parsedToText(email: ParsedEmail, fallback: string): string {
  const list = (email.to ?? []).map(addressText).filter(Boolean);
  return list.length > 0 ? list.join(", ") : fallback;
}

function headerMap(email: ParsedEmail): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const header of email.headers ?? []) {
    const key = header.key.toLowerCase();
    if (!(key in headers)) headers[key] = header.value;
  }
  return headers;
}

function allowedList(raw: string | undefined): string[] | undefined {
  const values = raw?.split(/[\s,;]+/).map((item) => item.trim()).filter(Boolean);
  return values && values.length > 0 ? values : undefined;
}

async function sendReply(
  env: SnippetInboxEnv,
  to: string,
  subject: string,
  text: string,
): Promise<void> {
  if (!env.EMAIL || !to) {
    console.log("snippet-inbox reply skipped: EMAIL binding or recipient missing");
    return;
  }
  const inbox = env.INBOX_ADDRESS ?? SNIPPET_EMAIL_ADDRESS;
  try {
    await env.EMAIL.send({
      from: `Snippets <${inbox}>`,
      to,
      subject,
      text,
    });
  } catch (error) {
    console.error(
      `snippet-inbox reply failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export async function handleEmailMessage(
  message: SnippetInboxMessage,
  env: SnippetInboxEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<SnippetInboxResult> {
  if (message.rawSize !== undefined && message.rawSize > MAX_RAW_BYTES) {
    return { status: "rejected", code: "too_large" };
  }
  let parsed: ParsedEmail;
  try {
    const raw =
      message.raw instanceof ArrayBuffer
        ? message.raw
        : await new Response(message.raw).arrayBuffer();
    parsed = await PostalMime.parse(raw);
  } catch (error) {
    console.error(
      `snippet-inbox MIME parse failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    await sendReply(
      env,
      message.from,
      "Snippet email could not be parsed",
      "The email could not be parsed. Send a plain-text email with the snippet title as the subject, a short description, a ## heading and one fenced code block.",
    );
    return { status: "rejected", code: "invalid_mime" };
  }

  const from = parsedFromText(parsed) || message.from;
  const to = parsedToText(parsed, message.to);
  const subject = parsed.subject ?? "";
  const payload: SnippetEmailPayload = {
    from,
    to,
    subject,
    text: parsed.text ?? "",
    html: parsed.html ?? "",
    messageId: parsed.messageId ?? message.headers.get("message-id") ?? "",
    threadId: "",
    date: parsed.date ?? new Date().toISOString(),
    headers: headerMap(parsed),
  };
  const result = parseSnippetEmail(payload, {
    allowedSenders: allowedList(env.ALLOWED_SENDERS),
    now: new Date().toISOString(),
    existingSlugs: [],
  });
  const sender = extractEmailAddress(from);
  if (!result.ok) {
    const ignored = !result.reply;
    if (result.reply && sender) {
      await sendReply(
        env,
        sender,
        `Re: ${subject || "Snippet email"} — needs changes`,
        `${result.message}\n\nSend a new email to snippets@pantaleone.net when corrected. Include the snippet title as the subject, a short description, a ## heading and one fenced code block.`,
      );
    }
    if (ignored) return { status: "ignored", code: result.code };
    return { status: "rejected", code: result.code };
  }

  const inbox = env.INBOX_ADDRESS ?? SNIPPET_EMAIL_ADDRESS;
  const githubHeaders = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "pnet-snippet-inbox",
  };
  let dispatchError = "";
  try {
    const response = await fetchImpl(
      `https://api.github.com/repos/${env.GITHUB_REPO}/dispatches`,
      {
        method: "POST",
        headers: githubHeaders,
        body: JSON.stringify({
          event_type: "snippet-email",
          client_payload: payload,
        }),
      },
    );
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`GitHub dispatch ${response.status}: ${body.slice(0, 300)}`);
    }
  } catch (primaryError) {
    dispatchError =
      primaryError instanceof Error ? primaryError.message : String(primaryError);
    console.error(`snippet-inbox GitHub dispatch failed: ${dispatchError}`);
    try {
      const fallback = await fetchImpl(
        `https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/snippet-email.yml/dispatches`,
        {
          method: "POST",
          headers: githubHeaders,
          body: JSON.stringify({
            ref: "main",
            inputs: {
              from: payload.from,
              to: payload.to,
              subject: payload.subject,
              text: payload.text ?? "",
              html: payload.html ?? "",
              message_id: payload.messageId ?? "",
              date: payload.date ?? "",
            },
          }),
        },
      );
      if (!fallback.ok) {
        const body = await fallback.text().catch(() => "");
        throw new Error(`GitHub workflow_dispatch ${fallback.status}: ${body.slice(0, 300)}`);
      }
      console.log("snippet-inbox fallback workflow_dispatch succeeded");
    } catch (fallbackError) {
      const message =
        fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
      console.error(`snippet-inbox GitHub fallback dispatch failed: ${message}`);
      await sendReply(
        env,
        sender,
        "Snippet submission temporarily failed",
        "The snippet email could not be handed to GitHub. Please resend it in a few minutes.",
      );
      return { status: "failed", code: "dispatch_failed" };
    }
  }

  await sendReply(
    env,
    sender,
    `Snippet received: ${result.draft.title}`,
    [
      `Received your snippet "${result.draft.title}".`,
      "",
      "A pull request will be opened. It will auto-merge after the required checks pass, then publish the snippet and queue its social cards.",
      `From: ${inbox}`,
    ].join("\n"),
  );
  return { status: "dispatched", code: "ok" };
}

const worker = {
  async email(message: SnippetInboxMessage, env: SnippetInboxEnv): Promise<void> {
    await handleEmailMessage(message, env);
  },
};

export default worker;
