"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, Tag, X } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";

interface CouponCodeBoxProps {
  subtotal: number;
  email?: string;
  compact?: boolean;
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
          `Kupong aktiverad: ${data.coupon.discountPercent} % rabatt (−${data.coupon.deductedSek} kr)`
        );
      } catch {
        setError("Kunde inte verifiera rabattkoden. Försök igen.");
      } finally {
        setLoading(false);
      }
    },
    [subtotal, email, setAppliedCoupon]
  );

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

  return (
    <div
      className={`${
        compact ? "py-2.5" : "py-3"
      } border-y border-[#f0f0f0]`}
    >
      <div className="flex items-center gap-1.5 mb-2">
        <Tag className="h-3.5 w-3.5 text-[#fa6338] shrink-0" strokeWidth={2.2} />
        <span className="text-[12px] font-bold uppercase tracking-wide text-[#222222]">
          Rabattkupong
        </span>
      </div>

      {appliedCoupon ? (
        <div className="flex items-center justify-between gap-2 rounded-[2px] border border-[#007d49]/40 bg-[#f2fbf6] px-2.5 py-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[12px] font-extrabold text-[#007d49]">
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.8} />
                {appliedCoupon.code}
              </span>
              <span className="rounded-[2px] bg-[#fa6338] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                {appliedCoupon.discountPercent} % RABATT
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#333333]">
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
                  Avdrag i kassan:{" "}
                  <strong className="text-[#fa6338]">
                    −
                    {formatPrice(
                      Math.min(
                        appliedCoupon.deductedSek || appliedCoupon.maxDeductionSek,
                        subtotal
                      )
                    )}
                  </strong>{" "}
                  (max {appliedCoupon.maxDeductionSek} kr)
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            aria-label="Ta bort rabattkod"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#666666] hover:bg-white hover:text-[#222222] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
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
            className="h-[36px] min-w-0 flex-1 rounded-[2px] border border-[#dcdcdc] bg-white px-2.5 text-[12px] uppercase text-[#222222] placeholder:normal-case placeholder:text-[#999999] outline-none focus:border-[#222222]"
          />
          <button
            type="button"
            disabled={loading || !codeInput.trim()}
            onClick={() => void applyCode(codeInput)}
            className="inline-flex h-[36px] shrink-0 items-center justify-center rounded-[2px] bg-[#222222] px-3.5 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-black disabled:bg-[#bbbbbb] cursor-pointer disabled:cursor-not-allowed"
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
        <p role="alert" className="mt-1.5 text-[11px] font-medium text-[#fa6338]">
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
