export interface EditorialIssueMeta {
  isEditorial: boolean;
  cardKey: string;
  sourceType: string;
  canonicalUrl: string;
  images: string[];
}

function field(body: string, name: string): string {
  const match = body.match(new RegExp(`\\*\\*${name}:\\*\\*\\s*\`([^\`]+)\``));
  return match?.[1]?.trim() ?? "";
}

export function editorialIssueMeta(body: string): EditorialIssueMeta {
  const sourceType = field(body, "Source type");
  const images = [...body.matchAll(/\*\*Images:\*\*\s*`([^`]+)`/gi)]
    .flatMap((m) => (m[1] ?? "").split(/[\s,]+/))
    .map((s) => s.trim())
    .filter((s) => /^https:\/\//.test(s));
  return {
    isEditorial: sourceType === "editorial-card",
    cardKey: field(body, "Card key"),
    sourceType,
    canonicalUrl: field(body, "Canonical URL"),
    images,
  };
}
