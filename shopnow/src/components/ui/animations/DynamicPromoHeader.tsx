"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  DEFAULT_PROMO_MESSAGES,
  type PromoMessage,
} from "@/lib/promoDefaults";

interface DynamicPromoHeaderProps {
  /** Rotation interval in milliseconds (default 4000ms = 4 seconds). */
  intervalMs?: number;
}

/**
 * Dynamic Promotional Header & Rotating Announcement Banner (SHEIN.se inspired).
 * - Fetches admin-managed messages from GET /api/promo-messages (falls back to defaults with 0 CLS).
 * - Rotates automatically every 3–5 seconds with smooth vertical slide/fade transitions.
 * - Fixed height so logo, search bar, cart, and category nav never shift.
 * - Works smoothly on both mobile and desktop; pauses on hover/focus.
 */
export default function DynamicPromoHeader({
  intervalMs = 4000,
}: DynamicPromoHeaderProps) {
  const [messages, setMessages] = useState<PromoMessage[]>(
    DEFAULT_PROMO_MESSAGES
  );
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/promo-messages")
      .then((res) => (res.ok ? (res.json() as Promise<PromoMessage[]>) : null))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setMessages(data);
          setIndex(0);
        }
      })
      .catch(() => {
        // Behåll standardmeddelanden vid nätverksfel
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (paused || messages.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [paused, messages.length, intervalMs]);

  if (messages.length === 0) return null;

  const current = messages[index % messages.length] ?? messages[0];

  const goPrev = () =>
    setIndex((prev) => (prev - 1 + messages.length) % messages.length);
  const goNext = () => setIndex((prev) => (prev + 1) % messages.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null || endX === null) return;
    const delta = endX - startX;
    if (Math.abs(delta) > 36 && messages.length > 1) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const innerContent = (
    <span
      key={`${current.id}-${index}`}
      className="shein-promo-slide-in inline-flex items-center justify-center gap-1.5 sm:gap-2 max-w-full min-w-0 px-1"
    >
      {current.badge && (
        <span className="shrink-0 px-1.5 py-[1px] text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider rounded-[2px] bg-white/20 leading-tight">
          {current.badge}
        </span>
      )}
      <span className="truncate text-[11px] sm:text-[12px] font-medium tracking-[0.01em]">
        {current.text}
      </span>
    </span>
  );

  return (
    <div
      role="region"
      aria-label="Aktuella kampanjer"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="shein-promo-shimmer relative w-full h-[30px] sm:h-[34px] transition-colors duration-500 select-none"
      style={{
        backgroundColor: current.bg_color,
        color: current.text_color,
      }}
    >
      <div className="max-w-[1440px] mx-auto h-full px-2 sm:px-6 lg:px-10 flex items-center justify-between gap-2">
        {/* Desktop prev arrow */}
        {messages.length > 1 ? (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Föregående kampanj"
            className="hidden sm:flex w-6 h-6 items-center justify-center opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="hidden sm:block w-6 shrink-0" aria-hidden="true" />
        )}

        {/* Rotating announcement content */}
        <div className="flex-1 min-w-0 flex items-center justify-center overflow-hidden">
          {current.href ? (
            <Link
              href={current.href}
              className="inline-flex items-center justify-center max-w-full min-w-0 hover:underline underline-offset-2"
            >
              {innerContent}
            </Link>
          ) : (
            innerContent
          )}
        </div>

        {/* Desktop next arrow + subtle mobile dot indicator */}
        {messages.length > 1 ? (
          <>
            <button
              type="button"
              onClick={goNext}
              aria-label="Nästa kampanj"
              className="hidden sm:flex w-6 h-6 items-center justify-center opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <div
              className="flex sm:hidden items-center gap-1 shrink-0 pr-0.5"
              aria-hidden="true"
            >
              {messages.map((m, i) => (
                <span
                  key={m.id}
                  className="h-1 rounded-full transition-all duration-300"
                  style={{
                    width: i === index % messages.length ? "10px" : "4px",
                    backgroundColor: current.text_color,
                    opacity: i === index % messages.length ? 0.95 : 0.38,
                  }}
                />
              ))}
            </div>
          </>
        ) : (
          <span className="hidden sm:block w-6 shrink-0" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
