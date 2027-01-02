"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, TicketPercent, X } from "lucide-react";
import CouponCountdown from "@/components/cart/CouponCountdown";
import SheinCouponTicket from "@/components/marketing/SheinCouponTicket";
import type { StorefrontCouponItem } from "@/app/api/coupons/storefront-offers/route";
import { useCartStore } from "@/store/cartStore";

const POPUP_SESSION_KEY = "noweste_shein_coupon_popup_v2";
const BAR_DISMISSED_KEY = "noweste_shein_coupon_bar_dismissed_v2";
const CONFIRMATION_READY_COOKIE = "noweste_confirm_ready=1";

interface StorefrontOffersResponse {
  isLoggedIn: boolean;
  topDiscountPercent: number;
  coupons: StorefrontCouponItem[];
}

function hasPendingConfirmationFlow(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (
      params.get("registration_confirmed") === "1" ||
      Boolean(params.get("confirm_token"))
    ) {
      return true;
    }
    if (
      document.cookie
        .split(";")
        .some((c) => c.trim() === CONFIRMATION_READY_COOKIE)
    ) {
      return true;
    }
  } catch {
    // Ignorera URL/cookie-fel
  }
  return false;
}

/**
 * Autentiskt SHEIN.com-kupongsystem för webbplatsen (mobil & dator):
 * 1. Automatisk välkomst-/erbjudandepop-up i SHEIN:s exakta 375px-modalstil
 *    (vit modal, mjuk aprikos-toning i huvudet, #A63E00-rubrik, utskurna
 *    #FFF5F2/#FED0C2-kupongbiljetter med #F93A00-procent, utfällbar #F5F5F5-villkorspanel,
 *    rundad #000000/#F93A00 pill-knapp och vit cirkulär stäng-knapp ovanför kortet).
 * 2. Diskret nedre kuponglist i SHEIN-stil (skarp mörk list med #FF3351-knapp)
 *    så kunden när som helst kan öppna kupongerna igen utan kollision med
 *    kundtjänstknappen eller mobilens bottenmeny.
 */
export default function SheinCouponPopupSystem() {
  const pathname = usePathname();
  const { appliedCoupon, setAppliedCoupon, total } = useCartStore();

  const [coupons, setCoupons] = useState<StorefrontCouponItem[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [barVisible, setBarVisible] = useState(false);
  const [claimingKey, setClaimingKey] = useState<string | null>(null);
  const [claimingAll, setClaimingAll] = useState(false);
  const [claimedCodes, setClaimedCodes] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchedRef = useRef(false);

  const isExcludedRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/orders");

  const loadOffers = useCallback(async (): Promise<StorefrontCouponItem[]> => {
    try {
      const res = await fetch("/api/coupons/storefront-offers", {
        credentials: "same-origin",
      });
      if (!res.ok) return [];
      const data = (await res.json()) as StorefrontOffersResponse;
      if (Array.isArray(data?.coupons) && data.coupons.length > 0) {
        setCoupons(data.coupons);
        setIsLoggedIn(Boolean(data.isLoggedIn));
        return data.coupons;
      }
    } catch {
      // Ignorera nätverksfel
    }
    return [];
  }, []);

  // Ladda aktuella kuponger efter att initial rendering/LCP fått företräde
  // och visa automatisk SHEIN-pop-up en gång per session (~2,2 s total fördröjning)
  useEffect(() => {
    if (isExcludedRoute) return;
    if (hasPendingConfirmationFlow()) return;
    if (fetchedRef.current) return;

    let cancelled = false;
    let openTimer: number | null = null;
    let deferTimer: number | null = null;

    const init = async () => {
      const loaded = await loadOffers();
      if (cancelled || loaded.length === 0) return;

      let alreadySeen = false;
      let barDismissed = false;
      try {
        alreadySeen = window.sessionStorage.getItem(POPUP_SESSION_KEY) === "1";
        barDismissed =
          window.sessionStorage.getItem(BAR_DISMISSED_KEY) === "1";
      } catch {
        // Ignorera storage-fel
      }

      if (!alreadySeen) {
        openTimer = window.setTimeout(() => {
          if (cancelled || hasPendingConfirmationFlow()) return;
          fetchedRef.current = true;
          try {
            window.sessionStorage.setItem(POPUP_SESSION_KEY, "1");
          } catch {
            // Ignorera storage-fel
          }
          setModalOpen(true);
          if (!barDismissed) setBarVisible(true);
        }, 1400);
      } else {
        fetchedRef.current = true;
        if (!barDismissed) {
          setBarVisible(true);
        }
      }
    };

    deferTimer = window.setTimeout(() => {
      if (!cancelled) void init();
    }, 800);

    return () => {
      cancelled = true;
      if (deferTimer !== null) window.clearTimeout(deferTimer);
      if (openTimer !== null) window.clearTimeout(openTimer);
    };
  }, [isExcludedRoute, pathname, loadOffers]);

  // Lyssna på custom event för att kunna öppna kupongmodalen från valfri knapp på sajten
  useEffect(() => {
    const onOpenCoupons = () => {
      void (async () => {
        if (coupons.length === 0) {
          await loadOffers();
        }
        setErrorMessage(null);
        setModalOpen(true);
      })();
    };
    window.addEventListener("noweste:open-coupons", onOpenCoupons);
    window.addEventListener("noweste:open-promo-modal", onOpenCoupons);
    return () => {
      window.removeEventListener("noweste:open-coupons", onOpenCoupons);
      window.removeEventListener("noweste:open-promo-modal", onOpenCoupons);
    };
  }, [coupons.length, loadOffers]);

  // Escape stänger modalen och låser bakgrundsscroll medan öppen
  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen]);

  const claimSingleCoupon = useCallback(
    async (
      item: StorefrontCouponItem,
      applyToCart = true
    ): Promise<string | null> => {
      if (item.mode === "ready" && item.code) {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            code: item.code,
            subtotal: total(),
            allowEmptyCartPreview: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.valid && data.coupon) {
          if (applyToCart) {
            setAppliedCoupon({
              code: data.coupon.code,
              discountPercent: data.coupon.discountPercent,
              maxDeductionSek: data.coupon.maxDeductionSek,
              deductedSek: data.coupon.deductedSek,
              expiresAt: data.coupon.expiresAt,
              campaignLabel: data.coupon.campaignLabel,
              categoryLabel: data.coupon.categoryLabel ?? item.categoryLabel,
              minOrderSek: data.coupon.minOrderSek ?? item.minOrderSek,
              offerUrl: data.coupon.offerUrl ?? item.offerUrl,
            });
          }
          return String(data.coupon.code);
        }
      }

      const res = await fetch("/api/coupons/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          offerKey: item.offerKey,
          discountPercent: item.discountPercent,
          campaignLabel: item.campaignLabel,
          categorySlug: item.categorySlug,
          categoryLabel: item.categoryLabel,
          offerUrl: item.offerUrl,
          codePrefix: "NW",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data.coupon) {
        return null;
      }
      if (applyToCart) {
        setAppliedCoupon({
          code: data.coupon.code,
          discountPercent: data.coupon.discountPercent,
          maxDeductionSek: data.coupon.maxDeductionSek,
          deductedSek: data.coupon.deductedSek,
          expiresAt: data.coupon.expiresAt,
          campaignLabel: data.coupon.campaignLabel,
          categoryLabel: data.coupon.categoryLabel ?? item.categoryLabel,
          minOrderSek: data.coupon.minOrderSek ?? item.minOrderSek,
          offerUrl: data.coupon.offerUrl ?? item.offerUrl,
        });
      }
      return String(data.coupon.code);
    },
    [setAppliedCoupon, total]
  );

  const handleClaimOne = useCallback(
    async (item: StorefrontCouponItem) => {
      if (claimingKey || claimingAll) return;
      setClaimingKey(item.offerKey);
      setErrorMessage(null);
      try {
        const code = await claimSingleCoupon(item, true);
        if (!code) {
          setErrorMessage("Kunde inte aktivera kupongen just nu. Försök igen.");
          return;
        }
        setClaimedCodes((prev) => ({ ...prev, [item.offerKey]: code }));
      } catch {
        setErrorMessage("Tillfälligt anslutningsfel. Försök igen.");
      } finally {
        setClaimingKey(null);
      }
    },
    [claimSingleCoupon, claimingAll, claimingKey]
  );

  const handleCollectAll = useCallback(async () => {
    if (claimingAll || claimingKey || coupons.length === 0) return;
    setClaimingAll(true);
    setErrorMessage(null);
    try {
      const nextCodes: Record<string, string> = { ...claimedCodes };
      for (let i = 0; i < coupons.length; i++) {
        const item = coupons[i];
        if (nextCodes[item.offerKey]) continue;
        // Applicera högsta/första kupongen direkt i kundvagnen
        const code = await claimSingleCoupon(item, i === 0);
        if (code) {
          nextCodes[item.offerKey] = code;
        }
      }
      if (Object.keys(nextCodes).length === 0) {
        setErrorMessage("Kunde inte hämta kupongerna just nu. Försök igen.");
        return;
      }
      setClaimedCodes(nextCodes);
    } catch {
      setErrorMessage("Tillfälligt anslutningsfel. Försök igen.");
    } finally {
      setClaimingAll(false);
    }
  }, [claimSingleCoupon, claimedCodes, claimingAll, claimingKey, coupons]);

  const handleDismissBar = () => {
    setBarVisible(false);
    try {
      window.sessionStorage.setItem(BAR_DISMISSED_KEY, "1");
    } catch {
      // Ignorera storage-fel
    }
  };

  if (isExcludedRoute || coupons.length === 0) {
    return null;
  }

  const topPercent = coupons.reduce(
    (max, item) => Math.max(max, item.discountPercent),
    0
  );
  const allClaimed = coupons.every((c) => Boolean(claimedCodes[c.offerKey]));
  const anyClaimed =
    Object.keys(claimedCodes).length > 0 || Boolean(appliedCoupon);
  const isSingleCoupon = coupons.length === 1;

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════
          SHEIN.COM NEDRE FAST KUPONGLIST (Dator centrerad / Mobil kompakt vänster)
          Visas diskret när modalen är stängd — kolliderar aldrig med kundtjänst
          ═══════════════════════════════════════════════════════════════ */}
      {barVisible && !modalOpen && (
        <>
          {/* Dator: SHEIN.com centrerad mörk list (skarp 0px hörn + #FF3351 CTA) */}
          <div
            role="region"
            aria-label="Aktuella rabattkuponger"
            className="hidden md:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-30 h-[52px] w-[min(560px,calc(100%-340px))] items-center justify-between gap-3 bg-black/82 px-4 text-white shadow-[0_4px_18px_rgba(0,0,0,0.16)] transition-transform duration-300"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center bg-[#FF3351] text-white">
                <TicketPercent className="h-[15px] w-[15px]" strokeWidth={2.1} />
              </span>
              <p className="truncate text-[13px] font-normal leading-tight text-white">
                {anyClaimed ? (
                  <>
                    Kupong aktiv:{" "}
                    <strong className="font-bold text-[#FF3351]">
                      {appliedCoupon?.discountPercent ?? topPercent} % RABATT
                    </strong>{" "}
                    redo i varukorgen
                  </>
                ) : (
                  <>
                    Få{" "}
                    <strong className="font-bold text-[#FF3351]">
                      upp till {topPercent} % RABATT
                    </strong>{" "}
                    med dina aktuella kuponger
                  </>
                )}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="h-[34px] min-w-[96px] bg-[#FF3351] px-4 text-[13px] font-bold text-white hover:bg-[#e62946] transition-colors cursor-pointer shein-tap"
              >
                {anyClaimed ? "Visa kuponger" : "Hämta nu"}
              </button>
              <button
                type="button"
                onClick={handleDismissBar}
                aria-label="Stäng kuponglist"
                className="flex h-7 w-7 items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.9} />
              </button>
            </div>
          </div>

          {/* Mobil: kompakt mörk SHEIN-kuponglist på vänster sida ovanför bottenmenyn */}
          <div
            role="region"
            aria-label="Aktuella rabattkuponger"
            className="md:hidden fixed bottom-[68px] left-3 z-30 flex h-[40px] items-center gap-2 bg-black/88 pl-2.5 pr-1.5 text-white shadow-[0_4px_14px_rgba(0,0,0,0.2)]"
          >
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 text-left cursor-pointer shein-tap"
            >
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center bg-[#FF3351] text-white">
                <TicketPercent className="h-[13px] w-[13px]" strokeWidth={2.1} />
              </span>
              <span className="text-[11.5px] font-bold whitespace-nowrap">
                {anyClaimed
                  ? `${appliedCoupon?.discountPercent ?? topPercent} % aktiv`
                  : `Upp till ${topPercent} %`}
              </span>
              <span className="bg-[#FF3351] px-2 py-1 text-[10.5px] font-bold text-white whitespace-nowrap">
                {anyClaimed ? "Visa" : "Hämta"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDismissBar}
              aria-label="Stäng kuponglist"
              className="flex h-6 w-6 items-center justify-center text-white/65 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.9} />
            </button>
          </div>
        </>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SHEIN.COM AUTOMATISK KUPONGPOP-UP (375px centrerad vit modal)
          Exakt SHEIN-layout: mjuk aprikos topp, #A63E00 rubrik, utskurna
          #FFF5F2/#FED0C2 biljetter, sticky footer med pill-CTA och
          fristående cirkulär stäng-knapp ovanför övre högra hörnet.
          ═══════════════════════════════════════════════════════════════ */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nw-shein-coupon-dialog-title"
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-4 shein-backdrop-enter"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="relative flex w-full max-w-[375px] flex-col items-center shein-coupon-modal-enter">
            {/* Fristående cirkulär vit stäng-knapp ovanför högra hörnet (SHEIN 30×30px) */}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Stäng erbjudanden"
              className="absolute -top-[42px] right-0 flex h-[30px] w-[30px] items-center justify-center rounded-full border-[1.5px] border-white/90 text-white hover:bg-white/15 transition-colors cursor-pointer shein-tap"
            >
              <X className="h-[16px] w-[16px]" strokeWidth={2} />
            </button>

            {/* Vitt huvudkort (375px, 8px hörnradie) */}
            <div className="w-full overflow-hidden rounded-[8px] bg-white">
              {/* Mjuk aprikos-till-vit toppsektion (utan AI-glitter eller dekorationer) */}
              <div
                className="px-4 pt-5 pb-3.5 text-center"
                style={{
                  background:
                    "linear-gradient(180deg, #FFEFE5 0%, #FFF7F2 68%, #FFFFFF 100%)",
                }}
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#A63E00]/75">
                  NOWESTE
                </p>
                <h2
                  id="nw-shein-coupon-dialog-title"
                  className="mt-1 text-[18px] font-extrabold leading-[1.15] text-[#A63E00]"
                >
                  {isSingleCoupon
                    ? "Hämta din kupong"
                    : "Speciella erbjudanden för dig"}
                </h2>
                {coupons[0]?.expiresAt && (
                  <div className="mt-2 flex items-center justify-center">
                    <CouponCountdown
                      expiresAt={coupons[0].expiresAt}
                      tone="light"
                    />
                  </div>
                )}
              </div>

              {/* Skrollbar lista med SHEIN-kupongbiljetter */}
              <div className="max-h-[min(336px,50dvh)] overflow-y-auto overscroll-contain px-4 pb-3 space-y-2.5">
                {errorMessage && (
                  <p
                    role="alert"
                    className="rounded-[4px] border border-[#FED0C2] bg-[#FFF5F2] px-3 py-2 text-[11.5px] text-[#C0392B]"
                  >
                    {errorMessage}
                  </p>
                )}

                {coupons.map((item) => (
                  <SheinCouponTicket
                    key={item.offerKey}
                    offer={item}
                    claimedCode={claimedCodes[item.offerKey] ?? null}
                    isClaiming={claimingKey === item.offerKey}
                    onClaim={() => void handleClaimOne(item)}
                    onNavigate={() => setModalOpen(false)}
                  />
                ))}
              </div>

              {/* Fast vit footer med mjuk skugga uppåt & SHEIN pill-CTA */}
              <footer className="rounded-b-[8px] bg-white px-4 py-[18px] shadow-[0_-4px_10px_rgba(0,0,0,0.08)]">
                {allClaimed ? (
                  <div className="flex flex-col items-center gap-2">
                    <Link
                      href="/products?sale=true"
                      onClick={() => setModalOpen(false)}
                      className="flex h-[46px] w-full max-w-[260px] items-center justify-center rounded-full bg-[#000000] px-5 text-[16px] font-bold text-white hover:bg-[#222222] transition-colors shein-tap"
                    >
                      Shoppa med rabatt
                    </Link>
                    <p className="text-[11px] font-medium text-[#007D49]">
                      Kupong aktiverad automatiskt i din varukorg
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={claimingAll}
                    onClick={() => void handleCollectAll()}
                    className={`mx-auto flex h-[46px] w-full max-w-[260px] items-center justify-center gap-2 rounded-full px-5 text-[16px] font-bold text-white transition-colors cursor-pointer disabled:opacity-65 shein-tap ${
                      isSingleCoupon
                        ? "bg-[#F93A00] hover:bg-[#e03400]"
                        : "bg-[#000000] hover:bg-[#222222]"
                    }`}
                  >
                    {claimingAll ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Hämtar…</span>
                      </>
                    ) : isSingleCoupon ? (
                      "Hämta nu"
                    ) : (
                      "Hämta alla"
                    )}
                  </button>
                )}
              </footer>
            </div>

            {/* Diskret hjälptext utanför kortet mot mörk bakgrund (SHEIN .coupon-dialog__tips) */}
            <p className="mt-3 text-center text-[11px] leading-snug text-white/80">
              {isLoggedIn
                ? "Kuponger tillämpas automatiskt i din varukorg och kassa"
                : "Kuponger aktiveras direkt i varukorgen · Logga in för fler medlemserbjudanden"}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
