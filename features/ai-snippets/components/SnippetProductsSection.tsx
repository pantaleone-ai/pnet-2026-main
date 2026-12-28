import FeaturedProductsSection from "@/features/shop/components/FeaturedProductsSection";
import { getProducts } from "@/features/shop/data/shopSource";

import { getRelevantProductsForSnippet } from "../lib/relevant-products";
import type { AiSnippetType } from "../types/AiSnippetType";

interface SnippetProductsSectionProps {
  snippet: AiSnippetType;
}

export default function SnippetProductsSection({
  snippet,
}: SnippetProductsSectionProps) {
  const products = getRelevantProductsForSnippet(snippet, getProducts(), 3);
  if (products.length === 0) return null;

  return (
    <FeaturedProductsSection
      products={products}
      title="Relevant Products"
      listName={`ai-snippet-${snippet.slug}`}
      filterFeatured={false}
    />
  );
}
