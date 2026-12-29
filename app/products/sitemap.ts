import type { MetadataRoute } from "next";

import { getProducts } from "@/features/shop/data/shopSource";
import {
  getBaseUrl,
  getProductCategorySlug,
  toAbsoluteImageUrl,
} from "@/lib/helpers";

// Bump when product content/metadata changes; the sitemap is rebuilt on
// every deploy.
const LAST_MODIFIED = "2026-12-29";

// Content changes require a redeploy, so the sitemap is only built at
// deploy time. No time-based revalidation means no ISR reads.
export const revalidate = false;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();

  // Add shop product pages - use directory-based category URLs
  const shopProducts = getProducts().map((product) => {
    const categorySlug = getProductCategorySlug(product.category);
    const images = [
      product.imageUrl,
      ...(product.additionalImages ?? []).map((image) => image.url),
    ]
      .filter((url): url is string => Boolean(url))
      .map((url) => toAbsoluteImageUrl(url, baseUrl));

    return {
      url: getBaseUrl(`/shop/${categorySlug}/${product.slug}`),
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: Array.from(new Set(images)),
    };
  });

  return shopProducts;
}
