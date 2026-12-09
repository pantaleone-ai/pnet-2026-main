import { gzipSync } from "node:zlib";
import { getProducts } from "@/features/shop/data/shopSource";
import { toAbsoluteImageUrl } from "@/lib/helpers";

// Content changes require a redeploy, so the feed is only built at
// deploy time. No unstable_cache/time-based revalidation => no ISR reads.
export const dynamic = "force-static";

// OpenAI Business Hub's hosted-URL ingest sniffs the file type: it accepts
// `.jsonl.gz` (among `.parquet`, `.csv.gz`, `.tsv.gz`) but rejects an
// extensionless/uncompressed `.jsonl` URL. Hence this route lives at
// `/api/feeds/openai.jsonl.gz` and serves gzip bytes.

type OpenAIAvailability =
  | "in_stock"
  | "out_of_stock"
  | "pre_order"
  | "backorder"
  | "unknown";

function cleanText(value: unknown, maxLength: number): string {
  return String(value ?? "")
    .replace(/[\t\n\r]+/g, " ")
    .trim()
    .substring(0, maxLength);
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

    const lines = products.map((product) => {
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

      const brand =
        cleanText(product.brand, 200) || sellerName;
      const priceValue =
        typeof product.price === "number"
          ? product.price.toFixed(2)
          : cleanText(product.price, 32);

      const record: Record<string, unknown> = {
        item_id: cleanText(product.sku || `product-${product.id}`, 200),
        title: cleanText(product.title, 5000),
        description: cleanText(product.description, 5000),
        url,
        brand,
        seller_name: sellerName,
        image_url: imageUrl,
        availability: normalizeAvailability(product.availability),
        price: `${priceValue} ${(product.currency || "USD").trim() || "USD"}`,
        target_countries: ["US"],
        store_country: "US",
      };

      const condition = cleanText(product.condition, 32).toLowerCase();
      if (["new", "refurbished", "used"].includes(condition)) {
        record.condition = condition;
      }

      if (product.productType) {
        record.product_category = cleanText(product.productType, 500);
      }

      if (additionalImageUrls.length > 0) {
        record.additional_image_urls = additionalImageUrls;
      }

      if (isValidGtin(product.gtin)) {
        record.gtin = String(product.gtin).trim();
      }

      const mpn = cleanText(product.mpn, 200);
      if (mpn) record.mpn = mpn;

      return JSON.stringify(record);
    });

    const jsonl = lines.length > 0 ? `${lines.join("\n")}\n` : "";
    // Fresh copy so the buffer is exact-length for Response.
    const gzipped: ArrayBuffer = Uint8Array.from(gzipSync(jsonl))
      .buffer as ArrayBuffer;

    return new Response(gzipped, {
      headers: {
        "Content-Type": "application/gzip",
        "Content-Disposition":
          'attachment; filename="openai-products.jsonl.gz"',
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
