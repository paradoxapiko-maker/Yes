"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/store/localeStore";

export const PRODUCT_PAGE_SIZE = 50;

interface LoadMoreButtonProps {
  shown: number;
  total: number;
  onClick: () => void;
}

/**
 * Centrerad "Visa mer"-knapp i Shein-stil på desktop samt automatisk
 * inläsning (infinite scroll) vid scrollning i mobilvyn.
 */
export default function LoadMoreButton({
  shown,
  total,
  onClick,
}: LoadMoreButtonProps) {
  const { t } = useLocale();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onClickRef = useRef(onClick);

  useEffect(() => {
    onClickRef.current = onClick;
  }, [onClick]);

  const hasMore = shown < total;

  useEffect(() => {
    if (!hasMore) return;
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
          onClickRef.current();
        }
      },
      { rootMargin: "0px 0px 400px 0px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, shown]);

  if (!hasMore) return null;

  return (
    <>
      <div ref={sentinelRef} className="md:hidden h-1 w-full" aria-hidden="true" />
      <div className="hidden md:flex flex-col items-center justify-center mt-8 sm:mt-10 gap-2">
        <button
          type="button"
          onClick={onClick}
          className="min-w-[220px] sm:min-w-[260px] h-10 sm:h-11 px-10 rounded-[2px] bg-white border border-[#222222] text-xs sm:text-sm font-bold tracking-wider text-[#222222] hover:bg-[#222222] hover:text-white transition-colors cursor-pointer"
        >
          {t.viewMore}
        </button>
      </div>
    </>
  );
}
