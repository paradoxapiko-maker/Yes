"use client";

export const PRODUCT_PAGE_SIZE = 50;

interface LoadMoreButtonProps {
  shown: number;
  total: number;
  onClick: () => void;
}

/**
 * Centrerad "Visa mer"-knapp i Shein-stil. Visas när det finns fler produkter
 * att ladda och försvinner automatiskt när alla produkter är synliga.
 */
export default function LoadMoreButton({
  shown,
  total,
  onClick,
}: LoadMoreButtonProps) {
  if (shown >= total) return null;

  return (
    <div className="flex flex-col items-center justify-center mt-8 sm:mt-10 gap-2">
      <button
        type="button"
        onClick={onClick}
        className="min-w-[220px] sm:min-w-[260px] h-10 sm:h-11 px-10 rounded-[2px] bg-white border border-[#222222] text-xs sm:text-sm font-bold tracking-wider text-[#222222] hover:bg-[#222222] hover:text-white transition-colors cursor-pointer"
      >
        Visa mer
      </button>
    </div>
  );
}
