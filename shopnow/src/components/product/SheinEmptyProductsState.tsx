"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "@/store/localeStore";

interface SheinEmptyProductsStateProps {
  /** Main message shown directly under the icon (default: "Inga produkter hittades") */
  title?: string;
  /** Optional secondary descriptive line */
  subtitle?: string;
  /** Label for the centered outlined button (default: "Gå tillbaka") */
  actionLabel?: string;
  /** Custom click handler; defaults to navigating back or to /products */
  onAction?: () => void;
  /** Compact mode for inline search dropdowns */
  compact?: boolean;
}

/**
 * Minimalist SHEIN.com tailor's mannequin / dress-form icon with subtle sparkle accents.
 */
export function SheinMannequinIcon({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top finial / neck knob */}
      <circle cx="40" cy="11.5" r="2.2" stroke="#222222" strokeWidth="1.5" />
      <line x1="40" y1="13.7" x2="40" y2="17" stroke="#222222" strokeWidth="1.5" strokeLinecap="round" />

      {/* Dress-form torso silhouette */}
      <path
        d="M35.5 17H44.5C46.2 17 47.6 18.2 48 19.9L49.2 25.5C49.5 27 49 28.6 47.9 29.7L45.6 32C44.9 32.7 44.7 33.8 45.1 34.7L49.8 45.2C50.4 46.6 49.4 48.2 47.8 48.2H32.2C30.6 48.2 29.6 46.6 30.2 45.2L34.9 34.7C35.3 33.8 35.1 32.7 34.4 32L32.1 29.7C31 28.6 30.5 27 30.8 25.5L32 19.9C32.4 18.2 33.8 17 35.5 17Z"
        stroke="#222222"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Stand pole & base */}
      <line x1="40" y1="48.2" x2="40" y2="66" stroke="#222222" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M35.5 66C36.8 63.6 38.3 62.5 40 62.5C41.7 62.5 43.2 63.6 44.5 66"
        stroke="#222222"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Subtle floor line */}
      <line x1="17" y1="66.5" x2="63" y2="66.5" stroke="#d4d4d4" strokeWidth="1.25" strokeLinecap="round" />

      {/* Left sparkle & micro dot */}
      <path
        d="M23 27.5V31.5M21 29.5H25"
        stroke="#767676"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="20.5" cy="39" r="1.2" fill="#999999" />

      {/* Right sparkle & micro dot */}
      <path
        d="M57 23.5V27.5M55 25.5H59"
        stroke="#767676"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="59.5" cy="35" r="1.2" fill="#999999" />
    </svg>
  );
}

/**
 * SHEIN.com-style empty product / no search results state for both desktop and mobile.
 */
export default function SheinEmptyProductsState({
  title,
  subtitle,
  actionLabel,
  onAction,
  compact = false,
}: SheinEmptyProductsStateProps) {
  const router = useRouter();
  const { t } = useLocale();
  const resolvedTitle = title ?? t.noProductsFound;
  const resolvedActionLabel = actionLabel ?? t.goBack;

  const handleAction = () => {
    if (onAction) {
      onAction();
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/products");
    }
  };

  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center bg-white">
        <SheinMannequinIcon className="w-14 h-14 mb-2.5" />
        <p className="text-[13px] font-medium text-[#555555]">{resolvedTitle}</p>
        {subtitle && (
          <p className="mt-1 text-[12px] text-[#888888] max-w-xs">{subtitle}</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 sm:py-24 px-4 text-center bg-white">
      <SheinMannequinIcon className="w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] mb-3.5" />

      <p className="text-[14px] sm:text-[15px] font-normal text-[#555555] leading-relaxed">
        {resolvedTitle}
      </p>

      {subtitle && (
        <p className="mt-1 text-[12.5px] sm:text-[13px] text-[#888888] max-w-md leading-relaxed">
          {subtitle}
        </p>
      )}

      {resolvedActionLabel && (
        <button
          type="button"
          onClick={handleAction}
          className="shein-tap mt-6 min-w-[156px] h-[40px] px-7 border border-[#d4d4d4] hover:border-[#222222] bg-white text-[13px] font-bold text-[#222222] rounded-[2px] transition-colors cursor-pointer"
        >
          {resolvedActionLabel}
        </button>
      )}
    </div>
  );
}
