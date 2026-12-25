import { XMLParser, XMLValidator } from "fast-xml-parser";

import { normalizeDate } from "../text";
import {
  MigrationError,
  type AdapterResult,
  type Diagnostic,
  type SourceRecord,
} from "../types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  cdataPropName: false,
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  processEntities: true,
  htmlEntities: false,
  ignoreDeclaration: true,
  ignorePiTags: true,
  allowBooleanAttributes: true,
});

function asArray(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    for (const entry of value) {
      const text = textOf(entry);
      if (text) return text;
    }
    return "";
  }
  const object = asObject(value);
  if (!object) return "";
  return textOf(object["#text"]);
}

function firstText(
  item: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const text = textOf(item[key]).trim();
    if (text) return text;
  }
  return "";
}

function attrOf(value: unknown, name: string): string {
  const object = asObject(value);
  return typeof object?.[`@_${name}`] === "string"
    ? (object[`@_${name}`] as string)
    : "";
}

function addDate(
  item: Record<string, unknown>,
  keys: string[],
  assumeUtc: boolean,
  label: string,
  diagnostics: Diagnostic[],
  recordId: string,
): string | undefined {
  for (const key of keys) {
    const raw = textOf(item[key]).trim();
    if (!raw) continue;
    const result = normalizeDate(raw, assumeUtc);
    if (result.value) return result.value;
    if (result.invalid) {
      diagnostics.push({
        code: "INVALID_DATE",
        severity: "warning",
        recordId,
        field: label,
        message: `${label}: ${result.warning} Value: ${result.invalid}`,
      });
      return result.invalid;
    }
  }
  return undefined;
}

export function parseWordPressWxr(text: string): AdapterResult {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) {
    throw new MigrationError(
      "XML_ENTITIES_REJECTED",
      "XML document type and entity declarations are not accepted.",
    );
  }

  const validation = XMLValidator.validate(text, {
    allowBooleanAttributes: true,
  });
  if (validation !== true) {
    throw new MigrationError(
      "XML_INVALID",
      `Invalid XML: ${validation.err.msg} (line ${validation.err.line}).`,
    );
  }

  let parsed: unknown;
  try {
    parsed = parser.parse(text);
  } catch {
    throw new MigrationError("XML_PARSE_FAILED", "The XML export could not be parsed.");
  }

  const root = asObject(parsed);
  const rss = asObject(root?.rss);
  const channel = asObject(rss?.channel);
  if (!channel) {
    throw new MigrationError(
      "WXR_INVALID",
      "The file is not a WordPress WXR/RSS export.",
    );
  }

  const hasWxrSignal =
    textOf(channel["wp:wxr_version"]).trim() !== "" ||
    asArray(channel.item).some(
      (item) => textOf(asObject(item)?.["wp:post_type"]).trim() !== "",
    );
  if (!hasWxrSignal) {
    throw new MigrationError(
      "WXR_INVALID",
      "The RSS export has no WordPress export fields.",
    );
  }

  const records: SourceRecord[] = [];
  const items = asArray(channel.item);

  items.forEach((value, index) => {
    const item = asObject(value);
    if (!item) return;

    const sourceId =
      firstText(item, "wp:post_id") || `item-${String(index + 1)}`;
    const diagnostics: Diagnostic[] = [];
    const metadata = asArray(item["wp:postmeta"]);
    const extras = Object.create(null) as Record<string, string>;
    let seoDescription = "";

    for (const entry of metadata) {
      const meta = asObject(entry);
      if (!meta) continue;
      const key = textOf(meta["wp:meta_key"]).trim();
      const metaValue = textOf(meta["wp:meta_value"]).trim();
      if (!key || !metaValue) continue;
      extras[key] = extras[key] ? `${extras[key]}\n${metaValue}` : metaValue;
      if (
        !seoDescription &&
        [
          "_yoast_wpseo_metadesc",
          "rank_math_description",
          "_aioseo_description",
        ].includes(key)
      ) {
        seoDescription = metaValue;
      }
    }

    const categories: string[] = [];
    const tags: string[] = [];
    for (const categoryValue of asArray(item.category)) {
      const name = textOf(categoryValue).trim();
      if (!name) continue;
      const domain = attrOf(categoryValue, "domain");
      if (domain === "post_tag") tags.push(name);
      else categories.push(name);
    }

    const date = addDate(
      item,
      ["wp:post_date_gmt", "pubDate", "wp:post_date"],
      true,
      "date",
      diagnostics,
      sourceId,
    );
    const updated = addDate(
      item,
      ["wp:post_modified_gmt", "wp:post_modified"],
      true,
      "updated",
      diagnostics,
      sourceId,
    );

    const excerpt = firstText(item, "excerpt:encoded");
    const contentHtml = firstText(
      item,
      "content:encoded",
      "description",
      "content",
    );

    records.push({
      id: sourceId,
      sourceType: firstText(item, "wp:post_type") || "post",
      status: firstText(item, "wp:status") || "publish",
      title: firstText(item, "title"),
      slug: firstText(item, "wp:post_name"),
      contentHtml,
      date,
      updated,
      description: seoDescription || excerpt || undefined,
      author: firstText(item, "dc:creator") || undefined,
      tags,
      categories,
      url: firstText(item, "link") || undefined,
      extras,
      raw: item,
      diagnostics,
    });
  });

  return { formatLabel: "WordPress WXR", records };
}
