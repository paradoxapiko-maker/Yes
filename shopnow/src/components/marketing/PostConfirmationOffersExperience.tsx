"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import CouponCountdown from "@/components/cart/CouponCountdown";
import SparkleStarField from "@/components/marketing/SparkleStarField";
import type {
  ConfirmationCouponItem,
  PostConfirmationOffersBundle,
} from "@/lib/registrationConfirmation";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";

function formatExpiryShortSv(iso?: string): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toLocaleString("sv-SE", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getCardVisualClasses(theme: ConfirmationCouponItem["visualTheme"]): {
  shell: string;
  badge: string;
  percent: string;
  cta: string;
} {
  switch (theme) {
    case "crimson_drop":
      return {
        shell:
          "border-[#fb7185]/45 bg-gradient-to-br from-[#2a0a11] via-[#3e0d16] to-[#17060a] text-white",
        badge: "bg-[#fb7185]/20 text-[#fecdd3] border border-[#fb7185]/35",
        percent: "text-white",
        cta: "bg-white text-[#18060a] hover:bg-rose-50",
      };
    case "candlelight":
      return {
        shell:
          "border-[#e5b963]/50 bg-gradient-to-br from-[#171411] via-[#251f17] to-[#11100e] text-white",
        badge: "bg-[#e5b963]/18 text-[#f6d379] border border-[#e5b963]/35",
        percent: "text-[#fff7e0]",
        cta: "bg-[#e5b963] text-[#111111] hover:bg-[#f0c975]",
      };
    case "coral_flash":
      return {
        shell:
          "border-[#fa6338]/45 bg-gradient-to-br from-[#ffffff] via-[#fff7f4] to-[#ffede6] text-[#111111]",
        badge: "bg-[#fa6338] text-white",
        percent: "text-[#fa6338]",
        cta: "bg-[#111111] text-white hover:bg-black",
      };
    case "emerald_fresh":
      return {
        shell:
          "border-[#34d399]/40 bg-gradient-to-br from-[#07261e] via-[#0d3b2e] to-[#061b15] text-white",
        badge: "bg-[#34d399]/18 text-[#a7f3d0] border border-[#34d399]/35",
        percent: "text-white",
        cta: "bg-[#6ee7b7] text-[#052019] hover:bg-[#a7f3d0]",
      };
    case "noir_vip":
      return {
        shell:
          "border-white/15 bg-gradient-to-br from-[#121215] via-[#1d1e24] to-[#0b0b0d] text-white",
        badge: "bg-white/12 text-white border border-white/20",
        percent: "text-white",
        cta: "bg-white text-[#111111] hover:bg-zinc-100",
      };
    case "amber_aurora":
    default:
      return {
        shell:
          "border-[#e5b963]/60 bg-gradient-to-br from-[#1e1309] via-[#2c1a0a] to-[#120b05] text-white",
        badge: "bg-[#fbbf24]/18 text-[#fde68a] border border-[#fbbf24]/35",
        percent:
          "text-transparent bg-clip-text bg-gradient-to-b from-[#fffbeb] via-[#fde68a] to-[#f59e0b]",
        cta: "bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] text-[#111111] hover:brightness-105",
      };
  }
}

/**
 * Temu-inspirerad upplevelse som visas automatiskt ENDAST direkt efter att kunden
 * har klickat på länken i sitt registreringsbekräftelsemejl och slutfört bekräftelsen.
 *
 * - Visar aldrig kuponger för vanliga besökare utan bekräftelseflöde.
 * - Visar endast kundens aktuella, giltiga och tidigare ej visade rabattkuponger
 *   med exakt rabattprocent, nedräkning och villkor (aldrig kr-avdrag).
 * - Registrerar visningen så samma rabattkuponger aldrig visas upprepade gånger.
 * - Inkluderar varierande produktrekommendationer för både mobil och dator.
 */
export default function PostConfirmationOffersExperience() {
  const searchParams = useSearchParams();
  const { appliedCoupon, setAppliedCoupon, total } = useCartStore();
  const { formatPrice } = useLocale();

  const [bundle, setBundle] = useState<PostConfirmationOffersBundle | null>(
    null
  );
  const [open, setOpen] = useState(false);
  const [activatingKey, setActivatingKey] = useState<string | null>(null);
  const [activatedCodes, setActivatedCodes] = useState<Record<string, string>>(
    {}
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmErrorToast, setConfirmErrorToast] = useState<string | null>(
    null
  );

  const handledTokenRef = useRef<string | null>(null);
  const acknowledgedRef = useRef<string | null>(null);

  const isConfirmedParam = searchParams.get("registration_confirmed") === "1";
  const confirmTokenParam = searchParams.get("confirm_token")?.trim() || "";
  const confirmErrorParam =
    searchParams.get("registration_confirm_error")?.trim() || "";

  // Visa diskret meddelande om en bekräftelselänk har löpt ut
  useEffect(() => {
    if (!confirmErrorParam) return;
    const msg =
      confirmErrorParam === "expired"
        ? "Bekräftelselänken har löpt ut. Logga in på ditt konto för att se dina aktuella erbjudanden."
        : "Bekräftelselänken kunde inte verifieras. Logga in eller försök igen.";
    const showTimer = window.setTimeout(() => setConfirmErrorToast(msg), 0);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("registration_confirm_error");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
    const hideTimer = window.setTimeout(() => setConfirmErrorToast(null), 8000);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [confirmErrorParam]);

  // Hämta kundens giltiga rabattkuponger & varierande produkter direkt efter bekräftelse
  useEffect(() => {
    if (!isConfirmedParam && !confirmTokenParam) return;

    const dedupeKey = confirmTokenParam || "cookie_handoff";
    if (handledTokenRef.current === dedupeKey) return;

    try {
      if (
        confirmTokenParam &&
        window.sessionStorage.getItem(
          `noweste_confirmed_shown_${confirmTokenParam}`
        )
      ) {
        handledTokenRef.current = dedupeKey;
        return;
      }
    } catch {
      // ignore storage errors
    }

    handledTokenRef.current = dedupeKey;
    let cancelled = false;

    const loadOffers = async () => {
      try {
        const qs = confirmTokenParam
          ? `?token=${encodeURIComponent(confirmTokenParam)}`
          : "";
        const res = await fetch(`/api/coupons/confirmation-offers${qs}`, {
          cache: "no-store",
        });
        if (!res.ok || cancelled) return;
        const data: PostConfirmationOffersBundle = await res.json();
        if (cancelled) return;

        // Rensa bekräftelseparametrar ur URL:en så omladdning hålls ren
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.delete("registration_confirmed");
          url.searchParams.delete("confirm_token");
          window.history.replaceState(
            {},
            "",
            url.pathname + url.search + url.hash
          );
        }

        if (data.shouldShow && data.coupons.length > 0) {
          setBundle(data);
          setOpen(true);

          const ackToken = data.token || confirmTokenParam;
          if (ackToken && acknowledgedRef.current !== ackToken) {
            acknowledgedRef.current = ackToken;
            try {
              window.sessionStorage.setItem(
                `noweste_confirmed_shown_${ackToken}`,
                "1"
              );
            } catch {
              // ignore
            }
            // Registrera visning på servern så samma rabattkuponger inte visas igen
            void fetch("/api/coupons/confirmation-offers", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                token: ackToken,
                shownOffers: data.coupons.map((c) => ({
                  offerKey: c.offerKey,
                  couponCode: c.code || null,
                  discountPercent: c.discountPercent,
                })),
                shownProducts: data.products,
              }),
              keepalive: true,
            }).catch(() => {});
          }
        }
      } catch {
        // Stör aldrig butiksupplevelsen vid tillfälligt nätverksfel
      }
    };

    void loadOffers();
    return () => {
      cancelled = true;
    };
  }, [isConfirmedParam, confirmTokenParam]);

  // Stäng med Escape och lås bakgrundsscroll när modalen är öppen
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleActivateCoupon = useCallback(
    async (item: ConfirmationCouponItem) => {
      if (activatingKey) return;
      setActivatingKey(item.offerKey);
      setActionError(null);

      try {
        if (item.mode === "ready" && item.code) {
          const res = await fetch("/api/coupons/validate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              code: item.code,
              subtotal: total(),
              email: bundle?.customerEmail || undefined,
              allowEmptyCartPreview: true,
            }),
          });
          const data = await res.json();
          if (!res.ok || !data?.valid || !data.coupon) {
            setActionError(
              data?.error || "Kupongen är inte längre giltig och kunde inte aktiveras."
            );
            return;
          }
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
          setActivatedCodes((prev) => ({
            ...prev,
            [item.offerKey]: data.coupon.code as string,
          }));
        } else {
          const res = await fetch("/api/coupons/claim", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              offerKey: item.offerKey,
              confirmToken: bundle?.token || undefined,
              discountPercent: item.discountPercent,
              campaignLabel: item.campaignLabel,
              categorySlug: item.categorySlug,
              categoryLabel: item.categoryLabel,
              offerUrl: item.offerUrl,
              visualTheme: item.visualTheme,
              codePrefix: "NW",
            }),
          });
          const data = await res.json();
          if (!res.ok || !data?.success || !data.coupon) {
            setActionError(
              data?.error || "Kunde inte aktivera erbjudandet just nu."
            );
            return;
          }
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
          setActivatedCodes((prev) => ({
            ...prev,
            [item.offerKey]: data.coupon.code as string,
          }));
        }
      } catch {
        setActionError("Tillfälligt anslutningsfel. Försök igen.");
      } finally {
        setActivatingKey(null);
      }
    },
    [activatingKey, bundle, setAppliedCoupon, total]
  );

  const handleCopyCode = async (key: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (confirmErrorToast && !open) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-16 md:bottom-5 left-1/2 z-[85] w-[calc(100%-24px)] max-w-[460px] -translate-x-1/2 rounded-[8px] border border-[#e5e5e5] bg-[#111111] px-4 py-3 text-white shadow-[0_14px_34px_rgba(0,0,0,0.3)]"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] leading-snug text-white/90">
            {confirmErrorToast}
          </p>
          <button
            type="button"
            onClick={() => setConfirmErrorToast(null)}
            aria-label="Stäng"
            className="flex h-6 w-6 shrink-0 items-center justify-center text-white/70 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  if (!open || !bundle || bundle.coupons.length === 0) {
    return null;
  }

  const primaryCoupon = bundle.coupons[0];
  const secondaryCoupons = bundle.coupons.slice(1);
  const firstName =
    bundle.customerName?.trim().split(/\s+/)[0] ||
    bundle.customerEmail?.split("@")[0] ||
    "";
  const primaryVisual = getCardVisualClasses(primaryCoupon.visualTheme);
  const primaryActivatedCode =
    activatedCodes[primaryCoupon.offerKey] ||
    (appliedCoupon &&
    primaryCoupon.code &&
    appliedCoupon.code === primaryCoupon.code
      ? appliedCoupon.code
      : null);
  const primaryDisplayCode = primaryActivatedCode || primaryCoupon.code;
  const primaryExpiry = formatExpiryShortSv(primaryCoupon.expiresAt);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nw-confirm-offers-title"
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-4 bg-black/65 backdrop-blur-[3px] shein-backdrop-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="relative flex w-full max-h-[92dvh] sm:max-h-[90vh] sm:max-w-[680px] flex-col overflow-hidden rounded-t-[18px] sm:rounded-[14px] bg-white border border-[#e5e5e5] shadow-[0_24px_64px_rgba(0,0,0,0.38)] nw-popup-enter">
        {/* ── Dark Luxury Confirmation Header ── */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#111111] via-[#1f1a14] to-[#111111] px-4 py-4 sm:px-6 sm:py-5 text-white">
          <SparkleStarField variant="gold" dense />
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#007d49]/25 border border-[#34d399]/45 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#a7f3d0]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Registrering bekräftad</span>
              </div>
              <h2
                id="nw-confirm-offers-title"
                className="mt-2 text-[18px] sm:text-[22px] font-black leading-tight tracking-tight text-white"
              >
                {firstName
                  ? `Välkommen ${firstName} — dina aktuella erbjudanden`
                  : "Välkommen — dina aktuella erbjudanden"}
              </h2>
              <p className="mt-1 text-[12px] sm:text-[12.5px] text-white/75 leading-snug">
                Aktivera din rabattkupong med ett klick så dras den automatiskt i
                kundvagnen och kassan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Stäng erbjudanden"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/12 text-white/85 hover:bg-white/22 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* ── Scrollable Body (Mobile + Desktop) ── */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {actionError && (
            <div
              role="alert"
              className="rounded-[6px] border border-[#fa6338]/40 bg-[#fff5f5] px-3 py-2 text-[12px] font-medium text-[#c0392b]"
            >
              {actionError}
            </div>
          )}

          {/* ── 1. Primary Current Discount Coupon Ticket ── */}
          <div
            className={`relative overflow-hidden rounded-[12px] border p-4 sm:p-5 shadow-[0_10px_28px_rgba(17,17,17,0.14)] nw-coupon-shimmer ${primaryVisual.shell}`}
          >
            <SparkleStarField variant="amber" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] ${primaryVisual.badge}`}
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>{primaryCoupon.campaignLabel}</span>
                  </span>
                  <span className="text-[10.5px] font-semibold opacity-75">
                    {primaryCoupon.categoryLabel}
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline gap-2 nw-percent-pop">
                  <span
                    className={`text-[46px] sm:text-[54px] font-black leading-none tracking-[-0.04em] ${primaryVisual.percent}`}
                  >
                    {primaryCoupon.discountPercent}%
                  </span>
                  <span className="text-[15px] sm:text-[17px] font-extrabold uppercase tracking-[0.14em] text-[#f6d379]">
                    RABATT
                  </span>
                </div>

                <p className="mt-1.5 text-[13px] font-bold leading-snug">
                  {primaryCoupon.title}
                </p>
                <p className="mt-1 text-[11.5px] opacity-80 leading-relaxed">
                  {primaryCoupon.termsText}
                  {primaryExpiry ? ` · Gäller t.o.m. ${primaryExpiry}` : ""}
                </p>

                {primaryCoupon.expiresAt && (
                  <div className="mt-2.5">
                    <CouponCountdown
                      expiresAt={primaryCoupon.expiresAt}
                      tone="dark"
                    />
                  </div>
                )}
              </div>

              {/* Right/Bottom Action Column */}
              <div className="flex flex-col gap-2 sm:w-[210px] shrink-0">
                {primaryDisplayCode && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyCode(
                        primaryCoupon.offerKey,
                        primaryDisplayCode
                      )
                    }
                    className="flex h-[38px] w-full items-center justify-between gap-2 rounded-[6px] border border-dashed border-[#f6d379]/75 bg-white/10 px-3 font-mono text-[12.5px] font-bold tracking-wider text-white hover:bg-white/15 transition-colors cursor-pointer"
                    title="Kopiera rabattkod"
                  >
                    <span className="truncate">{primaryDisplayCode}</span>
                    {copiedKey === primaryCoupon.offerKey ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#6ee7b7]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    )}
                  </button>
                )}

                {primaryActivatedCode ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-center gap-1.5 rounded-[6px] bg-[#007d49]/25 border border-[#34d399]/50 py-1.5 text-[11.5px] font-bold text-[#a7f3d0]">
                      <Check className="h-3.5 w-3.5" />
                      <span>Aktiverad i kassan</span>
                    </div>
                    <Link
                      href={primaryCoupon.offerUrl}
                      onClick={() => setOpen(false)}
                      className="flex h-[42px] w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#fa6338] hover:bg-[#e5532a] text-[12px] font-extrabold uppercase tracking-[0.1em] text-white transition-colors"
                    >
                      <span>Shoppa med {primaryCoupon.discountPercent} %</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={activatingKey === primaryCoupon.offerKey}
                    onClick={() => void handleActivateCoupon(primaryCoupon)}
                    className={`flex h-[44px] w-full items-center justify-center gap-2 rounded-[6px] text-[12px] font-extrabold uppercase tracking-[0.11em] transition-all cursor-pointer disabled:opacity-70 shein-tap ${primaryVisual.cta}`}
                  >
                    {activatingKey === primaryCoupon.offerKey ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Aktiverar…</span>
                      </>
                    ) : (
                      <>
                        <Tag className="h-3.5 w-3.5" />
                        <span>Aktivera {primaryCoupon.discountPercent} % nu</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── 2. Additional Valid Complementary Offers (max 2) ── */}
          {secondaryCoupons.length > 0 && (
            <div>
              <h3 className="text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-[#555555] mb-2">
                Fler aktuella erbjudanden för dig
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {secondaryCoupons.map((offer) => {
                  const visual = getCardVisualClasses(offer.visualTheme);
                  const isActivating = activatingKey === offer.offerKey;
                  const unlockedCode =
                    activatedCodes[offer.offerKey] ||
                    (appliedCoupon &&
                    offer.code &&
                    appliedCoupon.code === offer.code
                      ? appliedCoupon.code
                      : null);
                  const isLightCard = offer.visualTheme === "coral_flash";

                  return (
                    <div
                      key={offer.offerKey}
                      className={`relative flex flex-col justify-between overflow-hidden rounded-[10px] border p-3.5 ${visual.shell}`}
                    >
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.1em] ${visual.badge}`}
                        >
                          {offer.campaignLabel}
                        </span>
                        <div className="mt-2 flex items-baseline gap-1.5">
                          <span
                            className={`text-[32px] font-black leading-none tracking-[-0.04em] ${visual.percent}`}
                          >
                            {offer.discountPercent}%
                          </span>
                          <span className="text-[11.5px] font-extrabold uppercase tracking-[0.12em] opacity-85">
                            RABATT
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] font-bold leading-snug">
                          {offer.title}
                        </p>
                        <p className="mt-0.5 text-[10.5px] opacity-75 leading-snug">
                          {offer.termsText}
                        </p>
                      </div>

                      <div
                        className={`mt-3 pt-2.5 border-t border-dashed ${
                          isLightCard ? "border-[#fa6338]/25" : "border-white/20"
                        }`}
                      >
                        {unlockedCode ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyCode(offer.offerKey, unlockedCode)
                              }
                              className="flex h-[34px] flex-1 items-center justify-between gap-1 rounded-[5px] bg-white px-2.5 font-mono text-[11px] font-bold text-[#111111] cursor-pointer"
                            >
                              <span className="truncate">{unlockedCode}</span>
                              {copiedKey === offer.offerKey ? (
                                <Check className="h-3.5 w-3.5 shrink-0 text-[#007d49]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 shrink-0 text-[#555555]" />
                              )}
                            </button>
                            <Link
                              href={offer.offerUrl}
                              onClick={() => setOpen(false)}
                              className="inline-flex h-[34px] shrink-0 items-center justify-center rounded-[5px] bg-[#007d49] px-3 text-[10.5px] font-bold uppercase tracking-wider text-white hover:bg-[#00663b]"
                            >
                              Shoppa
                            </Link>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isActivating}
                            onClick={() => void handleActivateCoupon(offer)}
                            className={`flex h-[36px] w-full items-center justify-center gap-1.5 rounded-[5px] text-[11px] font-extrabold uppercase tracking-[0.09em] transition-all cursor-pointer disabled:opacity-70 shein-tap ${visual.cta}`}
                          >
                            {isActivating ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Aktiverar…</span>
                              </>
                            ) : (
                              <>
                                <Tag className="h-3 w-3" />
                                <span>Aktivera {offer.discountPercent} %</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── 3. Varied Relevant Product Recommendations ── */}
          {bundle.products.length > 0 && (
            <div className="pt-1">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-[#111111]">
                  Utvalda produkter för dig just nu
                </h3>
                <Link
                  href="/products"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#111111] hover:text-[#fa6338] transition-colors"
                >
                  <span>Visa fler</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {bundle.products.map((product) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    onClick={() => setOpen(false)}
                    className="group flex flex-col overflow-hidden rounded-[8px] border border-[#ececec] hover:border-[#111111] bg-white transition-colors"
                  >
                    <div className="relative aspect-[3/4] bg-[#f6f6f6] overflow-hidden">
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 44vw, 150px"
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] font-bold tracking-widest text-[#999999]">
                          NOWESTE
                        </div>
                      )}
                      {product.badgeLabel && (
                        <span className="absolute top-1.5 left-1.5 rounded-[3px] bg-[#111111]/90 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-white">
                          {product.badgeLabel}
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-[11.5px] font-medium text-[#222222] truncate group-hover:underline">
                        {product.name}
                      </p>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span
                          className={`text-[12.5px] font-extrabold ${
                            product.isDiscounted
                              ? "text-[#fa6338]"
                              : "text-[#111111]"
                          }`}
                        >
                          {formatPrice(product.price)}
                        </span>
                        {product.isDiscounted && product.compare_price && (
                          <span className="text-[10px] text-[#999999] line-through">
                            {formatPrice(product.compare_price)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Clean Sticky Footer Actions (Mobile + Desktop) ── */}
        <div className="shrink-0 border-t border-[#ececec] bg-[#fafafa] px-4 py-3 sm:px-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pb-[max(12px,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-[40px] rounded-[6px] border border-[#d4d4d4] bg-white px-4 text-[12px] font-bold uppercase tracking-wider text-[#222222] hover:border-[#111111] transition-colors cursor-pointer"
          >
            Fortsätt till butiken
          </button>
          <div className="flex items-center gap-2">
            {appliedCoupon && (
              <Link
                href="/cart"
                onClick={() => setOpen(false)}
                className="flex h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-[6px] bg-[#111111] hover:bg-black px-4 text-[12px] font-bold uppercase tracking-wider text-white transition-colors"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Till kundvagnen ({appliedCoupon.discountPercent} %)</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
