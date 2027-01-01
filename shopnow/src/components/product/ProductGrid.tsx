"use client";

import { useCallback, useState } from "react";
import type { Product } from "@/types";
import ProductCard from "./ProductCard";
import SheinEmptyProductsState from "./SheinEmptyProductsState";
import type { ProductCardSection } from "@/lib/productCardBadge";
import InfiniteScrollSentinel, {
  INFINITE_PAGE_SIZE,
} from "@/components/ui/animations/InfiniteScrollSentinel";

export interface ProductGridRemoteQuery {
  category?: string;
  sort?: string;
  featured?: boolean;
  sale?: boolean;
}

interface ProductGridProps {
  products: Product[];
  /** Total available products on server when `products` is an initial paginated batch */
  totalCount?: number;
  /** Optional server query parameters used to fetch additional batches on demand */
  remoteQuery?: ProductGridRemoteQuery;
  emptyMessage?: string;
  emptySubtitle?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  section?: ProductCardSection;
}

const REMOTE_BATCH_SIZE = 40;

export default function ProductGrid({
  products,
  totalCount,
  remoteQuery,
  emptyMessage = "Inga produkter hittades",
  emptySubtitle,
  emptyActionLabel = "Gå tillbaka",
  onEmptyAction,
  section = "default",
}: ProductGridProps) {
  const [loadedProducts, setLoadedProducts] = useState<Product[]>(products);
  const [resolvedTotal, setResolvedTotal] = useState<number>(
    totalCount ?? products.length
  );
  const [visibleCount, setVisibleCount] = useState(INFINITE_PAGE_SIZE);
  const [prevProducts, setPrevProducts] = useState(products);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [remoteOffset, setRemoteOffset] = useState(0);
  const [exhausted, setExhausted] = useState(
    !remoteQuery || products.length >= (totalCount ?? products.length)
  );

  if (products !== prevProducts) {
    setPrevProducts(products);
    setLoadedProducts(products);
    setResolvedTotal(totalCount ?? products.length);
    setVisibleCount(INFINITE_PAGE_SIZE);
    setRemoteOffset(0);
    setExhausted(
      !remoteQuery || products.length >= (totalCount ?? products.length)
    );
  }

  const effectiveTotal = Math.max(resolvedTotal, loadedProducts.length);

  const handleLoadMore = useCallback(async () => {
    const nextVisible = visibleCount + INFINITE_PAGE_SIZE;

    if (nextVisible <= loadedProducts.length || exhausted || !remoteQuery) {
      setVisibleCount(Math.min(nextVisible, loadedProducts.length));
      return;
    }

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
        const params = new URLSearchParams({
          offset: String(nextOffset),
          limit: String(REMOTE_BATCH_SIZE),
          compact: "1",
        });
        if (remoteQuery.category) params.set("category", remoteQuery.category);
        if (remoteQuery.sort) params.set("sort", remoteQuery.sort);
        if (remoteQuery.featured) params.set("featured", "true");
        if (remoteQuery.sale) params.set("sale", "true");

        const res = await fetch(`/api/products?${params.toString()}`);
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
      setResolvedTotal(
        reachedEnd
          ? nextLoadedCount
          : Math.max(latestHeaderTotal, nextLoadedCount)
      );
      setVisibleCount(Math.min(nextVisible, nextLoadedCount));
    } catch {
      setVisibleCount(Math.min(nextVisible, loadedProducts.length));
    } finally {
      setIsFetchingMore(false);
    }
  }, [
    effectiveTotal,
    exhausted,
    isFetchingMore,
    loadedProducts,
    remoteOffset,
    remoteQuery,
    visibleCount,
  ]);

  if (loadedProducts.length === 0) {
    return (
      <SheinEmptyProductsState
        title={emptyMessage}
        subtitle={emptySubtitle}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  const visibleProducts = loadedProducts.slice(0, visibleCount);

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
        total={effectiveTotal}
        onLoadMore={handleLoadMore}
        isLoading={isFetchingMore}
        maxAutoLoads={5}
      />
    </div>
  );
}
