"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/types";
import FeaturedProductCard from "./FeaturedProductCard";
import LoadMoreButton, { PRODUCT_PAGE_SIZE } from "./LoadMoreButton";

interface FeaturedProductGridProps {
  products: Product[];
  emptyMessage?: string;
}

export default function FeaturedProductGrid({
  products,
  emptyMessage = "Inga produkter hittades.",
}: FeaturedProductGridProps) {
  const [visibleCount, setVisibleCount] = useState(PRODUCT_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PRODUCT_PAGE_SIZE);
  }, [products]);

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center border border-[#d1d5db] bg-[#f9fafb] rounded-lg">
        <span className="text-4xl mb-4">🔍</span>
        <p className="text-sm text-[#6b7280]">{emptyMessage}</p>
      </div>
    );
  }

  const visibleProducts = products.slice(0, visibleCount);

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-2 sm:gap-x-4 gap-y-4 sm:gap-y-8">
        {visibleProducts.map(product => (
          <FeaturedProductCard key={product.id} product={product} />
        ))}
      </div>

      <LoadMoreButton
        shown={visibleProducts.length}
        total={products.length}
        onClick={() => setVisibleCount(count => count + PRODUCT_PAGE_SIZE)}
      />
    </div>
  );
}
