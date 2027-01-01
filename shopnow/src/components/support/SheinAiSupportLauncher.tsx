"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUp, MessageCircle } from "lucide-react";
import { useLocale } from "@/store/localeStore";

const LazySheinAiSupportWidget = dynamic(
  () => import("./SheinAiSupportWidget"),
  { ssr: false }
);

/**
 * Boozt-inspirerad flytande AI-kundtjänstknapp längst ned till höger
 * (stilren skandinavisk svart/vit färgsättning med diskret grön online-indikator)
 * + diskret Tillbaka-till-toppen-knapp ovanför vid scroll.
 * Laddar fullständig chattwidget först vid klick eller custom event.
 */
export default function SheinAiSupportLauncher() {
  const pathname = usePathname();
  const { language } = useLocale();
  const [activated, setActivated] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const isCartOrCheckout = pathname === "/cart" || pathname === "/checkout";

  useEffect(() => {
    if (activated) return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        setShowBackToTop(window.scrollY > 520);
        rafId = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activated]);

  useEffect(() => {
    if (activated) return;
    const onOpenEvent = () => setActivated(true);
    window.addEventListener("nu75:open-ai-support", onOpenEvent);
    window.addEventListener("noweste:open-ai-support", onOpenEvent);
    return () => {
      window.removeEventListener("nu75:open-ai-support", onOpenEvent);
      window.removeEventListener("noweste:open-ai-support", onOpenEvent);
    };
  }, [activated]);

  if (activated) {
    return <LazySheinAiSupportWidget initialOpen />;
  }

  const shortLabel = language === "sv" ? "Chatt" : "Chat";
  const fullLabel = language === "sv" ? "Kundtjänst" : "Customer Service";
  const backToTopLabel = language === "sv" ? "Till toppen" : "Back to top";

  return (
    <div
      className={`fixed right-3 sm:right-6 z-40 flex flex-col items-end gap-2 transition-all duration-200 ${
        isCartOrCheckout
          ? "bottom-[118px] md:bottom-6"
          : "bottom-[68px] md:bottom-6"
      }`}
    >
      {/* Diskret Tillbaka-till-toppen ovanför chattknappen så chatten alltid ligger längst ned till höger */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label={backToTopLabel}
        title={backToTopLabel}
        className={`w-[38px] h-[38px] rounded-full bg-white/95 border border-[#e4e4e7] text-[#111111] shadow-[0_4px_14px_rgba(0,0,0,0.1)] flex items-center justify-center shein-tap hover:bg-[#111111] hover:text-white hover:border-[#111111] transition-all duration-300 cursor-pointer ${
          showBackToTop
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-3 pointer-events-none h-0 overflow-hidden border-0 shadow-none"
        }`}
      >
        <ArrowUp className="w-4 h-4" strokeWidth={2.1} />
      </button>

      {/* Boozt-modell: Skandinavisk mörk pill-knapp med ren chattikon, tydlig text & grön statuspunkt */}
      <button
        type="button"
        onClick={() => setActivated(true)}
        aria-label={fullLabel}
        aria-expanded={false}
        title={fullLabel}
        className="group inline-flex items-center gap-2 h-[42px] sm:h-[44px] pl-3.5 pr-4 rounded-full bg-[#111111] hover:bg-[#222222] text-white border border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.22)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer shein-tap"
      >
        <span className="relative flex items-center justify-center">
          <MessageCircle
            className="w-[18px] h-[18px] text-white transition-transform duration-200 group-hover:scale-105"
            strokeWidth={2}
          />
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-[8px] h-[8px] rounded-full bg-[#10b981] ring-2 ring-[#111111]"
          />
        </span>
        <span className="text-[12.5px] sm:text-[13px] font-semibold tracking-[0.02em] leading-none whitespace-nowrap">
          <span className="sm:hidden">{shortLabel}</span>
          <span className="hidden sm:inline">{fullLabel}</span>
        </span>
      </button>
    </div>
  );
}
