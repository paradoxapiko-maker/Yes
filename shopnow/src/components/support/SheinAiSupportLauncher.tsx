"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUp, MessageSquare, Sparkles } from "lucide-react";
import { useLocale } from "@/store/localeStore";

const LazySheinAiSupportWidget = dynamic(
  () => import("./SheinAiSupportWidget"),
  { ssr: false }
);

/**
 * Boozt.com-modellerad flytande AI-kundtjänstknapp längst ned till höger:
 * - Ren cirkulär mörk knapp (#241D26) med tunn ljus pratbubbla och AI-stjärna
 * - Ingen störande textetikett eller blinkande statuspunkt (skandinavisk minimalism)
 * - Diskret Tillbaka-till-toppen-knapp ovanför vid scroll
 * - Laddar den fullständiga chattwidgeten först vid klick eller custom event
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

  const openChatLabel =
    language === "sv"
      ? "Öppna kundtjänst och AI-assistent"
      : "Open customer service and AI assistant";
  const backToTopLabel = language === "sv" ? "Till toppen" : "Back to top";

  return (
    <div
      className={`fixed right-3 md:right-[18px] z-40 flex flex-col items-center gap-2.5 transition-all duration-200 ${
        isCartOrCheckout
          ? "bottom-[118px] md:bottom-[32px]"
          : "bottom-[72px] md:bottom-[32px]"
      }`}
    >
      {/* Diskret Tillbaka-till-toppen ovanför chattknappen */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label={backToTopLabel}
        title={backToTopLabel}
        className={`w-[36px] h-[36px] bg-transparent text-[#241D26] flex items-center justify-center shein-tap hover:opacity-70 transition-all duration-300 cursor-pointer ${
          showBackToTop
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-3 pointer-events-none h-0 overflow-hidden"
        }`}
      >
        <ArrowUp className="w-[18px] h-[18px]" strokeWidth={1.8} />
      </button>

      {/* Boozt.se-modell: Cirkulär #241D26 AI-chattknapp med tunn pratbubbla & AI-stjärna */}
      <button
        type="button"
        onClick={() => setActivated(true)}
        aria-label={openChatLabel}
        aria-expanded={false}
        title={language === "sv" ? "Kundtjänst · AI-assistent" : "Customer Service · AI Assistant"}
        className="group relative flex items-center justify-center w-[56px] h-[56px] md:w-[62px] md:h-[62px] rounded-full bg-[#241D26] hover:bg-[#332936] text-[#FBF6F1] transition-all duration-300 hover:scale-[1.03] cursor-pointer shein-tap"
      >
        <MessageSquare
          className="w-[26px] h-[26px] md:w-[28px] md:h-[28px] text-[#FBF6F1] transition-transform duration-300 group-hover:scale-105"
          strokeWidth={1.35}
        />
        <Sparkles
          className="absolute w-[11px] h-[11px] md:w-[12px] md:h-[12px] -mt-[2px] text-[#F8EBEB]"
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
