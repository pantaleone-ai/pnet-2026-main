import { readFileSync } from "node:fs";
import { join } from "node:path";

import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";

import type {
  MigrationInput,
  MigrationResult,
  MigrationSource,
  PackageFile,
} from "./types";

const FIXTURES = join(
  process.cwd(),
  "features/tools/cms-migration/engine/__fixtures__",
);

export function fixtureInput(
  source: MigrationSource,
  fileName: string,
): MigrationInput {
  return {
    source,
    fileName,
    bytes: new TextEncoder().encode(
      readFileSync(join(FIXTURES, fileName), "utf8"),
    ),
  };
}

export function textInput(
  source: MigrationSource,
  text: string,
  fileName = "export.txt",
): MigrationInput {
  return {
    source,
    fileName,
    bytes: new TextEncoder().encode(text),
  };
}

export function fileMap(result: MigrationResult): Map<string, string> {
  return new Map(result.files.map((file) => [file.path, file.content]));
}

export function fileAt(result: MigrationResult, path: string): string {
  const file = result.files.find((item) => item.path === path);
  if (!file) throw new Error(`Missing package file: ${path}`);
  return file.content;
}

export function parseMdxFile(file: PackageFile): {
  data: Record<string, unknown>;
  body: string;
  nodeTypes: string[];
} {
  const parsed = matter(file.content);
  const tree = remark()
    .use(remarkGfm)
    .use(remarkMdx)
    .parse(parsed.content) as unknown as {
    children: unknown[];
    type: string;
  };
  const nodeTypes: string[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const value = node as { type?: string; children?: unknown[] };
    if (value.type) nodeTypes.push(value.type);
    if (value.children) value.children.forEach(visit);
  };
  visit(tree);
  return {
    data: parsed.data as Record<string, unknown>,
    body: parsed.content,
    nodeTypes,
  };
}

export function astNodeTypes(markdown: string): string[] {
  const tree = remark()
    .use(remarkGfm)
    .use(remarkMdx)
    .parse(markdown) as unknown as { children: unknown[]; type: string };
  const types: string[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const value = node as { type?: string; children?: unknown[] };
    if (value.type) types.push(value.type);
    if (value.children) value.children.forEach(visit);
  };
  visit(tree);
  return types;
}
