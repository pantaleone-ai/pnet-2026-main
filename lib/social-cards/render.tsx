import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { BRAND_HANDLE, BRAND_NAME, PLATFORM_SPECS, type CardTemplate, type NativePlatform } from "./platforms";
import { splitCodeIntoPages, type CardSource } from "./source";

const FONT_DIR = join(process.cwd(), "node_modules/geist/dist/fonts");
const LOGO_PATH = join(process.cwd(), "public/images/p-icon-dark.svg");

type FontWeight = 400 | 500 | 600 | 700;
interface LoadedFont {
  name: string;
  data: ArrayBuffer;
  weight: FontWeight;
  style: "normal";
}

function arrayBuffer(value: Buffer): ArrayBuffer {
  return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) as ArrayBuffer;
}

let fontCache: LoadedFont[] | undefined;
let logoSrc: string | undefined;

function fonts(): LoadedFont[] {
  if (fontCache) return fontCache;
  const spec: Array<{ file: string; name: string; weight: FontWeight }> = [
    { file: "geist-sans/Geist-Regular.ttf", name: "Geist", weight: 400 },
    { file: "geist-sans/Geist-Medium.ttf", name: "Geist", weight: 500 },
    { file: "geist-sans/Geist-SemiBold.ttf", name: "Geist", weight: 600 },
    { file: "geist-sans/Geist-Bold.ttf", name: "Geist", weight: 700 },
    { file: "geist-mono/GeistMono-Regular.ttf", name: "Geist Mono", weight: 400 },
    { file: "geist-mono/GeistMono-Medium.ttf", name: "Geist Mono", weight: 500 },
  ];
  fontCache = spec.map((f) => ({
    name: f.name,
    data: arrayBuffer(readFileSync(join(FONT_DIR, f.file))),
    weight: f.weight,
    style: "normal" as const,
  }));
  return fontCache;
}

function logoDataUri(): string {
  if (!logoSrc) {
    logoSrc = `data:image/svg+xml;base64,${readFileSync(LOGO_PATH).toString("base64")}`;
  }
  return logoSrc;
}

function countWrappedLines(
  text: string,
  fontSize: number,
  maxWidth: number,
  ratio: number,
): number {
  const maxChars = Math.max(4, Math.floor(maxWidth / (fontSize * ratio)));
  const words = text.trim().split(/\s+/).filter(Boolean);
  let lines = 1;
  let current = 0;
  for (const word of words) {
    const wordLen = word.length;
    if (current === 0) {
      current = wordLen;
    } else if (current + 1 + wordLen <= maxChars) {
      current += 1 + wordLen;
    } else {
      lines += 1;
      current = wordLen;
    }
    while (current > maxChars) {
      lines += 1;
      current -= maxChars;
    }
  }
  return lines;
}

function fitFontSize(
  text: string,
  maxWidth: number,
  maxHeight: number,
  base: number,
  min: number,
  lineHeight: number,
  ratio: number,
): number | null {
  for (let size = base; size >= min; size -= 2) {
    const lines = countWrappedLines(text, size, maxWidth, ratio);
    if (lines * size * lineHeight <= maxHeight) return size;
  }
  return null;
}

function clipped(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

const KEYWORDS: Record<string, Set<string>> = {
  typescript: new Set([
    "async", "await", "break", "case", "catch", "class", "const", "continue", "default",
    "else", "export", "extends", "false", "finally", "for", "from", "function", "if",
    "import", "interface", "let", "new", "null", "return", "switch", "throw", "true",
    "try", "type", "undefined", "var", "while",
  ]),
  python: new Set([
    "and", "as", "async", "await", "break", "class", "continue", "def", "elif", "else",
    "except", "False", "finally", "for", "from", "if", "import", "in", "is", "lambda",
    "None", "not", "or", "pass", "return", "True", "try", "while", "with", "yield",
  ]),
  sql: new Set([
    "SELECT", "FROM", "WHERE", "INSERT", "INTO", "VALUES", "UPDATE", "DELETE", "CREATE",
    "TABLE", "ON", "CONFLICT", "DO", "NOTHING", "RETURNING", "JOIN", "LEFT", "GROUP", "BY",
    "ORDER", "LIMIT", "AND", "OR", "AS", "SET", "PRIMARY", "KEY", "DEFAULT",
  ]),
  bash: new Set(["if", "then", "else", "fi", "for", "in", "do", "done", "case", "esac", "function", "export", "local"]),
  json: new Set(["true", "false", "null"]),
  text: new Set(),
};

function languageFamily(language: string): string {
  const l = language.toLowerCase();
  if (l === "typescript" || l === "ts" || l.includes("tsx")) return "typescript";
  if (l.includes("javascript") || l === "js" || l === "jsx") return "typescript";
  if (l.includes("python") || l === "py") return "python";
  if (l.includes("sql")) return "sql";
  if (l.includes("bash") || l.includes("sh") || l.includes("shell") || l.includes("zsh")) return "bash";
  if (l.includes("json")) return "json";
  return "text";
}

export interface CodeToken {
  text: string;
  kind: "plain" | "string" | "comment" | "keyword";
}

export function tokenizeLine(line: string, language: string): CodeToken[] {
  const family = languageFamily(language);
  const comment =
    family === "python" || family === "bash"
      ? "#.*$"
      : family === "sql"
        ? "--.*$"
        : family === "typescript" || family === "json"
          ? "//.*$"
          : "(?!x)x";
  const words = [...(KEYWORDS[family] ?? [])].join("|");
  const keyword = words ? `\\b(?:${words})\\b` : "(?!x)x";
  const re = new RegExp(`"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\`(?:\\\\.|[^\`\\\\])*\`|${comment}|${keyword}`, "g");
  const tokens: CodeToken[] = [];
  let last = 0;
  for (const match of line.matchAll(re)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ text: line.slice(last, index), kind: "plain" });
    const value = match[0];
    tokens.push({
      text: value,
      kind: /^["'`]/.test(value)
        ? "string"
        : value.startsWith("//") || value.startsWith("#") || value.startsWith("--")
          ? "comment"
          : "keyword",
    });
    last = index + value.length;
  }
  if (last < line.length) tokens.push({ text: line.slice(last), kind: "plain" });
  return tokens;
}

export function languageLabel(language: string): string {
  const f = languageFamily(language);
  return f === "typescript" ? "TypeScript" : f === "python" ? "Python" : f === "sql" ? "SQL" : f === "bash" ? "Shell" : f === "json" ? "JSON" : language;
}

function tokenColor(kind: CodeToken["kind"]): string {
  if (kind === "comment") return "#8b8b94";
  if (kind === "string") return "#c7e59b";
  if (kind === "keyword") return "#9ecbff";
  return "#f4f4f5";
}

interface BaseProps {
  platform: NativePlatform;
  source: CardSource;
  brandSize: number;
  logoSize: number;
}

function Frame({
  platform,
  source,
  brandSize,
  logoSize,
  label,
  children,
}: BaseProps & { label: string; children: ReactNode }) {
  const spec = PLATFORM_SPECS[platform];
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#09090b",
        color: "#ffffff",
        padding: spec.padding,
        fontFamily: "Geist",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img
            src={logoDataUri()}
            width={logoSize}
            height={logoSize}
            alt=""
            style={{ width: logoSize, height: logoSize }}
          />
          <span style={{ fontSize: brandSize, fontWeight: 600, letterSpacing: -0.5 }}>
            {BRAND_NAME}
          </span>
        </div>
        <span style={{ fontSize: Math.max(15, brandSize - 5), color: "#a1a1aa" }}>
          {label}
        </span>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", minHeight: 0 }}>
        {children}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 24,
          marginTop: 24,
          color: "#a1a1aa",
          fontSize: spec.titleSize,
        }}
      >
        <span style={{ maxWidth: "72%" }}>{clipped(source.title, 90)}</span>
        <span style={{ color: "#e4e4e7" }}>{BRAND_HANDLE}</span>
      </div>
    </div>
  );
}

function QuoteCard({
  platform,
  source,
  text,
  kind,
}: BaseProps & { text: string; kind: "quote" | "statement" }) {
  const spec = PLATFORM_SPECS[platform];
  const headerH = spec.logoSize + 28 + 28;
  const footerH = spec.titleSize * 2 + 24;
  const maxWidth = spec.width - spec.padding * 2 - 16;
  const maxHeight = spec.height - spec.padding * 2 - headerH - footerH - 32;
  const base = kind === "quote" ? spec.quoteBase : spec.statementBase;
  const min = kind === "quote" ? spec.quoteMin : spec.statementMin;
  const size = fitFontSize(text, maxWidth, maxHeight, base, min, 1.28, kind === "quote" ? 0.56 : 0.53);
  if (!size) return null;
  return (
    <Frame
      platform={platform}
      source={source}
      brandSize={spec.brandSize}
      logoSize={spec.logoSize}
      label={kind === "quote" ? "QUOTE" : source.sourceType === "snippet" ? "FROM THE SNIPPET" : "FROM THE ARTICLE"}
    >
      {kind === "quote" ? (
        <div style={{ display: "flex", fontSize: size * 1.15, lineHeight: 0.8, color: "#71717a", marginBottom: 8 }}>
          “
        </div>
      ) : null}
      <div
        style={{
          fontSize: size,
          lineHeight: 1.28,
          fontWeight: kind === "quote" ? 500 : 600,
          letterSpacing: -1,
          color: "#fafafa",
        }}
      >
        {text}
      </div>
    </Frame>
  );
}

interface CodePage {
  png: Uint8Array;
  index: number;
  fontSize: number;
  lines: number;
}

function codeFontSize(
  platform: NativePlatform,
  code: string,
  showLineNumbers: boolean,
): { size: number; maxLines: number } | null {
  const spec = PLATFORM_SPECS[platform];
  const gutter = showLineNumbers ? 54 : 0;
  const maxWidth = spec.width - spec.padding * 2 - gutter - 8;
  const lines = code.split("\n");
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const headerH = spec.logoSize + 28 + 28;
  const footerH = spec.titleSize * 2 + 24;
  const maxHeight = spec.height - spec.padding * 2 - headerH - footerH - 24;
  for (let size = spec.codeBase; size >= spec.codeMin; size -= 1) {
    const fitsLine = longest * size * 0.61 <= maxWidth;
    const maxLines = Math.floor(maxHeight / (size * spec.codeLineHeight));
    if (fitsLine && maxLines >= 4) return { size, maxLines };
  }
  return null;
}

async function renderCodePages(
  platform: NativePlatform,
  source: CardSource,
  code: string,
  language: string,
): Promise<{ pages: CodePage[]; fontSize: number } | null> {
  const spec = PLATFORM_SPECS[platform];
  const showNumbers = spec.showLineNumbers;
  const fit = codeFontSize(platform, code, showNumbers);
  if (!fit) return null;
  const rawPages = splitCodeIntoPages(code, fit.maxLines);
  const pages: CodePage[] = [];
  let lineNumber = 1;
  for (let index = 0; index < rawPages.length; index += 1) {
    const pageCode = rawPages[index]!;
    const lines = pageCode.split("\n");
    const first = lineNumber;
    lineNumber += lines.length;
    const headerH = spec.logoSize + 28 + 28;
    const footerH = spec.titleSize * 2 + 24;
    const maxHeight = spec.height - spec.padding * 2 - headerH - footerH - 24;
    const lineHeight = Math.floor(fit.size * spec.codeLineHeight);
    const maxVisible = Math.max(1, Math.floor(maxHeight / lineHeight));
    const visible = lines.slice(0, maxVisible);
    const element = (
      <Frame
        platform={platform}
        source={source}
        brandSize={spec.brandSize}
        logoSize={spec.logoSize}
        label={`${languageLabel(language)}${
          rawPages.length > 1
            ? platform === "instagram"
              ? ` · ${index + 1}/${rawPages.length}`
              : " · EXCERPT"
            : ""
        }`}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#111114",
            border: "1px solid #27272a",
            borderRadius: 20,
            padding: platform === "instagram" || platform === "pinterest" ? 28 : 20,
            fontFamily: "Geist Mono",
            fontSize: fit.size,
            lineHeight: spec.codeLineHeight,
            color: "#f4f4f5",
            overflow: "hidden",
            width: "100%",
          }}
        >
          {visible.map((line, i) => (
            <div key={i} style={{ display: "flex", whiteSpace: "pre", minHeight: Math.ceil(fit.size * spec.codeLineHeight) }}>
              {showNumbers ? (
                <span style={{ width: 42, flexShrink: 0, color: "#52525b" }}>
                  {String(first + i).padStart(3, " ")}
                </span>
              ) : null}
              <span style={{ whiteSpace: "pre" }}>
                {tokenizeLine(line, language).map((token, j) => (
                  <span key={j} style={{ color: tokenColor(token.kind), whiteSpace: "pre" }}>
                    {token.text}
                  </span>
                ))}
                {line.length === 0 ? " " : null}
              </span>
            </div>
          ))}
        </div>
      </Frame>
    );
    const response = new ImageResponse(element, {
      width: spec.width,
      height: spec.height,
      fonts: fonts(),
    });
    pages.push({
      png: new Uint8Array(await response.arrayBuffer()),
      index,
      fontSize: fit.size,
      lines: visible.length,
    });
  }
  return { pages, fontSize: fit.size };
}

async function renderTextCardAsync(
  platform: NativePlatform,
  source: CardSource,
  template: "quote" | "statement",
  text: string,
  index: number,
): Promise<RenderedCard | null> {
  const spec = PLATFORM_SPECS[platform];
  const headerH = spec.logoSize + 28 + 28;
  const footerH = spec.titleSize * 2 + 24;
  const maxWidth = spec.width - spec.padding * 2 - 16;
  const maxHeight = spec.height - spec.padding * 2 - headerH - footerH - 32;
  const base = template === "quote" ? spec.quoteBase : spec.statementBase;
  const min = template === "quote" ? spec.quoteMin : spec.statementMin;
  const size = fitFontSize(text, maxWidth, maxHeight, base, min, 1.28, template === "quote" ? 0.56 : 0.53);
  if (!size) return null;
  const element = (
    <QuoteCard
      platform={platform}
      source={source}
      text={text}
      kind={template}
      brandSize={spec.brandSize}
      logoSize={spec.logoSize}
    />
  );
  const response = new ImageResponse(element, {
    width: spec.width,
    height: spec.height,
    fonts: fonts(),
  });
  return { template, index, png: new Uint8Array(await response.arrayBuffer()) };
}

export interface RenderedCard {
  template: CardTemplate;
  index: number;
  png: Uint8Array;
}

export async function renderPlatformCards(
  platform: NativePlatform,
  source: CardSource,
): Promise<RenderedCard[]> {
  const cards: RenderedCard[] = [];
  if (source.sourceType === "snippet" && source.code) {
    const code = await renderCodePages(platform, source, source.code.code, source.code.language);
    if (code) {
      const codeCards: RenderedCard[] = code.pages.map((page) => ({
        template: "code" as const,
        index: page.index,
        png: page.png,
      }));
      if (platform === "instagram") {
        cards.push(...codeCards.slice(0, 9));
        const statement = await renderTextCardAsync(platform, source, "statement", source.statement, 0);
        if (statement && cards.length < 10) cards.push(statement);
      } else {
        cards.push(codeCards[0]!);
      }
      if (cards.length > 0) return cards;
    }
  }
  if (source.sourceType === "blog") {
    for (let i = 0; i < source.quotes.length; i += 1) {
      const quote = await renderTextCardAsync(platform, source, "quote", source.quotes[i]!.text, i);
      if (!quote) continue;
      if (platform === "instagram") cards.push(quote);
      else return [quote];
    }
    if (platform === "instagram") {
      const statement = await renderTextCardAsync(platform, source, "statement", source.statement, 0);
      if (statement) cards.push(statement);
      return cards;
    }
  }
  if (cards.length > 0) return cards;
  const statement = await renderTextCardAsync(platform, source, "statement", source.statement, 0);
  if (statement) cards.push(statement);
  return cards;
}
