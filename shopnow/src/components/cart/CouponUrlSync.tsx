"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Tag, X } from "lucide-react";
import CouponCountdown from "@/components/cart/CouponCountdown";
import { useCartStore } from "@/store/cartStore";

/**
 * Fångar automatiskt ?coupon=KOD och ?coupon_expired=KOD på alla sidor i butiken
 * (erbjudandesida, kategorisida, produktsida, kundvagn och kassa) så kunden kan
 * aktivera kuponger från e-postutskick med ett klick eller tydligt informeras
 * när en kampanj har löpt ut.
 */
export default function CouponUrlSync() {
  const searchParams = useSearchParams();
  const { items, appliedCoupon, setAppliedCoupon, clearAppliedCoupon, total } =
    useCartStore();
  const [banner, setBanner] = useState<
    | {
        kind: "active";
        code: string;
        discountPercent: number;
        expiresAt?: string;
        minOrderSek?: number;
      }
    | {
        kind: "expired";
        code: string;
      }
    | null
  >(null);
  const lastHandledRef = useRef<string | null>(null);

  const urlCoupon = searchParams.get("coupon")?.trim().toUpperCase() || "";
  const expiredCoupon =
    searchParams.get("coupon_expired")?.trim().toUpperCase() || "";

  const handleBannerExpired = useCallback(() => {
    clearAppliedCoupon();
    setBanner((prev) =>
      prev && prev.kind === "active"
        ? { kind: "expired", code: prev.code }
        : prev
    );
  }, [clearAppliedCoupon]);

  useEffect(() => {
    if (!expiredCoupon || lastHandledRef.current === `exp:${expiredCoupon}`) {
      return;
    }
    lastHandledRef.current = `exp:${expiredCoupon}`;
    setBanner({ kind: "expired", code: expiredCoupon });

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("coupon_expired");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }, [expiredCoupon]);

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
        if (cancelled) return;

        if (!res.ok || !data.valid || !data.coupon) {
          if (
            data?.errorCode === "EXPIRED" ||
            data?.errorCode === "INACTIVE" ||
            data?.errorCode === "EXHAUSTED"
          ) {
            setBanner({ kind: "expired", code: urlCoupon });
          }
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

        setBanner({
          kind: "active",
          code: data.coupon.code,
          discountPercent: data.coupon.discountPercent,
          expiresAt: data.coupon.expiresAt,
          minOrderSek: data.coupon.minOrderSek ?? 0,
        });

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
    const timer = window.setTimeout(() => setBanner(null), 10000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  if (!banner) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 left-1/2 z-50 w-[calc(100%-24px)] max-w-[460px] -translate-x-1/2 overflow-hidden rounded-[8px] border border-[#e5b963]/45 border-l-[3px] border-l-[#fa6338] bg-[#111111] px-4 py-3 text-white shadow-[0_14px_34px_rgba(0,0,0,0.3)] nw-popup-enter nw-coupon-shimmer"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Tag
            className="h-4 w-4 text-[#fa6338] shrink-0 mt-0.5"
            strokeWidth={1.8}
          />
          <div className="min-w-0">
            {banner.kind === "active" ? (
              <>
                <div className="flex items-center gap-2 flex-wrap text-[12px] font-bold leading-tight">
                  <span className="uppercase tracking-wide text-white">
                    {banner.discountPercent} % rabatt aktiverad
                  </span>
                  <span className="border border-dashed border-white/40 bg-white/10 px-1.5 py-0.5 font-mono text-[11px] tracking-wider text-white">
                    {banner.code}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-white/80">
                  Kupongen tillämpas automatiskt i kundvagnen och kassan
                  {banner.minOrderSek && banner.minOrderSek > 0
                    ? ` (min. ${Math.ceil(banner.minOrderSek)} kr)`
                    : ""}
                  .
                </p>
                {banner.expiresAt && (
                  <div className="mt-1.5">
                    <CouponCountdown
                      expiresAt={banner.expiresAt}
                      tone="dark"
                      onExpired={handleBannerExpired}
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-[12px] font-bold uppercase tracking-wide text-white">
                  Erbjudandet har löpt ut
                </div>
                <p className="mt-1 text-[11px] text-white/80">
                  Kampanjkoden <span className="font-mono">{banner.code}</span>{" "}
                  är inte längre aktiv. Se aktuella erbjudanden i butiken.
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {banner.kind === "active" && items.length > 0 && (
            <Link
              href="/cart"
              onClick={() => setBanner(null)}
              className="bg-[#fa6338] px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-white hover:bg-[#e5532a] transition-colors"
            >
              Kassa
            </Link>
          )}
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Stäng"
            className="flex h-6 w-6 items-center justify-center text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
