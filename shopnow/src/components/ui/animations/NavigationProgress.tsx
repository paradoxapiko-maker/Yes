"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Instant top navigation progress bar (SHEIN-style).
 * Activates immediately when any internal link is clicked so route transitions
 * never feel frozen or unresponsive while server data loads.
 */
export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  const [pendingRouteKey, setPendingRouteKey] = useState<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const active = pendingRouteKey === routeKey;

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [routeKey]);

  // Listen for clicks on internal <a> links to trigger immediate feedback
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.target === "_blank"
      ) {
        return;
      }
      try {
        const nextUrl = new URL(href, window.location.href);
        if (
          nextUrl.origin === window.location.origin &&
          (nextUrl.pathname !== window.location.pathname ||
            nextUrl.search !== window.location.search)
        ) {
          setPendingRouteKey(routeKey);
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
          timeoutRef.current = setTimeout(() => setPendingRouteKey(null), 8000);
        }
      } catch {
        // Ignorera ogiltiga URL:er
      }
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [routeKey]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[100] h-[2.5px] bg-[#fa6338]/15 overflow-hidden pointer-events-none"
    >
      <div
        className="h-full w-full bg-[#fa6338]"
        style={{
          animation: "shein-progress-indeterminate 1.1s ease-in-out infinite",
        }}
      />
    </div>
  );
}
