import { describe, expect, it } from "vitest";

import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";

import { htmlToMdx } from "./html";

function nodeTypes(markdown: string): string[] {
  const tree = remark()
    .use(remarkGfm)
    .use(remarkMdx)
    .parse(markdown) as unknown as { children: unknown[] };
  const types: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const value = node as { type?: string; children?: unknown[] };
    if (value.type) types.push(value.type);
    if (value.children) value.children.forEach(walk);
  };
  walk(tree);
  return types;
}

describe("structured HTML to MDX conversion", () => {
  it("keeps tables, nested lists, code, and links as Markdown without active MDX nodes", () => {
    const body = htmlToMdx(`
      <p>Intro</p>
      <ul><li>One<ul><li>Nested</li></ul></li></ul>
      <table><thead><tr><th>A</th></tr></thead><tbody><tr><td>B</td></tr></tbody></table>
      <pre><code class="language-js">const value = { a: 1 };</code></pre>
      <p><a href="https://example.com" title="Example">site</a></p>
    `);
    expect(body.markdown).toContain("| A |");
    expect(body.markdown).toContain("Nested");
    expect(body.markdown).toContain("const value = { a: 1 };");
    expect(body.markdown).toContain("[site](https://example.com");
    expect(body.links).toEqual(["https://example.com"]);
    expect(body.images).toEqual([]);
    const types = nodeTypes(body.markdown);
    expect(types.some((type) => type.startsWith("mdx"))).toBe(false);
    expect(types).not.toContain("html");
  });

  it("escapes source JSX and expressions into literal Markdown text", () => {
    const body = htmlToMdx(
      `<p>Literal JSX: &lt;Widget prop={value} /&gt; and {1 + 1}.</p>`,
    );
    expect(body.markdown).not.toMatch(/(?<!\\)<Widget/);
    expect(body.markdown.replaceAll("\\", "")).toContain(
      "<Widget prop={value} /> and {1 + 1}.",
    );
    const types = nodeTypes(body.markdown);
    expect(types.some((type) => type.startsWith("mdx"))).toBe(false);
  });

  it("removes active elements and reports the disposition", () => {
    const body = htmlToMdx(`
      <p onclick="evil()">Text</p>
      <script>evil()</script>
      <style>body { color: red }</style>
      <iframe src="https://video.example/embed/1"></iframe>
      <iframe src="javascript:evil()"></iframe>
      <form><input value="secret"><button>Send</button></form>
      <p><a href="javascript:evil()">bad</a></p>
      <p><img src="javascript:evil()" alt="missing"></p>
    `);
    expect(body.markdown).not.toMatch(/script|onclick|javascript:|<form|<input/i);
    expect(body.markdown).toContain("Text");
    expect(body.markdown).toContain("https://video.example/embed/1");
    expect(body.diagnostics.map((item) => item.code)).toContain(
      "ACTIVE_HTML_REMOVED",
    );
    expect(body.diagnostics.map((item) => item.code)).toContain(
      "EMBED_NOT_MIGRATED",
    );
    expect(nodeTypes(body.markdown).some((type) => type.startsWith("mdx"))).toBe(
      false,
    );
  });

  it("preserves shortcodes and Liquid as literal text and flags them", () => {
    const body = htmlToMdx(
      `<p>[gallery ids="1,2"] and {{ user.name }} and {% if x %}yes{% endif %}</p>`,
    );
    expect(body.markdown).toContain('[gallery ids="1,2"]');
    expect(body.markdown.replaceAll("\\", "")).toContain("{{ user.name }}");
    expect(body.diagnostics.map((item) => item.code)).toEqual(
      expect.arrayContaining([
        "SHORTCODE_PRESERVED_LITERAL",
        "LIQUID_PRESERVED_LITERAL",
      ]),
    );
    expect(nodeTypes(body.markdown).some((type) => type.startsWith("mdx"))).toBe(
      false,
    );
  });

  it("handles malformed nested HTML without crashing", () => {
    const body = htmlToMdx(
      `<p><strong>bold <em>italic</strong> tail<p>next <a href="/x">link`,
    );
    expect(body.markdown).toContain("bold");
    expect(body.markdown).toContain("italic");
    expect(body.markdown).toContain("link");
    expect(nodeTypes(body.markdown).some((type) => type.startsWith("mdx"))).toBe(
      false,
    );
  });
});
