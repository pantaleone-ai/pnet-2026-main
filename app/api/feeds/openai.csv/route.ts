import { getProducts } from "@/features/shop/data/shopSource";
import { toAbsoluteImageUrl } from "@/lib/helpers";

// Content changes require a redeploy, so the feed is only built at
// deploy time. No unstable_cache/time-based revalidation => no ISR reads.
export const dynamic = "force-static";

// OpenAI Business Hub accepts uncompressed CSV (header row + one product
// per row) for hosted-URL ingest, and its validator splits hosted files
// on commas: a TSV here is misread as single-column CSV. Binary
// `.jsonl.gz` served from a route handler also gets mangled by the
// static-route pipeline, so RFC-4180 CSV is the reliable format.

type OpenAIAvailability =
  | "in_stock"
  | "out_of_stock"
  | "pre_order"
  | "backorder"
  | "unknown";

function cell(value: unknown): string {
  // Strip field/line breaks so one product is always exactly one line,
  // then quote per RFC 4180 when the value contains a comma, quote,
  // or (defensively) a surviving line break.
  const text = String(value ?? "")
    .replace(/[\t\n\r\v\f]+/g, " ")
    .trim();
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function normalizeAvailability(value: unknown): OpenAIAvailability {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (raw === "in_stock") return "in_stock";
  if (raw === "out_of_stock") return "out_of_stock";
  if (raw === "pre_order" || raw === "preorder") return "pre_order";
  if (raw === "backorder") return "backorder";
  return "unknown";
}

function isValidGtin(value: unknown): value is string {
  const digits = String(value ?? "").trim();
  if (!/^\d+$/.test(digits)) return false;
  if (![8, 12, 13, 14].includes(digits.length)) return false;
  // Mod-10 check: from the rightmost digit before the check digit,
  // multiply alternate digits by 3 and 1, sum, and pick the check digit
  // that makes the total divisible by 10.
  const check = Number(digits[digits.length - 1]);
  let sum = 0;
  for (let i = digits.length - 2, pos = 0; i >= 0; i--, pos++) {
    const d = Number(digits[i]);
    sum += pos % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10 === check;
}

const HEADERS = [
  "item_id",
  "title",
  "description",
  "url",
  "brand",
  "seller_name",
  "image_url",
  "availability",
  "price",
  "target_countries",
  "store_country",
  "condition",
  "product_category",
  "additional_image_urls",
  "gtin",
  "mpn",
];

export async function GET() {
  try {
    const products = getProducts();
    // Sanitize: production env carried a trailing newline which embedded
    // `\n` in every link (Missing product page for all products in
    // Merchant Center). Trim and strip trailing slashes defensively.
    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXT_PUBLIC_BASE_URL ||
      "https://www.pantaleone.net"
    )
      .trim()
      .replace(/\/+$/, "");

    const categoryMapping: Record<string, string> = {
      Apps: "ai-apps",
      "Ai Workflows": "ai-workflows",
    };

    const sellerName = "Pantaleone Digital Services";

    const rows = products.map((product) => {
      const categorySlug =
        categoryMapping[product.category] ||
        product.category.toLowerCase().replace(/\s+/g, "-");
      const url = `${baseUrl}/shop/${categorySlug}/${product.slug}`.trim();
      const imageUrl = toAbsoluteImageUrl(product.imageUrl, baseUrl);
      const additionalImageUrls = (product.additionalImages ?? [])
        .map((img) => toAbsoluteImageUrl(img.url, baseUrl))
        .filter((imgUrl) => imgUrl && imgUrl !== imageUrl)
        .filter((imgUrl, idx, arr) => arr.indexOf(imgUrl) === idx)
        .slice(0, 10);

      const brand = cell(product.brand) || sellerName;
      const priceValue =
        typeof product.price === "number"
          ? product.price.toFixed(2)
          : cell(product.price).substring(0, 32);

      const condition = cell(product.condition).toLowerCase();
      const validCondition = ["new", "refurbished", "used"].includes(condition)
        ? condition
        : "";

      return [
        cell(product.sku || `product-${product.id}`).substring(0, 200),
        cell(product.title).substring(0, 5000),
        cell(product.description).substring(0, 5000),
        cell(url),
        cell(brand.substring(0, 200)),
        cell(sellerName),
        cell(imageUrl),
        normalizeAvailability(product.availability),
        cell(`${priceValue} ${(product.currency || "USD").trim() || "USD"}`),
        cell(JSON.stringify(["US"])),
        "US",
        validCondition,
        cell(product.productType).substring(0, 500),
        additionalImageUrls.length > 0
          ? cell(JSON.stringify(additionalImageUrls))
          : "",
        isValidGtin(product.gtin) ? String(product.gtin).trim() : "",
        cell(product.mpn).substring(0, 200),
      ].join(",");
    });

    const body = [HEADERS.join(","), ...rows].join("\n") + "\n";

    return new Response(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="openai-products.csv"',
        // Deploy-time static (force-static, redeploy on content change)
        // => 1yr CDN pin. Zero ISR.
        "Cache-Control":
          "public, s-maxage=31536000, stale-while-revalidate=31536000",
        "Vercel-CDN-Cache-Control":
          "public, s-maxage=31536000, stale-while-revalidate=31536000, stale-if-error=86400",
      },
    });
  } catch (error) {
    console.error("Error generating OpenAI product feed:", error);
    return new Response("Error generating feed", { status: 500 });
  }
}
