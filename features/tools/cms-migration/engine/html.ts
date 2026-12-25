import { NodeHtmlMarkdown } from "node-html-markdown";
import { parse, NodeType, type Node as HtmlNode, type HTMLElement } from "node-html-parser";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";

import type { Diagnostic } from "./types";

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "div",
  "span",
  "section",
  "article",
  "main",
  "header",
  "footer",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "strike",
  "ul",
  "ol",
  "li",
  "blockquote",
  "pre",
  "code",
  "a",
  "img",
  "figure",
  "figcaption",
  "hr",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "dl",
  "dt",
  "dd",
]);

const REMOVED_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "form",
  "input",
  "button",
  "select",
  "textarea",
  "option",
  "svg",
  "canvas",
  "link",
  "meta",
  "base",
  "head",
  "title",
]);

const EMBED_TAGS = new Set([
  "iframe",
  "object",
  "embed",
  "video",
  "audio",
  "source",
  "track",
]);

const KNOWN_GUTENBERG_BLOCKS = new Set([
  "paragraph",
  "heading",
  "list",
  "list-item",
  "quote",
  "code",
  "preformatted",
  "image",
  "gallery",
  "separator",
  "table",
  "columns",
  "column",
  "cover",
  "media-text",
]);

const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(["href", "title"]),
  img: new Set(["src", "alt", "title"]),
  td: new Set(["colspan", "rowspan"]),
  th: new Set(["colspan", "rowspan"]),
  ol: new Set(["start"]),
};

const SHORTCODE = /\[(?:\/?[a-z][\w-]*)(?:\s[^\]]*)?\]/i;
const LIQUID = /\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/;

interface HtmlCleanup {
  html: string;
  diagnostics: Diagnostic[];
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function safeUrl(raw: string, kind: "link" | "image"): string {
  const value = raw.trim();
  if (!value) return "";
  const compact = value.replace(/[\u0000-\u0020]+/g, "");
  if (/^(?:javascript|vbscript|data|file|blob):/i.test(compact)) return "";
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact)?.[1]?.toLowerCase();
  if (!scheme) {
    if (value.startsWith("//")) return kind === "link" ? value : "";
    return value;
  }
  if (scheme === "http" || scheme === "https") return value;
  if (kind === "link" && (scheme === "mailto" || scheme === "tel")) return value;
  return "";
}

function isInsideCode(node: { parentNode: unknown }): boolean {
  let current = node.parentNode as
    | { rawTagName?: string; parentNode?: unknown }
    | null;
  while (current) {
    const tag = current.rawTagName?.toLowerCase();
    if (tag === "pre" || tag === "code") return true;
    current = current.parentNode as typeof current;
  }
  return false;
}

export function cleanHtml(source: string): HtmlCleanup {
  const root = parse(source, { comment: true, blockTextElements: { script: false, noscript: false, style: false } });
  const diagnostics: Diagnostic[] = [];
  const add = (item: Diagnostic) => {
    if (
      !diagnostics.some(
        (existing) =>
          existing.code === item.code && existing.message === item.message,
      )
    ) {
      diagnostics.push(item);
    }
  };

  const visit = (node: HtmlNode): void => {
    if (node.nodeType === NodeType.COMMENT_NODE) {
      const raw = (node.rawText || "").trim();
      const block = /^wp:([a-z0-9-]+)/i.exec(raw)?.[1]?.toLowerCase();
      if (block && !KNOWN_GUTENBERG_BLOCKS.has(block)) {
        add({
          code: "GUTENBERG_BLOCK_UNSUPPORTED",
          severity: "warning",
          message: `Gutenberg block "${block}" may not preserve its intended layout; its inner content was retained where present.`,
        });
      }
      node.remove();
      return;
    }

    if (node.nodeType === NodeType.TEXT_NODE) {
      if (!isInsideCode(node)) {
        const text = node.rawText;
        if (SHORTCODE.test(text)) {
          add({
            code: "SHORTCODE_PRESERVED_LITERAL",
            severity: "warning",
            message:
              "Shortcode syntax was preserved as literal text and was not executed or expanded.",
          });
        }
        if (LIQUID.test(text)) {
          add({
            code: "LIQUID_PRESERVED_LITERAL",
            severity: "warning",
            message:
              "Liquid template syntax was preserved as literal text and was not executed.",
          });
        }
      }
      return;
    }

    if (node.nodeType !== NodeType.ELEMENT_NODE) return;
    const element = node as HTMLElement;
    const tag = element.rawTagName.toLowerCase();

    if (REMOVED_TAGS.has(tag)) {
      add({
        code: "ACTIVE_HTML_REMOVED",
        severity: "warning",
        message: `Active or non-content element <${tag}> was removed.`,
      });
      element.remove();
      return;
    }

    if (EMBED_TAGS.has(tag)) {
      const sourceUrl =
        element.getAttribute("src") ??
        element.getAttribute("data") ??
        element.getAttribute("href") ??
        element.querySelector("source")?.getAttribute("src") ??
        "";
      const safe = sourceUrl ? safeUrl(sourceUrl, "link") : "";
      add({
        code: "EMBED_NOT_MIGRATED",
        severity: "warning",
        message: safe
          ? `Embedded media <${tag}> was not recreated. Source URL: ${safe}`
          : `Embedded media <${tag}> was not recreated.`,
      });
      element.replaceWith(
        safe
          ? `<p>[Embedded media not migrated: ${escapeHtml(safe)}]</p>`
          : "<p>[Embedded media not migrated]</p>",
      );
      return;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      add({
        code: "HTML_ELEMENT_FLATTENED",
        severity: "warning",
        message: `HTML element <${tag}> is not supported and was flattened to its text content.`,
      });
      const children = [...element.childNodes];
      if (children.length === 0) {
        element.remove();
      } else {
        element.replaceWith(...children);
        for (const child of children) visit(child);
      }
      return;
    }

    const allowedAttrs = ALLOWED_ATTRIBUTES[tag] ?? new Set<string>();
    for (const attr of Object.keys(element.attributes)) {
      const lower = attr.toLowerCase();
      if (!allowedAttrs.has(lower)) {
        element.removeAttribute(attr);
        continue;
      }
      if (lower === "href") {
        const safe = safeUrl(element.getAttribute(attr) ?? "", "link");
        if (safe) element.setAttribute(attr, safe);
        else {
          element.removeAttribute(attr);
          add({
            code: "UNSAFE_URL_REMOVED",
            severity: "warning",
            message: `Unsafe link URL was removed from a <${tag}> element.`,
          });
        }
      }
      if (lower === "src") {
        const safe = safeUrl(element.getAttribute(attr) ?? "", "image");
        if (safe) element.setAttribute(attr, safe);
        else {
          element.removeAttribute(attr);
          add({
            code: "UNSAFE_URL_REMOVED",
            severity: "warning",
            message: `Unsafe media URL was removed from a <${tag}> element.`,
          });
        }
      }
    }

    if (tag === "img" && !element.getAttribute("src")) {
      const alt = element.getAttribute("alt");
      element.replaceWith(alt ? `<p>${escapeHtml(alt)}</p>` : "");
      return;
    }

    for (const child of [...element.childNodes]) visit(child);
  };

  for (const child of [...root.childNodes]) visit(child);
  return { html: root.innerHTML, diagnostics };
}

const translator = new NodeHtmlMarkdown({
  preferNativeParser: false,
  codeBlockStyle: "fenced",
  bulletMarker: "-",
  emDelimiter: "*",
  strongDelimiter: "**",
});

function toTextNode(value: string): { type: "text"; value: string } {
  return { type: "text", value };
}

interface AstNode {
  type: string;
  value?: string;
  url?: string;
  alt?: string;
  title?: string | null;
  children?: AstNode[];
  [key: string]: unknown;
}

function visitAst(node: AstNode, visitor: (node: AstNode) => void): void {
  visitor(node);
  if (node.children) {
    for (const child of node.children) visitAst(child, visitor);
  }
}

export interface NormalizedBody {
  markdown: string;
  diagnostics: Diagnostic[];
  links: string[];
  images: string[];
}

function stripUnsafeMarkdown(
  tree: AstNode,
  diagnostics: Diagnostic[],
): void {
  const addWarning = (code: string, message: string) => {
    if (
      !diagnostics.some(
        (item) => item.code === code && item.message === message,
      )
    ) {
      diagnostics.push({ code, message, severity: "warning" });
    }
  };

  const walk = (node: AstNode): void => {
    if (!node.children) return;
    for (let i = 0; i < node.children.length; i += 1) {
      const child = node.children[i];
      if (!child) continue;

      if (child.type === "html") {
        const text = toTextNode(child.value ?? "");
        if (node.type === "root") {
          node.children[i] = {
            type: "paragraph",
            children: [text],
          } as AstNode;
        } else {
          node.children[i] = text as AstNode;
        }
        continue;
      }

      if (child.type === "undefined" || child.type === "yaml" || child.type === "toml") {
        throw new Error(`Unexpected Markdown node: ${child.type}`);
      }

      if (child.type === "link") {
        const url = safeUrl(child.url ?? "", "link");
        if (!url) {
          addWarning(
            "UNSAFE_URL_REMOVED",
            "An unsafe Markdown link was replaced with its text.",
          );
          node.children.splice(i, 1, ...(child.children ?? []));
          i -= 1;
          continue;
        }
        child.url = url;
      } else if (child.type === "image") {
        const url = safeUrl(child.url ?? "", "image");
        if (!url) {
          addWarning(
            "UNSAFE_URL_REMOVED",
            "An unsafe Markdown image was replaced with its alt text.",
          );
          node.children[i] = toTextNode(child.alt ?? "") as AstNode;
          continue;
        }
        child.url = url;
      } else if (child.type === "definition") {
        const url = safeUrl(child.url ?? "", "link");
        if (!url) {
          node.children.splice(i, 1);
          i -= 1;
          continue;
        }
        child.url = url;
      }

      walk(child);
    }
  };
  walk(tree);
}

function assertSafeMdx(tree: AstNode): string[] {
  const dangerous = new Set([
    "mdxjsEsm",
    "mdxFlowExpression",
    "mdxTextExpression",
    "mdxJsxFlowElement",
    "mdxJsxTextElement",
    "html",
    "yaml",
    "toml",
  ]);
  const found: string[] = [];
  visitAst(tree, (node) => {
    if (dangerous.has(node.type)) found.push(node.type);
  });
  return found;
}

export function htmlToMdx(html: string): NormalizedBody {
  const cleaned = cleanHtml(html);
  const rawMarkdown = translator.translate(cleaned.html);
  const diagnostics = [...cleaned.diagnostics];

  if (!rawMarkdown.trim()) {
    return { markdown: "", diagnostics, links: [], images: [] };
  }

  let mdast: AstNode;
  try {
    mdast = remark().use(remarkGfm).parse(rawMarkdown) as unknown as AstNode;
  } catch {
    throw new Error("The HTML content could not be converted to Markdown.");
  }

  stripUnsafeMarkdown(mdast, diagnostics);

  let markdown: string;
  try {
    markdown = String(
      remark().use(remarkGfm).use(remarkMdx).stringify(mdast as never),
    );
  } catch {
    throw new Error("The converted content could not be serialized as MDX.");
  }

  let finalTree: AstNode;
  try {
    finalTree = remark()
      .use(remarkGfm)
      .use(remarkMdx)
      .parse(markdown) as unknown as AstNode;
  } catch {
    throw new Error(
      "The converted content is not valid MDX even after escaping unsafe syntax.",
    );
  }

  const unsafeNodes = assertSafeMdx(finalTree);
  if (unsafeNodes.length > 0) {
    throw new Error(
      `The converted content still contains executable MDX or raw HTML nodes (${unsafeNodes.join(", ")}); the record was not emitted.`,
    );
  }

  const links: string[] = [];
  const images: string[] = [];
  visitAst(finalTree, (node) => {
    if (node.type === "link" && node.url) links.push(node.url);
    if (node.type === "image" && node.url) images.push(node.url);
    if (node.type === "definition" && node.url) links.push(node.url);
  });

  return {
    markdown: markdown.trim(),
    diagnostics,
    links,
    images,
  };
}

export function htmlToPlainText(html: string): string {
  if (!html) return "";
  const cleaned = cleanHtml(html);
  return cleaned.html
    ? parse(cleaned.html).textContent.replace(/\s+/g, " ").trim()
    : "";
}
