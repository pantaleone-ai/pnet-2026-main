import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

export interface FrontmatterSchema {
  title: string;
  slug: string;
  description?: string;
  date?: string;
  updated?: string;
  author?: string;
  tags?: string[];
  categories?: string[];
  source: {
    platform: string;
    id: string;
    url?: string;
  };
  migration?: {
    extra?: Record<string, string>;
  };
}

export function serializeFrontmatter(data: FrontmatterSchema): string {
  const cleaned = Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  );
  const yaml = stringifyYaml(cleaned, {
    lineWidth: 0,
    sortMapEntries: false,
    // Keep ISO timestamps as strings for consumers such as gray-matter that
    // parse unquoted YAML timestamps into Date objects.
    defaultStringType: "QUOTE_DOUBLE",
    defaultKeyType: "PLAIN",
  });

  const parsed: unknown = parseYaml(yaml);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Frontmatter did not serialize to a YAML mapping.");
  }
  return yaml.trimEnd();
}

export function renderMdx(data: FrontmatterSchema, body: string): string {
  const frontmatter = serializeFrontmatter(data);
  const content = body.trim();
  return `---\n${frontmatter}\n---\n${content ? `\n${content}\n` : ""}`;
}
