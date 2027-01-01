"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Check,
  Clock,
  Copy,
  Gift,
  Loader2,
  RotateCw,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import type { CouponTierPercent } from "@/lib/coupons";
import { useCartStore } from "@/store/cartStore";
import SparkleStarField from "./SparkleStarField";

const SpinToWinWheel = dynamic(() => import("./SpinToWinWheel"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[280px] items-center justify-center text-[12px] text-[#666666]">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#111111]" />
      Laddar lyckohjulet…
    </div>
  ),
});

const ScratchAndWinCard = dynamic(() => import("./ScratchAndWinCard"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[220px] items-center justify-center text-[12px] text-[#666666]">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#111111]" />
      Laddar skraplotten…
    </div>
  ),
});

type PromoModalTab = "popup" | "spin" | "scratch";

const BANNER_TEASERS: readonly {
  percent: CouponTierPercent;
  text: string;
  tab: PromoModalTab;
}[] = [
  { percent: 100, text: "Upp till 100 % rabatt", tab: "popup" },
  { percent: 75, text: "Snurra & vinn upp till 100 %", tab: "spin" },
  { percent: 60, text: "Skrapa & vinn rabattkupong", tab: "scratch" },
];

const POPUP_QUICK_TIERS: readonly CouponTierPercent[] = [40, 60, 80, 100];
const SESSION_DISMISS_KEY = "noweste_promo_popup_seen_v1";

/**
 * Flytande reklambanner (Floating Promotional Banner) + Animerat rabattfönster
 * (Animated Discount Pop-up) med Snurra & Vinn (Spin-to-Win) samt Skrapa & Vinn
 * (Scratch & Win). Placeras snyggt nere till vänster så den aldrig kolliderar
 * med AI-kundtjänsten nere till höger.
 */
export default function PromotionalInteractiveSuite() {
  const pathname = usePathname();
  const { setAppliedCoupon } = useCartStore();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [teaserIdx, setTeaserIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PromoModalTab>("popup");
  const [selectedPopupTier, setSelectedPopupTier] =
    useState<CouponTierPercent>(60);
  const [claimingPopup, setClaimingPopup] = useState(false);
  const [popupClaimedCode, setPopupClaimedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isExcludedRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/auth");

  // Rotate floating banner teaser messages smoothly
  useEffect(() => {
    const interval = window.setInterval(() => {
      setTeaserIdx((prev) => (prev + 1) % BANNER_TEASERS.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, []);

  // Listen for custom open events from PromotionalOffersHub or other CTAs
  useEffect(() => {
    const onOpenModal = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: PromoModalTab }>).detail;
      setActiveTab(detail?.tab ?? "popup");
      setModalOpen(true);
    };
    window.addEventListener("noweste:open-promo-modal", onOpenModal);
    return () =>
      window.removeEventListener("noweste:open-promo-modal", onOpenModal);
  }, []);

  // Close modal with Escape key
  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  // Show the animated discount pop-up once per session on homepage after gentle dwell
  useEffect(() => {
    if (pathname !== "/" || isExcludedRoute) return;
    try {
      if (window.sessionStorage.getItem(SESSION_DISMISS_KEY)) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        if (window.sessionStorage.getItem(SESSION_DISMISS_KEY)) return;
        window.sessionStorage.setItem(SESSION_DISMISS_KEY, "1");
      } catch {
        // ignore
      }
      setActiveTab("popup");
      setModalOpen(true);
    }, 14000);
    return () => window.clearTimeout(timer);
  }, [pathname, isExcludedRoute]);

  const handleClaimPopupCoupon = async () => {
    if (claimingPopup) return;
    setClaimingPopup(true);
    try {
      const res = await fetch("/api/coupons/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discountPercent: selectedPopupTier,
          campaignLabel: `EXKLUSIV KUPONG · ${selectedPopupTier} % RABATT`,
          codePrefix: "VIP",
          offerUrl: "/products?sale=true",
          visualTheme: selectedPopupTier >= 80 ? "amber_aurora" : "crimson_drop",
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success && data.coupon) {
        setAppliedCoupon({
          code: data.coupon.code,
          discountPercent: data.coupon.discountPercent,
          maxDeductionSek: data.coupon.maxDeductionSek,
          deductedSek: data.coupon.deductedSek,
          expiresAt: data.coupon.expiresAt,
          campaignLabel: data.coupon.campaignLabel,
          categoryLabel: data.coupon.categoryLabel,
          minOrderSek: data.coupon.minOrderSek,
          offerUrl: data.coupon.offerUrl,
        });
        setPopupClaimedCode(data.coupon.code as string);
      }
    } catch {
      // ignore network error
    } finally {
      setClaimingPopup(false);
    }
  };

  const handleCopyPopupCode = async () => {
    if (!popupClaimedCode) return;
    try {
      await navigator.clipboard.writeText(popupClaimedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (isExcludedRoute) return null;

  const currentTeaser = BANNER_TEASERS[teaserIdx % BANNER_TEASERS.length];
  const isCart = pathname === "/cart";

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════
          FLOATING PROMOTIONAL BANNER (Bottom-left — zero clash with Boozt AI)
          ═══════════════════════════════════════════════════════════════ */}
      {bannerVisible && !modalOpen && (
        <div
          className={`fixed left-3 sm:left-6 z-40 nw-floating-banner ${
            isCart ? "bottom-[118px] md:bottom-6" : "bottom-[68px] md:bottom-6"
          }`}
        >
          <div className="relative flex items-center gap-2 rounded-full border border-[#e5b963]/55 bg-[#111111]/95 pl-2.5 pr-1.5 py-1.5 text-white shadow-[0_10px_28px_rgba(17,17,17,0.28)] backdrop-blur-md nw-coupon-shimmer">
            <button
              type="button"
              onClick={() => {
                setActiveTab(currentTeaser.tab);
                setModalOpen(true);
              }}
              className="flex items-center gap-2 text-left cursor-pointer shein-tap"
            >
              <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6d379] to-[#fa6338] text-[#111111]">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="flex flex-col leading-tight pr-1">
                <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#f6d379]">
                  Erbjudande
                </span>
                <span
                  key={currentTeaser.text}
                  className="text-[11.5px] sm:text-[12px] font-bold text-white whitespace-nowrap shein-promo-slide-in"
                >
                  {currentTeaser.text}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Stäng kampanjbanner"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          ANIMATED DISCOUNT POP-UP + SPIN-TO-WIN + SCRATCH & WIN MODAL
          ═══════════════════════════════════════════════════════════════ */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exklusiva rabatter och erbjudanden"
          className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-[3px] shein-backdrop-enter"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="relative w-full max-w-[440px] max-h-[92vh] overflow-y-auto rounded-[14px] bg-white border border-[#e5e5e5] shadow-[0_24px_60px_rgba(0,0,0,0.3)] nw-popup-enter">
            {/* Dark Luxury Header */}
            <div className="relative overflow-hidden bg-gradient-to-r from-[#111111] via-[#1f1a15] to-[#111111] px-5 py-4 text-white">
              <SparkleStarField variant="gold" />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#f6d379]">
                    <Sparkles className="h-3 w-3" />
                    Noweste Kampanjcenter
                  </span>
                  <h2 className="mt-1 text-[18px] font-black tracking-tight text-white">
                    Lås upp din rabattprocent
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Stäng"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Segmented Tabs */}
              <div className="relative z-10 mt-3.5 grid grid-cols-3 gap-1.5 rounded-[8px] bg-white/10 p-1">
                {(
                  [
                    { id: "popup", label: "Kupong", icon: Tag },
                    { id: "spin", label: "Snurra", icon: RotateCw },
                    { id: "scratch", label: "Skrapa", icon: Gift },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-[11.5px] font-bold transition-all cursor-pointer ${
                        active
                          ? "bg-white text-[#111111] shadow-xs"
                          : "text-white/80 hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content Body */}
            <div className="p-5">
              {activeTab === "popup" && (
                <div className="space-y-4">
                  {/* Animated Discount Showcase Card */}
                  <div className="relative overflow-hidden rounded-[10px] border border-[#e5b963]/55 bg-gradient-to-br from-[#191511] via-[#261e15] to-[#111111] p-5 text-center text-white nw-coupon-shimmer">
                    <SparkleStarField variant="amber" dense />
                    <div className="relative z-10">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fa6338]/20 border border-[#fa6338]/40 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#ffb096]">
                        <Clock className="h-3 w-3" />
                        Tidsbegränsat erbjudande
                      </span>
                      <div className="mt-3 flex items-baseline justify-center gap-1.5 nw-percent-pop">
                        <span className="text-[54px] font-black leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-[#fef3c7] to-[#e5b963]">
                          {selectedPopupTier}%
                        </span>
                        <span className="text-[18px] font-extrabold uppercase tracking-[0.14em] text-[#f6d379]">
                          RABATT
                        </span>
                      </div>
                      <p className="mt-2 text-[12px] text-white/75">
                        Välj din rabattnivå nedan och aktivera kupongen med ett klick.
                      </p>
                    </div>
                  </div>

                  {/* Quick Percentage Selector Pills */}
                  <div className="grid grid-cols-4 gap-2">
                    {POPUP_QUICK_TIERS.map((tier) => {
                      const chosen = selectedPopupTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => {
                            setSelectedPopupTier(tier);
                            setPopupClaimedCode(null);
                          }}
                          className={`rounded-[6px] border py-2 text-[13px] font-black transition-all cursor-pointer shein-tap ${
                            chosen
                              ? "border-[#111111] bg-[#111111] text-[#f6d379] shadow-xs"
                              : "border-[#e5e5e5] bg-[#fafafa] text-[#222222] hover:border-[#222222]"
                          }`}
                        >
                          {tier} %
                        </button>
                      );
                    })}
                  </div>

                  {popupClaimedCode ? (
                    <div className="space-y-2.5 rounded-[8px] border border-[#007d49]/30 bg-[#eff8ed] p-3.5 text-center nw-popup-enter">
                      <p className="text-[12px] font-bold text-[#007d49]">
                        {selectedPopupTier} % rabatt aktiverad i din varukorg!
                      </p>
                      <div className="flex items-center justify-center gap-2">
                        <span className="rounded-[4px] border border-dashed border-[#111111] bg-white px-3 py-1 font-mono text-[13px] font-bold tracking-wider text-[#111111]">
                          {popupClaimedCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyPopupCode()}
                          className="inline-flex items-center gap-1 rounded-[4px] bg-[#111111] px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer shein-tap"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#6ee7b7]" />
                              Kopierad
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Kopiera
                            </>
                          )}
                        </button>
                      </div>
                      <Link
                        href="/products?sale=true"
                        onClick={() => setModalOpen(false)}
                        className="mt-1 flex h-[40px] w-full items-center justify-center rounded-[6px] bg-[#fa6338] hover:bg-[#e5532a] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors"
                      >
                        Shoppa med {selectedPopupTier} % rabatt
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={claimingPopup}
                      onClick={() => void handleClaimPopupCoupon()}
                      className="flex h-[44px] w-full items-center justify-center gap-2 rounded-[6px] bg-[#111111] hover:bg-black text-[12px] font-extrabold uppercase tracking-[0.14em] text-white transition-colors cursor-pointer disabled:opacity-60 shein-tap"
                    >
                      {claimingPopup ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-[#f6d379]" />
                          <span>Aktiverar kupong...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4 text-[#f6d379]" />
                          <span>Aktivera {selectedPopupTier} % rabatt</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              {activeTab === "spin" && <SpinToWinWheel />}
              {activeTab === "scratch" && <ScratchAndWinCard />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
