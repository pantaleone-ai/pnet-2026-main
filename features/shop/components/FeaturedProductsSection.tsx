"use client";

import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import LinkWrapper from "@/components/LinkWrapper";
import BackgroundDots from "@/features/common/components/BackgroundDots";
import ProductCard from "./ProductCard";
import { track } from "@/lib/analytics";
import { getCatalogProductId } from "@/lib/commerce-identity";
import { getProductCategorySlug } from "@/lib/helpers";
import type { ShopProduct } from "../types/ShopProduct";

interface FeaturedProductsSectionProps {
  products: ShopProduct[];
  title?: string;
  listName?: string;
  filterFeatured?: boolean;
}

export default function FeaturedProductsSection({
  products,
  title = "Featured Products",
  listName = "featured-products",
  filterFeatured = true,
}: FeaturedProductsSectionProps) {
  const displayProducts = useMemo(
    () =>
      filterFeatured
        ? products.filter((product) => product.featured)
        : products,
    [products, filterFeatured],
  );

  // Track product impressions on component mount.
  useEffect(() => {
    if (displayProducts.length === 0) return;
    const productsToTrack = displayProducts.slice(0, 3).map((product) => ({
      id: getCatalogProductId(product),
      name: product.title,
      category: product.category,
      price: product.price,
      currency: product.currency || "USD",
      brand: "Pantaleone Digital Services",
    }));

    track.productImpression(productsToTrack, listName);
  }, [displayProducts, listName]);

  if (displayProducts.length === 0) {
    return null;
  }

  return (
    <div className="relative mx-auto max-w-7xl px-6 py-8 md:py-10 lg:px-8">
      <BackgroundDots
        gridId={`featured-products-${listName}`}
        className="text-gray-200/80"
      />
      <section>
        <h2 className="text-xl font-semibold mb-6">{title}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
          {displayProducts.slice(0, 3).map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              categorySlug={getProductCategorySlug(product.category)}
              listName={listName}
              index={index}
            />
          ))}
        </div>
        {displayProducts.length > 3 && (
          <div className="mt-8 text-center">
            <Button variant="outline" asChild>
              <LinkWrapper href="/shop">Browse All Products</LinkWrapper>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
