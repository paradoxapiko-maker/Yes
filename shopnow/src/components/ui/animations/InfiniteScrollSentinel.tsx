"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/store/localeStore";

export const INFINITE_PAGE_SIZE = 20;

interface InfiniteScrollSentinelProps {
  shown: number;
  total: number;
  onLoadMore: () => void;
  isLoading?: boolean;
  /** Kept for backwards compatibility with existing callers. */
  maxAutoLoads?: number;
}

/**
 * Stegvis produktvisning med tydlig "Visa mer"-knapp på desktop och automatisk
 * inläsning (infinite scroll) vid scrollning i mobilvyn.
 */
export default function InfiniteScrollSentinel({
  shown,
  total,
  onLoadMore,
  isLoading = false,
}: InfiniteScrollSentinelProps) {
  const { t, languageOption } = useLocale();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  const safeShown = Math.min(shown, total);
  const hasMore = total > 0 && safeShown < total;

  useEffect(() => {
    if (!hasMore || isLoading) return;
    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const target = sentinelRef.current;
    if (!target) return;

    const mediaQuery = window.matchMedia("(max-width: 767px)");
    let triggered = false;

    const observer = new IntersectionObserver(
      (entries) => {
        if (triggered) return;
        const entry = entries[0];
        if (entry?.isIntersecting && mediaQuery.matches) {
          triggered = true;
          onLoadMoreRef.current();
        }
      },
      { rootMargin: "0px 0px 400px 0px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isLoading, safeShown]);

  if (total === 0) return null;

  if (!hasMore) {
    return (
      <div className="mt-8 sm:mt-10 flex items-center justify-center gap-3 text-[11px] sm:text-xs text-[#959595]">
        <span className="w-8 h-[1px] bg-[#dcdcdc]" aria-hidden="true" />
        <span>
          {t.showingAllPrefix} {total.toLocaleString(languageOption.numberLocale)}{" "}
          {t.productsWord}
        </span>
        <span className="w-8 h-[1px] bg-[#dcdcdc]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <>
      <div ref={sentinelRef} className="md:hidden h-1 w-full" aria-hidden="true" />
      <div
        aria-live="polite"
        className="hidden md:flex mt-8 sm:mt-10 flex-col items-center justify-center"
      >
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoading}
          className="shein-tap min-w-[220px] sm:min-w-[260px] h-10 sm:h-11 px-10 rounded-[2px] bg-white border border-[#222222] text-xs sm:text-sm font-bold tracking-wider text-[#222222] hover:bg-[#222222] hover:text-white disabled:opacity-60 disabled:cursor-wait transition-colors cursor-pointer"
        >
          {isLoading ? "..." : t.viewMore}
        </button>
      </div>
    </>
  );
}
