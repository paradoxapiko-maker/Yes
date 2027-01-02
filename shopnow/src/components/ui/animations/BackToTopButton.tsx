"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/**
 * Floating SHEIN-style Back-to-Top button with smooth reveal & tactile microinteraction.
 * Sits cleanly above the 52px mobile bottom navigation bar.
 */
export default function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        setVisible(window.scrollY > 520);
        rafId = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Tillbaka till toppen"
      title="Tillbaka till toppen"
      className={`fixed right-3 sm:right-6 bottom-[66px] md:bottom-8 z-40 w-9 h-9 bg-transparent text-[#222222] hover:opacity-70 flex items-center justify-center shein-tap transition-all duration-300 cursor-pointer ${
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      <ArrowUp className="w-5 h-5" strokeWidth={1.8} />
    </button>
  );
}
