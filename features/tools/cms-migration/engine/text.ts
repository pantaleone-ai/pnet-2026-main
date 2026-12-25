const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const HAS_ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/i;

export interface NormalizedDate {
  value?: string;
  invalid?: string;
  warning?: string;
}

export function normalizeDate(
  input: string | undefined,
  assumeUtc = false,
): NormalizedDate {
  const raw = (input ?? "").trim();
  if (!raw || raw.startsWith("0000-00-00")) return {};

  if (DATE_ONLY.test(raw)) {
    const [year, month, day] = raw.split("-").map(Number);
    const date = new Date(Date.UTC(year ?? 0, (month ?? 0) - 1, day ?? 0));
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() + 1 === month &&
      date.getUTCDate() === day
    ) {
      return { value: raw };
    }
    return {
      invalid: raw,
      warning: "Date could not be parsed; original value was preserved.",
    };
  }

  let candidate = raw.replace(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)$/,
    "$1T$2",
  );
  if (/^\d{4}-\d{2}-\d{2}T/.test(candidate) && !HAS_ZONE.test(candidate)) {
    if (!assumeUtc) {
      return {
        invalid: raw,
        warning: "Date has no timezone; original value was preserved.",
      };
    }
    candidate = `${candidate}Z`;
  }

  const parsed = new Date(candidate);
  if (Number.isNaN(parsed.getTime())) {
    return {
      invalid: raw,
      warning: "Date could not be parsed; original value was preserved.",
    };
  }
  return { value: parsed.toISOString() };
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const VALID_SLUG = /^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u;

export interface CleanedSlug {
  slug: string;
  generated: boolean;
  warning?: string;
}

export function cleanSlug(rawSlug: string, title: string): CleanedSlug {
  let candidate = rawSlug.trim();
  if (candidate) {
    try {
      candidate = decodeURIComponent(candidate);
    } catch {
      // Keep the raw value and let validation below decide whether it is safe.
    }
    candidate = candidate.replace(/^\/+|\/+$/g, "");
  }

  if (
    candidate &&
    candidate !== "." &&
    candidate !== ".." &&
    !candidate.includes("/") &&
    !candidate.includes("\\") &&
    !/[\u0000-\u001f\u007f]/.test(candidate) &&
    VALID_SLUG.test(candidate) &&
    candidate.length <= 160
  ) {
    return { slug: candidate, generated: false };
  }

  const generated = slugify(candidate || title);
  return {
    slug: generated,
    generated: true,
    warning: generated
      ? "Slug was missing or unsafe; a slug was generated from available text."
      : "Slug is empty and could not be generated.",
  };
}

export function normalizeUrlPrefix(value: string | undefined, fallback: string): string {
  const trimmed = (value ?? "").trim();
  const source = trimmed || fallback;
  const cleaned = source.replace(/^\/+|\/+$/g, "");
  return cleaned ? `/${cleaned}` : "";
}

export function normalizePathname(pathname: string): string {
  const withoutHash = pathname.split("#")[0] ?? "";
  const withoutQuery = withoutHash.split("?")[0] ?? "";
  if (!withoutQuery || withoutQuery === "/") return "/";
  const prefixed = withoutQuery.startsWith("/")
    ? withoutQuery
    : `/${withoutQuery}`;
  return prefixed.replace(/\/+$/, "") || "/";
}

export function encodePath(pathname: string): string {
  return pathname
    .split("/")
    .map((segment) => (segment ? encodeURIComponent(segment) : ""))
    .join("/");
}
