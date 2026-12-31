"use client";

import { useCallback, useState } from "react";
import type { Product } from "@/types";
import FeaturedProductCard from "./FeaturedProductCard";
import SheinEmptyProductsState from "./SheinEmptyProductsState";
import type { ProductCardSection } from "@/lib/productCardBadge";
import InfiniteScrollSentinel, {
  INFINITE_PAGE_SIZE,
} from "@/components/ui/animations/InfiniteScrollSentinel";

interface FeaturedProductGridProps {
  products: Product[];
  /** Total available products from DB when `products` is an initial server batch */
  totalCount?: number;
  emptyMessage?: string;
  section?: ProductCardSection;
}

const REMOTE_BATCH_SIZE = 40;

export default function FeaturedProductGrid({
  products,
  totalCount,
  emptyMessage = "Inga produkter hittades.",
  section = "default",
}: FeaturedProductGridProps) {
  const [loadedProducts, setLoadedProducts] = useState<Product[]>(products);
  const [resolvedTotal, setResolvedTotal] = useState<number>(
    totalCount ?? products.length
  );
  const [visibleCount, setVisibleCount] = useState(INFINITE_PAGE_SIZE);
  const [prevProducts, setPrevProducts] = useState(products);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [remoteOffset, setRemoteOffset] = useState(0);
  const [exhausted, setExhausted] = useState(false);

  if (products !== prevProducts) {
    setPrevProducts(products);
    setLoadedProducts(products);
    setResolvedTotal(totalCount ?? products.length);
    setVisibleCount(INFINITE_PAGE_SIZE);
    setRemoteOffset(0);
    setExhausted(false);
  }

  const effectiveTotal = Math.max(resolvedTotal, loadedProducts.length);

  const handleLoadMore = useCallback(async () => {
    const nextVisible = visibleCount + INFINITE_PAGE_SIZE;

    // Om vi redan har buffrade produkter lokalt, visa dem omedelbart (0 ms)
    if (nextVisible <= loadedProducts.length || exhausted) {
      setVisibleCount(Math.min(nextVisible, loadedProducts.length));
      return;
    }

    // Hämta nästa kompakta batch från /api/products vid behov
    if (isFetchingMore) return;
    setIsFetchingMore(true);
    try {
      const existingIds = new Set(loadedProducts.map((p) => p.id));
      const newlyAdded: Product[] = [];
      let attempts = 0;
      let latestHeaderTotal = effectiveTotal;
      let nextOffset = remoteOffset;
      let reachedEnd = false;

      while (
        loadedProducts.length + newlyAdded.length < nextVisible &&
        attempts < 3
      ) {
        attempts += 1;
        const res = await fetch(
          `/api/products?offset=${nextOffset}&limit=${REMOTE_BATCH_SIZE}&compact=1`
        );
        if (!res.ok) break;

        const headerTotal = Number.parseInt(
          res.headers.get("X-Total-Count") ?? "",
          10
        );
        if (Number.isFinite(headerTotal) && headerTotal > 0) {
          latestHeaderTotal = headerTotal;
        }

        const batch = (await res.json()) as Product[];
        if (!Array.isArray(batch) || batch.length === 0) {
          reachedEnd = true;
          break;
        }

        nextOffset += batch.length;
        for (const item of batch) {
          if (!existingIds.has(item.id)) {
            existingIds.add(item.id);
            newlyAdded.push(item);
          }
        }

        if (batch.length < REMOTE_BATCH_SIZE) {
          reachedEnd = true;
          break;
        }
      }

      setRemoteOffset(nextOffset);
      if (reachedEnd) {
        setExhausted(true);
      }

      const nextLoadedCount = loadedProducts.length + newlyAdded.length;
      if (newlyAdded.length > 0) {
        setLoadedProducts((prev) => [...prev, ...newlyAdded]);
      }
      if (reachedEnd) {
        setResolvedTotal(nextLoadedCount);
      } else {
        setResolvedTotal(Math.max(latestHeaderTotal, nextLoadedCount));
      }
      setVisibleCount(Math.min(nextVisible, nextLoadedCount));
    } catch {
      setVisibleCount(Math.min(nextVisible, loadedProducts.length));
    } finally {
      setIsFetchingMore(false);
    }
  }, [effectiveTotal, exhausted, isFetchingMore, loadedProducts, remoteOffset, visibleCount]);

  if (loadedProducts.length === 0) {
    return (
      <SheinEmptyProductsState
        title={emptyMessage.replace(/\.$/, "")}
        actionLabel="Gå tillbaka"
      />
    );
  }

  const visibleProducts = loadedProducts.slice(0, visibleCount);

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-1.5 sm:gap-x-3 lg:gap-x-3.5 gap-y-2.5 sm:gap-y-5">
        {visibleProducts.map((product) => (
          <FeaturedProductCard
            key={product.id}
            product={product}
            section={section}
          />
        ))}
      </div>

      <InfiniteScrollSentinel
        shown={visibleProducts.length}
        total={effectiveTotal}
        onLoadMore={handleLoadMore}
        isLoading={isFetchingMore}
        maxAutoLoads={5}
      />
    </div>
  );
}
