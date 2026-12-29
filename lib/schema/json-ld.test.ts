import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { ShopProduct } from "@/features/shop/types/ShopProduct";
import { ProductListJsonLd } from "./json-ld";

function product(overrides: Partial<ShopProduct>): ShopProduct {
  return {
    id: 1,
    title: "Test Product",
    description: "Test description",
    category: "Apps",
    price: 10,
    currency: "USD",
    inventory: 9999,
    availability: "in_stock",
    condition: "new",
    brand: "Pantaleone Digital Services",
    identifierExists: false,
    imageUrl: "https://img.pantaleone.net/test.webp",
    slug: "test-product",
    ...overrides,
  };
}

function renderItemList(products: ShopProduct[]): {
  itemListElement: Array<{ url: string; image: string }>;
} {
  const html = renderToStaticMarkup(
    createElement(ProductListJsonLd, { products, categoryName: "Apps" }),
  );
  const json = html
    .replace(/^<script type="application\/ld\+json">/, "")
    .replace(/<\/script>$/, "");
  return JSON.parse(json);
}

describe("ProductListJsonLd", () => {
  it("uses canonical category slugs for Apps products", () => {
    const data = renderItemList([
      product({ slug: "skillsnap-guide", category: "Apps" }),
    ]);
    expect(data.itemListElement[0]?.url).toBe(
      "https://www.pantaleone.net/shop/ai-apps/skillsnap-guide",
    );
  });

  it("uses canonical category slugs for Ai Workflows products", () => {
    const data = renderItemList([
      product({ slug: "5000-n8n-workflows", category: "Ai Workflows" }),
    ]);
    expect(data.itemListElement[0]?.url).toBe(
      "https://www.pantaleone.net/shop/ai-workflows/5000-n8n-workflows",
    );
  });
});
