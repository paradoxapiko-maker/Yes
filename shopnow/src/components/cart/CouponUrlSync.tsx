"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Tag, X } from "lucide-react";
import { useCartStore } from "@/store/cartStore";

/**
 * Fångar automatiskt ?coupon=KOD på alla sidor i butiken (erbjudandesida,
 * kategorisida, produktsida, kundvagn och kassa) så kunden kan lösa in
 * kupongbilder från e-postutskicken helt utan onödiga steg.
 */
export default function CouponUrlSync() {
  const searchParams = useSearchParams();
  const { items, appliedCoupon, setAppliedCoupon, total } = useCartStore();
  const [banner, setBanner] = useState<{
    code: string;
    discountPercent: number;
    maxDeductionSek: number;
    minOrderSek?: number;
  } | null>(null);
  const lastHandledRef = useRef<string | null>(null);

  const urlCoupon = searchParams.get("coupon")?.trim().toUpperCase() || "";

  useEffect(() => {
    if (!urlCoupon || lastHandledRef.current === urlCoupon) return;
    if (appliedCoupon && appliedCoupon.code === urlCoupon) {
      lastHandledRef.current = urlCoupon;
      return;
    }

    lastHandledRef.current = urlCoupon;
    let cancelled = false;

    const activate = async () => {
      try {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: urlCoupon,
            subtotal: total(),
            allowEmptyCartPreview: true,
          }),
        });
        const data = await res.json();
        if (cancelled || !res.ok || !data.valid || !data.coupon) return;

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

        setBanner({
          code: data.coupon.code,
          discountPercent: data.coupon.discountPercent,
          maxDeductionSek: data.coupon.maxDeductionSek,
          minOrderSek: data.coupon.minOrderSek ?? 0,
        });

        // Rensa ?coupon= ur adressfältet utan sidomladdning
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.delete("coupon");
          window.history.replaceState({}, "", url.pathname + url.search + url.hash);
        }
      } catch {
        // Ignorera nätverksfel tyst vid bakgrundsaktivering
      }
    };

    void activate();
    return () => {
      cancelled = true;
    };
  }, [urlCoupon, appliedCoupon, setAppliedCoupon, total]);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 9000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  if (!banner) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 left-1/2 z-50 w-[calc(100%-24px)] max-w-[460px] -translate-x-1/2 rounded-[4px] border border-[#007d49]/40 bg-[#111113] px-3.5 py-2.5 text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fa6338] text-white">
            <Tag className="h-3.5 w-3.5" strokeWidth={2.4} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap text-[12px] font-extrabold leading-tight">
              <span className="inline-flex items-center gap-1 text-[#4ade80]">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
                {banner.discountPercent} % kupong aktiverad
              </span>
              <span className="rounded-[2px] bg-white/15 px-1.5 py-0.5 font-mono text-[11px] tracking-wider text-white">
                {banner.code}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-white/80 truncate">
              −{banner.maxDeductionSek} kr dras automatiskt i kundvagnen och kassan
              {banner.minOrderSek && banner.minOrderSek > 0
                ? ` (min. ${Math.ceil(banner.minOrderSek)} kr)`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {items.length > 0 && (
            <Link
              href="/cart"
              onClick={() => setBanner(null)}
              className="rounded-[2px] bg-[#fa6338] px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-white hover:bg-[#ea580c] transition-colors"
            >
              Kassa
            </Link>
          )}
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Stäng"
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
