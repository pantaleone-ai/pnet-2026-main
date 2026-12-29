import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { basename, relative, resolve } from "node:path";
import matter from "gray-matter";
import { RENDERER_VERSION, SITE_URL, type SourceType } from "./platforms";

export interface SelectedQuote {
  text: string;
  sourceMarkdown: string;
  sourceStart: number;
  sourceEnd: number;
  score: number;
}

export interface SelectedCode {
  code: string;
  language: string;
  sourceStart: number;
  sourceEnd: number;
  fenceTitle?: string;
}

export interface CardSource {
  sourceType: SourceType;
  slug: string;
  filePath: string;
  relativePath: string;
  title: string;
  description: string;
  canonicalUrl: string;
  sourceVersion: string;
  eligible: boolean;
  eligibilityReason: string;
  frontmatter: Record<string, unknown>;
  quotes: SelectedQuote[];
  code?: SelectedCode;
  statement: string;
}

const FENCE_RE = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;

function sha256(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function plainInlineMarkdown(value: string): string {
  return value
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+?)\*\*/g, "$1")
    .replace(/\*([^*\s](?:[^*]*?[^*\s])?)\*/g, "$1");
}

/** Presentation-only normalization used to verify a quotation. Words and punctuation must stay unchanged. */
export function normalizeQuote(value: string): string {
  return normalizeWhitespace(plainInlineMarkdown(value));
}

export function verifyQuote(sourceMarkdown: string, quote: string): boolean {
  const expected = normalizeQuote(sourceMarkdown);
  const actual = normalizeQuote(quote);
  return expected.length > 0 && expected === actual;
}

function codeBlocks(body: string): Array<{
  info: string;
  raw: string;
  start: number;
  end: number;
}> {
  const blocks: Array<{ info: string; raw: string; start: number; end: number }> =
    [];
  for (const match of body.matchAll(FENCE_RE)) {
    const info = (match[1] ?? "").trim();
    const captured = match[2] ?? "";
    const raw = captured.endsWith("\n") ? captured.slice(0, -1) : captured;
    const start = (match.index ?? 0) + match[0].indexOf(captured);
    blocks.push({ info, raw, start, end: start + captured.length });
  }
  return blocks;
}

function parseCodeFence(block: { info: string; raw: string; start: number }): SelectedCode {
  const title = block.info.match(/title="([^"]+)"/)?.[1];
  const language = (block.info.replace(/title="[^"]*"/, "").trim().split(/\s+/)[0] ?? "text") || "text";
  return {
    code: block.raw,
    language,
    sourceStart: block.start,
    sourceEnd: block.start + block.raw.length,
    ...(title ? { fenceTitle: title } : {}),
  };
}

interface ParagraphCandidate {
  raw: string;
  text: string;
  start: number;
  end: number;
  score: number;
}

const TECH_TERMS =
  /\b(api|agent|agents|architecture|cache|cloudflare|code|config|database|deploy|d1|edge|function|http|llm|mcp|model|next\.?js|node|queue|rag|request|response|runtime|server|sql|state|stream|token|tool|typescript|vector|worker|workers)\b/i;

function paragraphScore(text: string, index: number): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 11 || words > 72) return -Infinity;
  let score = 0;
  if (text.length >= 90 && text.length <= 420) score += 3;
  if (TECH_TERMS.test(text)) score += 4;
  if (/\d/.test(text)) score += 1;
  if (/[—–]|:\s/.test(text)) score += 1;
  if (/^(in this|this article|let's|here's|tl;dr)/i.test(text)) score -= 6;
  if (/\?\s*$/.test(text)) score -= 3;
  if (/\b(click|subscribe|buy now|sign up|follow us|read more)\b/i.test(text)) {
    score -= 5;
  }
  if (index === 0) score -= 1;
  return score;
}

function extractCandidateParagraphs(body: string): ParagraphCandidate[] {
  const blocks = codeBlocks(body);
  const candidates: ParagraphCandidate[] = [];
  const paragraphs = body.split(/\n{2,}/);
  let cursor = 0;
  let index = 0;
  for (const chunk of paragraphs) {
    const start = cursor + chunk.search(/\S/);
    cursor += chunk.length + (body.slice(cursor + chunk.length).match(/^\n+/)?.[0].length ?? 0);
    const raw = chunk.trim();
    if (!raw) continue;
    const blockStart = start;
    if (blocks.some((b) => blockStart >= b.start - 2 && blockStart <= b.end)) {
      index += 1;
      continue;
    }
    if (
      /^(#|```|---|\*\*\*|>|[-*+] |\d+\. |\||<|!\[)/.test(raw) ||
      /\[[^\]]+\]\([^)]+\)/.test(raw) ||
      /!\[[^\]]*\]\([^)]*\)/.test(raw) ||
      /<\/?[a-z][^>]*>/i.test(raw) ||
      /\|/.test(raw)
    ) {
      index += 1;
      continue;
    }
    const text = normalizeQuote(raw);
    if (!text || text.length < 60) {
      index += 1;
      continue;
    }
    const score = paragraphScore(text, index);
    if (Number.isFinite(score) && score > 0) {
      candidates.push({ raw, text, start: blockStart, end: blockStart + raw.length, score });
    }
    index += 1;
  }
  return candidates;
}

export function selectBlogQuotes(body: string): SelectedQuote[] {
  const candidates = extractCandidateParagraphs(body)
    .filter((c) => verifyQuote(c.raw, c.text))
    .sort((a, b) => b.score - a.score || a.start - b.start);
  const chosen: SelectedQuote[] = [];
  for (const candidate of candidates) {
    if (chosen.length >= 2) break;
    if (chosen.some((q) => q.text === candidate.text)) continue;
    chosen.push({
      text: candidate.text,
      sourceMarkdown: candidate.raw,
      sourceStart: candidate.start,
      sourceEnd: candidate.end,
      score: candidate.score,
    });
  }
  return chosen;
}

export function selectSnippetCode(body: string, frontmatterLanguage: string): SelectedCode | undefined {
  const blocks = codeBlocks(body);
  if (blocks.length === 0) return undefined;
  const block = [...blocks].sort((a, b) => b.raw.length - a.raw.length)[0]!;
  if (!block.raw.trim()) return undefined;
  const parsed = parseCodeFence(block);
  const language = frontmatterLanguage.trim() || parsed.language;
  return { ...parsed, language, code: block.raw };
}

export function splitCodeIntoPages(code: string, maxLines: number): string[] {
  if (!code) return [];
  if (maxLines <= 0) return [code];
  const lines = code.split("\n");
  const pages: string[] = [];
  for (let i = 0; i < lines.length; i += maxLines) {
    pages.push(lines.slice(i, i + maxLines).join("\n"));
  }
  return pages;
}

export function loadContentFile(rootDir: string, file: string): CardSource {
  const absolute = resolve(rootDir, file);
  const text = readFileSync(absolute, "utf8");
  const parsed = matter(text);
  const data = parsed.data as Record<string, unknown>;
  const sourceType: SourceType =
    typeof data.language === "string" && Array.isArray(data.topics)
      ? "snippet"
      : "blog";
  const slug = basename(absolute).replace(/\.mdx?$/i, "");
  const title = asString(data.title).trim() || slug;
  const description = asString(data.description).trim();
  const canonicalUrl =
    sourceType === "blog"
      ? `${SITE_URL}/blog/${slug}`
      : `${SITE_URL}/ai-snippets/${slug}`;
  const socialCards = data.socialCards;
  const status = asString(data.status).trim();
  const eligible =
    sourceType === "blog"
      ? socialCards === true
      : (status === "" || status === "published") && socialCards !== false;
  const eligibilityReason = eligible
    ? ""
    : sourceType === "blog"
      ? "blog cards require frontmatter socialCards: true"
      : status && status !== "published"
        ? `snippet status is ${status}`
        : "frontmatter socialCards is false";

  const quotes = sourceType === "blog" ? selectBlogQuotes(parsed.content) : [];
  const code =
    sourceType === "snippet"
      ? selectSnippetCode(parsed.content, asString(data.language))
      : undefined;

  return {
    sourceType,
    slug,
    filePath: absolute,
    relativePath: relative(rootDir, absolute),
    title,
    description,
    canonicalUrl,
    sourceVersion: sha256(readFileSync(absolute)).slice(0, 16),
    eligible,
    eligibilityReason,
    frontmatter: data,
    quotes,
    ...(code ? { code } : {}),
    statement: description,
  };
}

export function loadContentBySlug(
  rootDir: string,
  sourceType: SourceType,
  slug: string,
): CardSource {
  const dir =
    sourceType === "blog"
      ? "features/blog/content"
      : "features/ai-snippets/content";
  const file = `${dir}/${slug}.mdx`;
  try {
    if (!statSync(resolve(rootDir, file)).isFile()) throw new Error("not a file");
  } catch {
    throw new Error(`content not found: ${sourceType}/${slug}`);
  }
  return loadContentFile(rootDir, file);
}

export function computeCardKey(source: CardSource): string {
  const payload = JSON.stringify({
    renderer: RENDERER_VERSION,
    sourceType: source.sourceType,
    title: source.title,
    description: source.description,
    quotes: source.quotes.map((q) => q.text),
    code: source.code?.code ?? "",
    language: source.code?.language ?? "",
  });
  return sha256(payload).slice(0, 12);
}
