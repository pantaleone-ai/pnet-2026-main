import { createHash } from "node:crypto";
import {
  NodeType,
  parse as parseHtml,
  type HTMLElement,
  type Node as HtmlNode,
} from "node-html-parser";
import { stringify as stringifyYaml } from "yaml";
import { AI_SNIPPET_TOPICS } from "../../config/aiSnippets";

export const SNIPPET_EMAIL_ADDRESS = "snippets@pantaleone.net";
export const DEFAULT_ALLOWED_SENDERS = [
  "matt@pantaleone.net",
  "mattpantaleone@gmail.com",
] as const;
export const MAX_EMAIL_BYTES = 50 * 1024;

export interface SnippetEmailPayload {
  from: string;
  to: string;
  subject: string;
  text?: string;
  html?: string;
  messageId?: string;
  threadId?: string;
  date?: string;
  headers?: Record<string, string>;
}

export interface ParseSnippetEmailOptions {
  allowedSenders?: string[];
  now?: string;
  existingSlugs?: Iterable<string>;
  author?: string;
  status?: "published" | "draft";
}

export type SnippetEmailErrorCode =
  | "invalid_payload"
  | "sender_not_allowed"
  | "ignored_automated"
  | "reply_or_forward"
  | "missing_message_id"
  | "missing_subject"
  | "missing_body"
  | "too_large"
  | "missing_description"
  | "missing_language"
  | "missing_code"
  | "missing_heading"
  | "unsafe_mdx"
  | "invalid_topic"
  | "invalid_related"
  | "slug_collision";

export type ParseSnippetEmailResult =
  | { ok: true; draft: SnippetDraft }
  | { ok: false; code: SnippetEmailErrorCode; message: string; reply: boolean };

export interface SnippetDraft {
  title: string;
  slug: string;
  description: string;
  language: string;
  topics: string[];
  related: string[];
  date: string;
  frontmatter: Record<string, unknown>;
  body: string;
  markdown: string;
  messageId: string;
  messageIdHash: string;
  branchName: string;
}

const BLOCK_TAGS = new Set([
  "p", "div", "li", "tr", "ul", "ol", "table", "section", "article",
  "h1", "h2", "h3", "h4", "h5", "h6", "hr",
]);

const LANGUAGE_ALIASES: Record<string, string> = {
  ts: "typescript",
  typescript: "typescript",
  js: "javascript",
  javascript: "javascript",
  jsx: "jsx",
  tsx: "tsx",
  py: "python",
  python: "python",
  sh: "bash",
  shell: "bash",
  bash: "bash",
  zsh: "bash",
  yml: "yaml",
  yaml: "yaml",
  md: "markdown",
  markdown: "markdown",
  sql: "sql",
  json: "json",
  css: "css",
  html: "html",
  go: "go",
  rust: "rust",
  rs: "rust",
  java: "java",
  csharp: "csharp",
  cpp: "cpp",
  text: "text",
};

const TOPIC_KEYWORDS: Array<[string, RegExp]> = [
  ["cloudflare", /\b(cloudflare|workers?|d1|r2|kv|wrangler|durable objects?)\b/i],
  ["ai-engineering", /\b(ai|llm|agent|rag|mcp|prompt|openai|claude|gemini|embedding)\b/i],
  ["nextjs", /\b(next\.?js|app router|route handler|server component|react)\b/i],
  ["automation", /\b(n8n|webhook|automation|workflow|retry|dispatch)\b/i],
  ["data-engineering", /\b(sql|database|drizzle|postgres|sqlite|query|data pipeline)\b/i],
  ["developer-tooling", /\b(cli|script|shell|bash|git|ci|test|lint|typescript)\b/i],
];

const ALLOWED_TOPICS: Set<string> = new Set(
  AI_SNIPPET_TOPICS.map((topic) => topic.slug),
);

function normalizeNewlines(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

function emailAddress(value: string): string {
  const angle = value.match(/<([^>]+)>/);
  return (angle?.[1] ?? value).trim().toLowerCase();
}

export function extractEmailAddress(value: string): string {
  return emailAddress(value);
}

function headerValue(headers: Record<string, string> | undefined, key: string): string {
  if (!headers) return "";
  const found = Object.entries(headers).find(
    ([name]) => name.toLowerCase() === key.toLowerCase(),
  )?.[1];
  return typeof found === "string" ? found.trim().toLowerCase() : "";
}

function htmlNodeToText(node: HtmlNode): string {
  if (node.nodeType === NodeType.TEXT_NODE) return node.textContent;
  if (node.nodeType !== NodeType.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const tag = (el.rawTagName ?? "").toLowerCase();
  if (!tag) return (el.childNodes ?? []).map(htmlNodeToText).join("");
  if (tag === "br") return "\n";
  if (tag === "pre") {
    const code = el.querySelector("code");
    const classes = `${el.getAttribute("class") ?? ""} ${code?.getAttribute("class") ?? ""}`;
    const match = classes.match(/(?:language|lang)-([a-z0-9+#.-]+)/i);
    const language = (match?.[1] ?? "").trim();
    const codeText = normalizeNewlines(el.textContent)
      .replace(/\n+$/, "")
      .replace(/^\n+/, "");
    return `\n\n\`\`\`${language}\n${codeText}\n\`\`\`\n\n`;
  }
  const inner = (el.childNodes ?? []).map(htmlNodeToText).join("");
  const heading = tag.match(/^h([1-6])$/);
  if (heading) {
    return `\n${"#".repeat(Number(heading[1]))} ${inner.trim()}\n`;
  }
  return BLOCK_TAGS.has(tag) ? `\n${inner}\n` : inner;
}

export function htmlToText(html: string): string {
  const preBlocks: Array<{ language: string; code: string }> = [];
  const withPlaceholders = html.replace(
    /<pre\b[^>]*>([\s\S]*?)<\/pre>/gi,
    (_full, inner: string) => {
      const language =
        inner.match(/(?:language|lang)-([a-z0-9+#.-]+)/i)?.[1] ?? "";
      const withBreaks = inner.replace(/<br\s*\/?>/gi, "\n");
      const code = parseHtml(`<div>${withBreaks}</div>`)
        .textContent.replace(/\r\n?/g, "\n")
        .replace(/^\n+|\n+$/g, "");
      const id = preBlocks.length;
      preBlocks.push({ language: language.trim(), code });
      return `\n\nPREBLOCKTOKEN${id}END\n\n`;
    },
  );
  const root = parseHtml(withPlaceholders);
  for (const selector of [
    "script",
    "style",
    "blockquote",
    ".gmail_quote",
    ".gmail_signature",
    "#signature",
  ]) {
    for (const node of root.querySelectorAll(selector)) node.remove();
  }
  const text = normalizeNewlines(htmlNodeToText(root))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text
    .replace(/PREBLOCKTOKEN(\d+)END/g, (_match, id: string) => {
      const block = preBlocks[Number(id)];
      if (!block) return "";
      return `\`\`\`${block.language}\n${block.code}\n\`\`\``;
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripQuotedHistory(text: string): string {
  const lines = normalizeNewlines(text).split("\n");
  const kept: string[] = [];
  let inFence = false;
  let lastFenceLine = -1;
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      if (inFence) lastFenceLine = kept.length;
      kept.push(line);
      continue;
    }
    if (inFence) {
      kept.push(line);
      continue;
    }
    if (
      /^\s*(On .+ wrote:|-----\s*Original Message\s*-----|Begin forwarded message:)/i.test(
        line,
      )
    ) {
      break;
    }
    if (/^\s*>/.test(line)) continue;
    kept.push(line);
  }
  let result = kept.join("\n");
  const linesAfterFences = result.split("\n");
  const lastFence = linesAfterFences.reduce(
    (last, line, index) => (/^\s*```/.test(line) ? index : last),
    lastFenceLine,
  );
  for (let i = Math.max(0, lastFence + 1); i < linesAfterFences.length; i += 1) {
    if (/^(--\s*|Sent from my (iPhone|iPad|Android).*)$/i.test(linesAfterFences[i]!.trim())) {
      result = linesAfterFences.slice(0, i).join("\n");
      break;
    }
  }
  return result.replace(/\n{3,}/g, "\n\n").trim();
}

function normalizeLanguage(raw: string): string {
  const clean = raw.trim().toLowerCase();
  return LANGUAGE_ALIASES[clean] ?? clean.replace(/[^a-z0-9+#.-]/g, "");
}

export function deriveSnippetSlug(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

function parseMetadata(lines: string[]): {
  fields: Record<string, string>;
  rest: string[];
} {
  const fields: Record<string, string> = {};
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!.trim();
    if (!line) {
      i += 1;
      continue;
    }
    const match = line.match(/^(Description|Topics|Language|Related):\s*(.*)$/i);
    if (!match) break;
    fields[match[1]!.toLowerCase()] = match[2]!.trim();
    i += 1;
  }
  while (i < lines.length && !lines[i]!.trim()) i += 1;
  return { fields, rest: lines.slice(i) };
}

function clipDescription(value: string, max = 300): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1).trimEnd();
  const boundary = sliced.lastIndexOf(" ");
  return `${sliced.slice(0, boundary > max * 0.6 ? boundary : sliced.length).trimEnd()}…`;
}

function deriveDescription(rest: string[], subject: string): string {
  let inFence = false;
  let firstHeading = "";
  let firstProse = "";
  const paragraph: string[] = [];
  for (const raw of rest) {
    const line = raw.trim();
    if (/^```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence || !line) {
      if (paragraph.length > 0 && !inFence) {
        firstProse = paragraph.join(" ");
        break;
      }
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      if (paragraph.length > 0) {
        firstProse = paragraph.join(" ");
        break;
      }
      if (!firstHeading) firstHeading = heading[1]!.trim();
      continue;
    }
    if (!firstHeading && paragraph.length === 0) {
      paragraph.push(line);
    } else if (firstHeading && !firstProse) {
      paragraph.push(line);
    }
  }
  if (!firstProse && paragraph.length > 0) firstProse = paragraph.join(" ");
  const candidate =
    firstProse && firstProse.length >= 20
      ? firstProse
      : firstHeading || firstProse || subject;
  return clipDescription(candidate);
}

function extractDescription(
  fields: Record<string, string>,
  rest: string[],
  subject: string,
): { description: string; bodyLines: string[] } {
  if (fields.description) {
    return { description: fields.description, bodyLines: rest };
  }
  let i = 0;
  const paragraph: string[] = [];
  while (i < rest.length) {
    const line = rest[i]!.trim();
    if (!line) {
      if (paragraph.length > 0) break;
      i += 1;
      continue;
    }
    if (/^##\s/.test(line) || /^```/.test(line)) break;
    paragraph.push(line);
    i += 1;
  }
  while (i < rest.length && !rest[i]!.trim()) i += 1;
  if (paragraph.length > 0) {
    return {
      description: paragraph.join(" ").replace(/\s+/g, " ").trim(),
      bodyLines: rest.slice(i),
    };
  }
  return {
    description: deriveDescription(rest, subject),
    bodyLines: rest,
  };
}

function codeFences(body: string): Array<{ info: string; code: string }> {
  const fences: Array<{ info: string; code: string }> = [];
  const re = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;
  for (const match of body.matchAll(re)) {
    fences.push({ info: (match[1] ?? "").trim(), code: match[2] ?? "" });
  }
  return fences;
}

function normalizeFenceInfo(body: string): string {
  return body.replace(/^```([^\n]*)$/gm, (full, info: string) => {
    const first = info.trim().split(/\s+/)[0] ?? "";
    if (!first) return full;
    const normalized = normalizeLanguage(first);
    const remainder = info.trim().slice(first.length).trim();
    return `\`\`\`${normalized}${remainder ? ` ${remainder}` : ""}`;
  });
}

function unsafeMdx(body: string): boolean {
  const withoutFences = body.replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, "");
  const withoutInline = withoutFences.replace(/`[^`\n]+`/g, "");
  return (
    /<\/?[A-Za-z][^>]*>/.test(withoutInline) ||
    /^\s*(import|export)\s/m.test(withoutInline)
  );
}

function inferTopics(text: string): string[] {
  const found = TOPIC_KEYWORDS.filter(([, pattern]) => pattern.test(text)).map(
    ([topic]) => topic,
  );
  if (found.length === 0) return ["developer-tooling"];
  return found.slice(0, 3);
}

function error(
  code: SnippetEmailErrorCode,
  message: string,
  reply = true,
): ParseSnippetEmailResult {
  return { ok: false, code, message, reply };
}

export function parseSnippetEmail(
  payload: SnippetEmailPayload,
  options: ParseSnippetEmailOptions = {},
): ParseSnippetEmailResult {
  if (!payload || typeof payload.from !== "string" || typeof payload.to !== "string") {
    return error("invalid_payload", "Email payload is missing sender or recipient.");
  }
  const allowed = new Set(
    (options.allowedSenders?.length
      ? options.allowedSenders
      : [...DEFAULT_ALLOWED_SENDERS]
    ).map(emailAddress),
  );
  const from = emailAddress(payload.from);
  if (!allowed.has(from)) {
    return error("sender_not_allowed", "Sender is not on the snippet email allowlist.", false);
  }
  if (
    payload.to.toLowerCase().split(/[,;]/).map((part) => emailAddress(part)).includes(SNIPPET_EMAIL_ADDRESS) === false
  ) {
    return error("invalid_payload", `Message was not addressed to ${SNIPPET_EMAIL_ADDRESS}.`, false);
  }
  const autoSubmitted = headerValue(payload.headers, "auto-submitted");
  const precedence = headerValue(payload.headers, "precedence");
  if (
    (autoSubmitted && autoSubmitted !== "no") ||
    ["bulk", "list", "junk"].includes(precedence) ||
    /^(mailer-daemon|postmaster)@/.test(from)
  ) {
    return error("ignored_automated", "Automated or bounce message ignored.", false);
  }
  const subject = normalizeNewlines(payload.subject ?? "").replace(/\s+/g, " ").trim();
  if (!subject) return error("missing_subject", "Email subject must contain the snippet title.");
  if (/^(re|fwd?|aw|wg)\s*:/i.test(subject)) {
    return error(
      "reply_or_forward",
      "Reply/forward subjects are not accepted. Send a new email with the snippet title as the subject.",
    );
  }
  if (subject.length > 120) {
    return error("missing_subject", "Snippet title must be 120 characters or fewer.");
  }
  const messageId = (payload.messageId ?? "").trim();
  if (!messageId) {
    return error("missing_message_id", "Email payload is missing its Gmail message ID.", false);
  }
  const rawText = payload.text ?? "";
  const rawHtml = payload.html ?? "";
  if (Buffer.byteLength(rawText) + Buffer.byteLength(rawHtml) > MAX_EMAIL_BYTES) {
    return error("too_large", "Email is larger than the 50 KB snippet limit.");
  }
  const source = rawText.trim() ? normalizeNewlines(rawText) : htmlToText(rawHtml);
  if (!source.trim()) return error("missing_body", "Email body is empty.");
  const cleanedText = stripQuotedHistory(source);
  if (unsafeMdx(cleanedText)) {
    return error(
      "unsafe_mdx",
      "MDX imports, exports, JSX components and raw HTML are not allowed. Use Markdown prose and fenced code only.",
    );
  }
  const lines = cleanedText.split("\n");
  const { fields, rest } = parseMetadata(lines);
  const { description, bodyLines } = extractDescription(fields, rest, subject);
  const cleanDescription = description.replace(/\s+/g, " ").trim();
  if (!cleanDescription) {
    return error(
      "missing_description",
      "Add a `Description: ...` line or begin the body with a short summary paragraph.",
    );
  }
  let body = bodyLines.join("\n").replace(/[ \t]+\n/g, "\n").trim();
  if (!body) return error("missing_body", "Email body has no snippet content.");
  if (!/^##\s+\S/.test(body)) {
    return error(
      "missing_heading",
      "Start the snippet body with a specific `##` heading that adds context to the title.",
    );
  }
  const fences = codeFences(body);
  if (fences.length === 0 || !fences.some((fence) => fence.code.trim().length > 0)) {
    return error("missing_code", "Email must include at least one fenced code block (```).");
  }
  const fenceLanguage = fences[0]?.info.trim().split(/\s+/)[0] ?? "";
  const rawLanguage = fields.language || fenceLanguage;
  if (!rawLanguage) {
    return error("missing_language", "Add `Language: typescript` or put a language on the first code fence.");
  }
  const language = normalizeLanguage(rawLanguage);
  if (!language) {
    return error("missing_language", "Could not determine the snippet language.");
  }
  body = normalizeFenceInfo(body);
  let topics: string[];
  if (fields.topics) {
    topics = [...new Set(fields.topics.split(/[\s,]+/).filter(Boolean).map((t) => t.toLowerCase()))];
    const invalid = topics.filter((topic) => !ALLOWED_TOPICS.has(topic));
    if (invalid.length > 0) {
      return error(
        "invalid_topic",
        `Unknown topic(s): ${invalid.join(", ")}. Allowed: ${["cloudflare", "ai-engineering", "nextjs", "automation", "data-engineering", "developer-tooling"].join(", ")}.`,
      );
    }
  } else {
    topics = inferTopics(`${subject}\n${cleanDescription}\n${body}`);
  }
  let related: string[] = [];
  if (fields.related) {
    related = [...new Set(fields.related.split(/[\s,]+/).filter(Boolean))];
    const existing = new Set(options.existingSlugs ?? []);
    const missing = related.filter((slug) => !existing.has(slug));
    if (missing.length > 0) {
      return error(
        "invalid_related",
        `Related snippet slug(s) not found: ${missing.join(", ")}. Add the snippet first or remove the Related line.`,
      );
    }
  }
  const slug = deriveSnippetSlug(subject);
  if (!slug) return error("invalid_payload", "Subject does not produce a valid slug.");
  const existing = new Set(options.existingSlugs ?? []);
  if (existing.has(slug)) {
    return error(
      "slug_collision",
      `Snippet "${slug}" already exists. Use a different subject or update the existing snippet in a PR.`,
    );
  }
  const parsedDate = new Date(payload.date ?? options.now ?? Date.now());
  const now = new Date(options.now ?? Date.now());
  const dateSource = Number.isNaN(parsedDate.getTime()) ? now : parsedDate;
  const date = dateSource.toISOString().slice(0, 10);
  const frontmatter: Record<string, unknown> = {
    title: subject,
    description: cleanDescription,
    date,
    updatedAt: date,
    status: options.status ?? "published",
    author: options.author ?? "Matt Pantaleone",
    language,
    topics,
    difficulty: "intermediate",
    ...(related.length > 0 ? { related: { snippets: related } } : {}),
  };
  const yaml = stringifyYaml(frontmatter, {
    defaultStringType: "QUOTE_DOUBLE",
    defaultKeyType: "PLAIN",
  }).trimEnd();
  const markdown = `---\n${yaml}\n---\n\n${body}\n`;
  const messageIdHash = createHash("sha256").update(messageId).digest("hex").slice(0, 8);
  return {
    ok: true,
    draft: {
      title: subject,
      slug,
      description: cleanDescription,
      language,
      topics,
      related,
      date,
      frontmatter,
      body,
      markdown,
      messageId,
      messageIdHash,
      branchName: `snippet-email/${messageIdHash}-${slug}`,
    },
  };
}
