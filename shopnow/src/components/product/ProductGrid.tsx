"use client";

import { useCallback, useState } from "react";
import type { Product } from "@/types";
import ProductCard from "./ProductCard";
import SheinEmptyProductsState from "./SheinEmptyProductsState";
import type { ProductCardSection } from "@/lib/productCardBadge";
import InfiniteScrollSentinel, {
  INFINITE_PAGE_SIZE,
} from "@/components/ui/animations/InfiniteScrollSentinel";

interface ProductGridProps {
  products: Product[];
  emptyMessage?: string;
  emptySubtitle?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  section?: ProductCardSection;
}

export default function ProductGrid({
  products,
  emptyMessage = "Inga produkter hittades",
  emptySubtitle,
  emptyActionLabel = "Gå tillbaka",
  onEmptyAction,
  section = "default",
}: ProductGridProps) {
  const [visibleCount, setVisibleCount] = useState(INFINITE_PAGE_SIZE);
  const [prevProducts, setPrevProducts] = useState(products);

  if (products !== prevProducts) {
    setPrevProducts(products);
    setVisibleCount(INFINITE_PAGE_SIZE);
  }

  const handleLoadMore = useCallback(() => {
    setVisibleCount((count) => Math.min(count + INFINITE_PAGE_SIZE, products.length));
  }, [products.length]);

  if (products.length === 0) {
    return (
      <SheinEmptyProductsState
        title={emptyMessage}
        subtitle={emptySubtitle}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  const visibleProducts = products.slice(0, visibleCount);

  return (
    <div className="-mx-3 sm:-mx-6 md:mx-0 bg-[#f6f6f6] md:bg-transparent px-1.5 py-2 md:p-0">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-1.5 sm:gap-x-2.5 md:gap-x-3 lg:gap-x-3.5 gap-y-2.5 sm:gap-y-3 md:gap-y-5">
        {visibleProducts.map((product) => (
          <div key={product.id}>
            <ProductCard product={product} section={section} />
          </div>
        ))}
      </div>

      <InfiniteScrollSentinel
        shown={visibleProducts.length}
        total={products.length}
        onLoadMore={handleLoadMore}
        maxAutoLoads={5}
      />
    </div>
  );
}
