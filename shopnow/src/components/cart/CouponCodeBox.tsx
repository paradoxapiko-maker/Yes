"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Tag, X } from "lucide-react";
import CouponCountdown from "@/components/cart/CouponCountdown";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";

interface CouponCodeBoxProps {
  subtotal: number;
  email?: string;
  compact?: boolean;
}

function formatExpiryLabelSv(iso?: string): string | null {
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

export default function CouponCodeBox({
  subtotal,
  email,
  compact = false,
}: CouponCodeBoxProps) {
  const { appliedCoupon, setAppliedCoupon, clearAppliedCoupon } = useCartStore();
  const { formatPrice } = useLocale();
  const [codeInput, setCodeInput] = useState(appliedCoupon?.code ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const autoAppliedRef = useRef<string | null>(null);

  const applyCode = useCallback(
    async (rawCode: string, silentIfEmpty = false) => {
      const clean = rawCode.trim().toUpperCase();
      if (!clean) {
        if (!silentIfEmpty) setError("Ange en rabattkod.");
        return;
      }
      if (subtotal <= 0) {
        setError("Lägg till minst en produkt i kundvagnen först.");
        return;
      }

      setLoading(true);
      setError(null);
      setSuccessMsg(null);
      try {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: clean,
            subtotal,
            email: email?.trim() || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.valid || !data.coupon) {
          setError(data.error || "Ogiltig eller utgången rabattkod.");
          return;
        }

        setAppliedCoupon({
          code: data.coupon.code,
          discountPercent: data.coupon.discountPercent,
          maxDeductionSek: data.coupon.maxDeductionSek,
          deductedSek: data.coupon.deductedSek,
          expiresAt: data.coupon.expiresAt,
          campaignLabel: data.coupon.campaignLabel,
          categoryLabel: data.coupon.categoryLabel ?? null,
          minOrderSek: data.coupon.minOrderSek ?? 0,
          offerUrl: data.coupon.offerUrl ?? null,
        });
        setCodeInput(data.coupon.code);
        setSuccessMsg(
          `Kupong aktiverad: ${data.coupon.discountPercent} % rabatt`
        );
      } catch {
        setError("Kunde inte verifiera rabattkoden. Försök igen.");
      } finally {
        setLoading(false);
      }
    },
    [subtotal, email, setAppliedCoupon]
  );

  // Rensa automatiskt om en sparad kupong har löpt ut i realtid
  const handleCouponExpired = useCallback(() => {
    clearAppliedCoupon();
    setSuccessMsg(null);
    setError("Rabattkupongen har löpt ut och har tagits bort.");
  }, [clearAppliedCoupon]);

  useEffect(() => {
    if (!appliedCoupon?.expiresAt) return;
    const ms = Date.parse(appliedCoupon.expiresAt);
    if (Number.isFinite(ms) && Date.now() >= ms) {
      const timer = window.setTimeout(() => {
        handleCouponExpired();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [appliedCoupon, handleCouponExpired]);

  // Läs automatiskt ?coupon=KOD från URL när kunden klickar från kampanjmejl
  useEffect(() => {
    if (typeof window === "undefined" || subtotal <= 0) return;
    const params = new URLSearchParams(window.location.search);
    const urlCoupon = params.get("coupon")?.trim().toUpperCase();
    if (
      urlCoupon &&
      autoAppliedRef.current !== urlCoupon &&
      (!appliedCoupon || appliedCoupon.code !== urlCoupon)
    ) {
      autoAppliedRef.current = urlCoupon;
      const timer = window.setTimeout(() => {
        void applyCode(urlCoupon, true);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [subtotal, appliedCoupon, applyCode]);

  const handleRemove = () => {
    clearAppliedCoupon();
    setCodeInput("");
    setError(null);
    setSuccessMsg(null);
  };

  const expiryLabel = formatExpiryLabelSv(appliedCoupon?.expiresAt);

  return (
    <div
      className={`${
        compact ? "py-2.5" : "py-3"
      } border-y border-[#ececec]`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <Tag className="h-3.5 w-3.5 text-[#111111] shrink-0" strokeWidth={1.8} />
          <span className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#111111]">
            Rabattkupong
          </span>
        </div>
        {appliedCoupon && (
          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#007d49]">
            Aktiverad
          </span>
        )}
      </div>

      {appliedCoupon ? (
        <div className="relative overflow-hidden border border-[#1a1a1a] border-l-[3px] border-l-[#fa6338] bg-gradient-to-r from-[#fffaf7] via-white to-[#fffdf7] px-3 py-2.5 nw-coupon-shimmer">
          {/* Subtle animated sparkle star accents */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="pointer-events-none absolute top-1.5 right-8 h-3 w-3 text-[#e5b963] nw-star-float-a"
          >
            <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
          </svg>
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center bg-[#fa6338] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white leading-none shadow-[0_2px_8px_rgba(250,99,56,0.28)] nw-percent-pop">
                  {appliedCoupon.discountPercent} % RABATT
                </span>
                <span className="border border-dashed border-[#222222] bg-white px-1.5 py-0.5 font-mono text-[11.5px] font-bold tracking-wider text-[#111111] leading-none">
                  {appliedCoupon.code}
                </span>
              </div>

              <p className="mt-1.5 text-[11px] text-[#444444] leading-snug">
                {appliedCoupon.minOrderSek &&
                appliedCoupon.minOrderSek > 0 &&
                subtotal < appliedCoupon.minOrderSek ? (
                  <span className="text-[#c2410c] font-semibold">
                    Handla för{" "}
                    {formatPrice(Math.ceil(appliedCoupon.minOrderSek - subtotal))}{" "}
                    till för att aktivera (min.{" "}
                    {Math.ceil(appliedCoupon.minOrderSek)} kr)
                  </span>
                ) : (
                  <>
                    <strong className="text-[#007d49]">
                      {appliedCoupon.discountPercent} % rabatt aktiverad i kassan
                    </strong>
                    {expiryLabel ? ` · Gäller t.o.m. ${expiryLabel}` : ""}
                  </>
                )}
              </p>

              {appliedCoupon.expiresAt && (
                <div className="mt-1.5">
                  <CouponCountdown
                    expiresAt={appliedCoupon.expiresAt}
                    tone="light"
                    onExpired={handleCouponExpired}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleRemove}
              aria-label="Ta bort rabattkod"
              className="flex h-6 w-6 shrink-0 items-center justify-center text-[#666666] hover:bg-[#f5f5f5] hover:text-[#111111] transition-colors cursor-pointer shein-tap"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-1.5">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => {
              setCodeInput(e.target.value.toUpperCase());
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void applyCode(codeInput);
              }
            }}
            placeholder="Ange rabattkod (t.ex. NW20-...)"
            aria-label="Rabattkod"
            className="h-[36px] min-w-0 flex-1 border border-[#d4d4d4] bg-white px-2.5 text-[12px] uppercase text-[#111111] placeholder:normal-case placeholder:text-[#8c8c8c] outline-none focus:border-[#111111]"
          />
          <button
            type="button"
            disabled={loading || !codeInput.trim()}
            onClick={() => void applyCode(codeInput)}
            className="inline-flex h-[36px] shrink-0 items-center justify-center bg-[#111111] px-4 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-black disabled:bg-[#bbbbbb] cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              "Använd"
            )}
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-[11px] font-medium text-[#d92121]">
          {error}
        </p>
      )}
      {successMsg && !error && (
        <p role="status" className="mt-1.5 text-[11px] font-medium text-[#007d49]">
          {successMsg}
        </p>
      )}
    </div>
  );
}
