"use client";

import Link from "next/link";
import { useLocale } from "@/store/localeStore";

interface MobileSheinTrendsPillProps {
  categoryName?: string | null;
  categorySlug?: string | null;
  productSlug: string;
  mode?: "store" | "hashtag";
  /** Breakpoint class that hides this mobile-only pill on desktop (default: "md:hidden") */
  hideClassName?: string;
}

/**
 * SHEIN.com mobile-only "Trends | [store/#] Category ›" pill strip
 * rendered directly below the product image inside the white card footer.
 */
export default function MobileSheinTrendsPill({
  categoryName,
  categorySlug,
  productSlug,
  mode = "store",
  hideClassName = "md:hidden",
}: MobileSheinTrendsPillProps) {
  const { t, translateCategory } = useLocale();
  const label = categoryName?.trim();
  if (!label) return null;

  const href = categorySlug
    ? `/category/${categorySlug}`
    : `/products/${productSlug}`;

  return (
    <div className={`${hideClassName} mb-[5px] flex items-center`}>
      <Link
        href={href}
        className="inline-flex items-center max-w-full h-[18px] rounded-[3px] overflow-hidden bg-[#f4f1ff] active:opacity-80"
      >
        <span className="shrink-0 h-full inline-flex items-center px-[5px] bg-gradient-to-r from-[#7b5cf6] to-[#936ffa] text-white text-[10px] font-extrabold italic leading-none tracking-[-0.01em]">
          {t.trends}
        </span>
        <span className="inline-flex items-center gap-[3px] min-w-0 h-full px-[5px] text-[#7352e8] text-[10.5px] font-medium leading-none">
          {mode === "store" ? (
            <svg
              width="10"
              height="10"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[10px] h-[10px] shrink-0"
              aria-hidden="true"
            >
              <path d="M2.2 6.5 3.1 2.8h9.8l.9 3.7" />
              <path d="M2.2 6.5a1.9 1.9 0 0 0 3.8 0 1.9 1.9 0 0 0 3.9 0 1.9 1.9 0 0 0 3.9 0" />
              <path d="M3.2 8.4v4.8h9.6V8.4" />
              <path d="M6.6 13.2V10.4h2.8v2.8" />
            </svg>
          ) : (
            <span className="shrink-0 font-semibold">#</span>
          )}
          <span className="truncate">{translateCategory(label)}</span>
          <svg
            width="9"
            height="9"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-[9px] h-[9px] shrink-0 opacity-80"
            aria-hidden="true"
          >
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </span>
      </Link>
    </div>
  );
}
