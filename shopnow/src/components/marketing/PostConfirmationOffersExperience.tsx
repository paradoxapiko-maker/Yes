"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  ShoppingBag,
  X,
} from "lucide-react";
import CouponCountdown from "@/components/cart/CouponCountdown";
import SheinCouponTicket from "@/components/marketing/SheinCouponTicket";
import type {
  ConfirmationCouponItem,
  PostConfirmationOffersBundle,
} from "@/lib/registrationConfirmation";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";

const CONFIRMATION_READY_COOKIE_NAME = "noweste_confirm_ready";

/**
 * Delad in-flight-karta som gör hämtningen immun mot React 19 StrictMode
 * dubbelmontering och Next.js Suspense/hydrerings-omkörningar:
 * första och andra montering delar exakt samma Promise så svaret aldrig tappas.
 */
const inFlightBundleRequests = new Map<
  string,
  Promise<PostConfirmationOffersBundle | null>
>();

function hasConfirmationReadyCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim() === `${CONFIRMATION_READY_COOKIE_NAME}=1`);
}

function clearClientReadyCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${CONFIRMATION_READY_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

function readWindowConfirmationParams(): {
  isConfirmed: boolean;
  confirmToken: string;
} {
  if (typeof window === "undefined") {
    return { isConfirmed: false, confirmToken: "" };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      isConfirmed: params.get("registration_confirmed") === "1",
      confirmToken: params.get("confirm_token")?.trim() || "",
    };
  } catch {
    return { isConfirmed: false, confirmToken: "" };
  }
}

function fetchConfirmationBundleOnce(
  token: string
): Promise<PostConfirmationOffersBundle | null> {
  const key = token || "__cookie_handoff__";
  const existing = inFlightBundleRequests.get(key);
  if (existing) return existing;

  const qs = token ? `?token=${encodeURIComponent(token)}` : "";
  const requestPromise = fetch(`/api/coupons/confirmation-offers${qs}`, {
    cache: "no-store",
    credentials: "same-origin",
  })
    .then(async (res) => {
      if (!res.ok) return null;
      return (await res.json()) as PostConfirmationOffersBundle;
    })
    .catch(() => null)
    .finally(() => {
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          if (inFlightBundleRequests.get(key) === requestPromise) {
            inFlightBundleRequests.delete(key);
          }
        }, 350);
      } else {
        inFlightBundleRequests.delete(key);
      }
    });

  inFlightBundleRequests.set(key, requestPromise);
  return requestPromise;
}

/**
 * Autentisk SHEIN.com-erbjudandemodal som visas automatiskt efter att kunden
 * klickat på bekräftelselänken i registreringsbekräftelsemejlet.
 *
 * - Ren kommersiell SHEIN-design utan AI-effekter, glitterstjärnor eller konfetti:
 *   vitt kort, mjuk aprikos toppsektion, #A63E00 rubrik, utskurna #FFF5F2/#FED0C2
 *   kupongbiljetter med #F93A00 rabattprocent, utfällbar villkorspanel samt utvalda
 *   produktrekommendationer med skarpa SHEIN-priskort.
 * - Visar enbart rabattprocent — exponerar aldrig kr-avdrag.
 * - Registrerar visningen först när modalen faktiskt renderats synligt så samma
 *   kuponger aldrig upprepas men inte heller tappas vid omdirigering/StrictMode.
 */
export default function PostConfirmationOffersExperience() {
  const searchParams = useSearchParams();
  const { appliedCoupon, setAppliedCoupon, total } = useCartStore();
  const { formatPrice } = useLocale();

  const [bundle, setBundle] = useState<PostConfirmationOffersBundle | null>(
    null
  );
  const [loadingReveal, setLoadingReveal] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [activatingKey, setActivatingKey] = useState<string | null>(null);
  const [activatingAll, setActivatingAll] = useState(false);
  const [activatedCodes, setActivatedCodes] = useState<Record<string, string>>(
    {}
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmErrorToast, setConfirmErrorToast] = useState<string | null>(
    null
  );

  const acknowledgedTokenRef = useRef<string | null>(null);
  const activeConfirmTokenRef = useRef<string>("");
  const openTokenRef = useRef<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const isConfirmedParam = searchParams.get("registration_confirmed") === "1";
  const confirmTokenParam = searchParams.get("confirm_token")?.trim() || "";
  const confirmErrorParam =
    searchParams.get("registration_confirm_error")?.trim() || "";

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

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

  const acknowledgeOffersShown = useCallback(
    (targetBundle: PostConfirmationOffersBundle | null) => {
      if (
        !targetBundle ||
        !targetBundle.shouldShow ||
        targetBundle.coupons.length === 0
      ) {
        return;
      }
      const ackToken =
        targetBundle.token || activeConfirmTokenRef.current || "";
      if (!ackToken || acknowledgedTokenRef.current === ackToken) return;

      acknowledgedTokenRef.current = ackToken;
      clearClientReadyCookie();
      try {
        window.sessionStorage.setItem(
          `noweste_confirmed_shown_${ackToken}`,
          "1"
        );
      } catch {
        // Ignorera storage-fel i privat läge
      }

      void fetch("/api/coupons/confirmation-offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          token: ackToken,
          shownOffers: targetBundle.coupons.map((c) => ({
            offerKey: c.offerKey,
            couponCode: c.code || null,
            discountPercent: c.discountPercent,
          })),
          shownProducts: targetBundle.products,
        }),
        keepalive: true,
      }).catch(() => {});
    },
    []
  );

  const handleClose = useCallback(() => {
    acknowledgeOffersShown(bundle);
    if (closing) return;
    setClosing(true);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closeTimerRef.current = null;
    }, 180);
  }, [acknowledgeOffersShown, bundle, closing]);

  useEffect(() => {
    const winParams = readWindowConfirmationParams();
    const effectiveConfirmed = isConfirmedParam || winParams.isConfirmed;
    const effectiveToken = confirmTokenParam || winParams.confirmToken;
    const cookieReady = hasConfirmationReadyCookie();

    if (!effectiveConfirmed && !effectiveToken && !cookieReady) {
      return;
    }

    if (effectiveToken) {
      if (acknowledgedTokenRef.current === effectiveToken) {
        clearClientReadyCookie();
        return;
      }
      try {
        if (
          window.sessionStorage.getItem(
            `noweste_confirmed_shown_${effectiveToken}`
          ) === "1"
        ) {
          clearClientReadyCookie();
          return;
        }
      } catch {
        // Ignorera storage-fel
      }
    } else if (acknowledgedTokenRef.current) {
      clearClientReadyCookie();
      return;
    }

    if (
      openTokenRef.current &&
      (!effectiveToken || openTokenRef.current === effectiveToken)
    ) {
      return;
    }

    activeConfirmTokenRef.current = effectiveToken;
    let active = true;

    const revealTimer = window.setTimeout(() => {
      if (active) setLoadingReveal(true);
    }, 0);

    void fetchConfirmationBundleOnce(effectiveToken).then((data) => {
      if (!active) return;
      window.clearTimeout(revealTimer);
      setLoadingReveal(false);

      if (data && data.shouldShow && data.coupons.length > 0) {
        const resolvedToken = data.token || effectiveToken || "__confirmed__";
        activeConfirmTokenRef.current = data.token || effectiveToken;
        openTokenRef.current = resolvedToken;
        setBundle(data);
        setClosing(false);
        setOpen(true);
        return;
      }

      clearClientReadyCookie();
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (
          url.searchParams.has("registration_confirmed") ||
          url.searchParams.has("confirm_token")
        ) {
          url.searchParams.delete("registration_confirmed");
          url.searchParams.delete("confirm_token");
          window.history.replaceState(
            {},
            "",
            url.pathname + url.search + url.hash
          );
        }
      }
    });

    return () => {
      active = false;
      window.clearTimeout(revealTimer);
    };
  }, [isConfirmedParam, confirmTokenParam]);

  useEffect(() => {
    if (!open || !bundle || bundle.coupons.length === 0) return;

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (
        url.searchParams.has("registration_confirmed") ||
        url.searchParams.has("confirm_token")
      ) {
        url.searchParams.delete("registration_confirmed");
        url.searchParams.delete("confirm_token");
        window.history.replaceState(
          {},
          "",
          url.pathname + url.search + url.hash
        );
      }
    }

    let ackTimer: number | null = null;
    const scheduleAck = () => {
      if (document.visibilityState !== "visible") return;
      if (ackTimer !== null) return;
      ackTimer = window.setTimeout(() => {
        acknowledgeOffersShown(bundle);
      }, 500);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        scheduleAck();
      }
    };

    scheduleAck();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (ackTimer !== null) window.clearTimeout(ackTimer);
    };
  }, [open, bundle, acknowledgeOffersShown]);

  useEffect(() => {
    if (!open && !loadingReveal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) handleClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, loadingReveal, handleClose]);

  const activateSingleCoupon = useCallback(
    async (
      item: ConfirmationCouponItem,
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
            email: bundle?.customerEmail || undefined,
            allowEmptyCartPreview: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.valid || !data.coupon) {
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
      }

      const res = await fetch("/api/coupons/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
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
    [bundle, setAppliedCoupon, total]
  );

  const handleActivateCoupon = useCallback(
    async (item: ConfirmationCouponItem) => {
      if (activatingKey || activatingAll) return;
      acknowledgeOffersShown(bundle);
      setActivatingKey(item.offerKey);
      setActionError(null);
      try {
        const code = await activateSingleCoupon(item, true);
        if (!code) {
          setActionError(
            "Kupongen kunde inte aktiveras just nu. Försök igen."
          );
          return;
        }
        setActivatedCodes((prev) => ({ ...prev, [item.offerKey]: code }));
      } catch {
        setActionError("Tillfälligt anslutningsfel. Försök igen.");
      } finally {
        setActivatingKey(null);
      }
    },
    [acknowledgeOffersShown, activateSingleCoupon, activatingAll, activatingKey, bundle]
  );

  const handleCollectAll = useCallback(async () => {
    if (!bundle || activatingAll || activatingKey) return;
    acknowledgeOffersShown(bundle);
    setActivatingAll(true);
    setActionError(null);
    try {
      const nextCodes: Record<string, string> = { ...activatedCodes };
      for (let i = 0; i < bundle.coupons.length; i++) {
        const item = bundle.coupons[i];
        if (nextCodes[item.offerKey]) continue;
        const code = await activateSingleCoupon(item, i === 0);
        if (code) {
          nextCodes[item.offerKey] = code;
        }
      }
      if (Object.keys(nextCodes).length === 0) {
        setActionError("Kunde inte hämta kupongerna just nu. Försök igen.");
        return;
      }
      setActivatedCodes(nextCodes);
    } catch {
      setActionError("Tillfälligt anslutningsfel. Försök igen.");
    } finally {
      setActivatingAll(false);
    }
  }, [
    acknowledgeOffersShown,
    activateSingleCoupon,
    activatedCodes,
    activatingAll,
    activatingKey,
    bundle,
  ]);

  // Diskret feltoast vid ogiltig/utgången länk
  if (confirmErrorToast && !open && !loadingReveal) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-16 md:bottom-5 left-1/2 z-[90] w-[calc(100%-24px)] max-w-[440px] -translate-x-1/2 rounded-[6px] border border-[#222222] bg-[#111111] px-4 py-3 text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] leading-snug text-white/90">
            {confirmErrorToast}
          </p>
          <button
            type="button"
            onClick={() => setConfirmErrorToast(null)}
            aria-label="Stäng"
            className="flex h-6 w-6 shrink-0 items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // Diskret laddningsmodal i ren SHEIN-stil medan kundens kuponger hämtas
  if (loadingReveal && !open) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Hämtar dina aktuella rabattkuponger och erbjudanden"
        className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 shein-backdrop-enter"
      >
        <div className="w-full max-w-[375px] rounded-[8px] bg-white px-6 py-8 text-center shein-coupon-modal-enter">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF5F2] text-[#F93A00]">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <p className="mt-3 text-[15px] font-bold text-[#222222]">
            Hämtar dina erbjudanden…
          </p>
          <p className="mt-1 text-[12px] text-[#666666]">
            Förbereder dina personliga rabattkuponger
          </p>
        </div>
      </div>
    );
  }

  if (!open || !bundle || bundle.coupons.length === 0) {
    return null;
  }

  const primaryCoupon = bundle.coupons[0];
  const firstName =
    bundle.customerName?.trim().split(/\s+/)[0] ||
    bundle.customerEmail?.split("@")[0] ||
    "";
  const allActivated = bundle.coupons.every((item) =>
    Boolean(
      activatedCodes[item.offerKey] ||
        (appliedCoupon && item.code && appliedCoupon.code === item.code)
    )
  );
  const activeCount = Object.keys(activatedCodes).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nw-confirm-offers-title"
      className={`fixed inset-0 z-[95] flex items-end sm:items-center justify-center sm:p-4 bg-black/75 ${
        closing ? "nw-backdrop-exit" : "shein-backdrop-enter"
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`relative flex w-full max-h-[92dvh] sm:max-h-[88vh] sm:max-w-[540px] flex-col rounded-t-[12px] sm:rounded-[8px] bg-white ${
          closing ? "nw-sheet-exit" : "shein-coupon-modal-enter"
        }`}
      >
        {/* Fristående vit cirkulär stäng-knapp ovanför högra hörnet på dator (SHEIN 30×30px) */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Stäng erbjudanden"
          className="hidden sm:flex absolute -top-[42px] right-0 h-[30px] w-[30px] items-center justify-center rounded-full border-[1.5px] border-white/90 text-white hover:bg-white/15 transition-colors cursor-pointer shein-tap"
        >
          <X className="h-[16px] w-[16px]" strokeWidth={2} />
        </button>

        {/* 1. SHEIN-inspirerad varm aprikos-till-vit rubriksektion */}
        <div
          className="shrink-0 rounded-t-[12px] sm:rounded-t-[8px] px-4 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4"
          style={{
            background:
              "linear-gradient(180deg, #FFEFE5 0%, #FFF7F2 68%, #FFFFFF 100%)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 text-left sm:text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FAF0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#007D49]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Konto bekräftat</span>
              </div>
              <h2
                id="nw-confirm-offers-title"
                className="mt-2 text-[18px] sm:text-[20px] font-extrabold leading-[1.2] text-[#A63E00]"
              >
                {firstName
                  ? `Speciella erbjudanden för dig, ${firstName}`
                  : "Speciella erbjudanden för dig"}
              </h2>
              <p className="mt-1 text-[12px] text-[#666666]">
                Hämta dina kuponger nedan så tillämpas rabatten automatiskt i
                varukorgen.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Stäng erbjudanden"
              className="sm:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/5 text-[#222222] hover:bg-black/10 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Diskret nedräkningsrad i ren SHEIN-stil */}
          {primaryCoupon.expiresAt && (
            <div className="mt-3 flex items-center justify-between sm:justify-center gap-2 border-t border-[#FED0C2]/60 pt-2.5 text-[11px] text-[#666666]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#F93A00]">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>Tidsbegränsat erbjudande</span>
              </span>
              <CouponCountdown expiresAt={primaryCoupon.expiresAt} tone="light" />
            </div>
          )}
        </div>

        {/* 2. Skrollbar sektion: SHEIN-kupongbiljetter + utvalda produktrekommendationer */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-6 sm:py-4 space-y-5">
          {actionError && (
            <div
              role="alert"
              className="rounded-[4px] border border-[#FED0C2] bg-[#FFF5F2] px-3 py-2 text-[12px] text-[#C0392B]"
            >
              {actionError}
            </div>
          )}

          {/* Kuponglista i SHEIN:s exakta #FFF5F2 / #FED0C2 biljettformat */}
          <div className="space-y-2.5">
            {bundle.coupons.map((item, idx) => {
              const resolvedClaimedCode =
                activatedCodes[item.offerKey] ||
                (appliedCoupon &&
                item.code &&
                appliedCoupon.code === item.code
                  ? appliedCoupon.code
                  : null);

              return (
                <SheinCouponTicket
                  key={item.offerKey}
                  offer={{
                    offerKey: item.offerKey,
                    discountPercent: item.discountPercent,
                    title: item.title,
                    subtitle: item.subtitle,
                    categoryLabel: item.categoryLabel,
                    campaignLabel: item.campaignLabel,
                    termsText: item.termsText,
                    minOrderSek: item.minOrderSek,
                    expiresAt: item.expiresAt,
                    offerUrl: item.offerUrl,
                    code: item.code || null,
                    ribbonLabel: idx === 0 ? "Ny medlem" : "Medlem",
                  }}
                  claimedCode={resolvedClaimedCode}
                  isClaiming={activatingKey === item.offerKey}
                  onClaim={() => void handleActivateCoupon(item)}
                  onNavigate={handleClose}
                  defaultExpanded={idx === 0 && Boolean(item.code)}
                />
              );
            })}
          </div>

          {/* Utvalda produktrekommendationer i ren SHEIN-kortstil */}
          {bundle.products.length > 0 && (
            <div className="border-t border-[#efefef] pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#222222]">
                  Utvalda produkter för dig
                </h3>
                <Link
                  href="/products"
                  onClick={handleClose}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#666666] hover:text-[#000000] transition-colors"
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
                    onClick={handleClose}
                    className="group flex flex-col bg-white border border-[#efefef] hover:border-[#222222] transition-colors shein-tap"
                  >
                    <div className="relative aspect-[3/4] bg-[#f6f6f6] overflow-hidden">
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 44vw, 130px"
                          className="object-cover shein-img-zoom"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] font-bold tracking-widest text-[#999999]">
                          NOWESTE
                        </div>
                      )}
                      {product.isDiscounted &&
                      product.discountPercent &&
                      product.discountPercent > 0 ? (
                        <span className="absolute top-1.5 left-1.5 bg-[#000000] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          -{product.discountPercent}%
                        </span>
                      ) : null}
                    </div>
                    <div className="p-2">
                      <p className="truncate text-[11.5px] font-normal text-[#222222] group-hover:underline">
                        {product.name}
                      </p>
                      <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                        <span
                          className={`text-[13px] font-bold ${
                            product.isDiscounted
                              ? "text-[#F93A00]"
                              : "text-[#000000]"
                          }`}
                        >
                          {formatPrice(product.price)}
                        </span>
                        {product.isDiscounted && product.compare_price && (
                          <span className="text-[10.5px] text-[#767676] line-through">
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

        {/* 3. Fast footer med SHEIN:s mjuka skugga uppåt & rundad pill-CTA */}
        <footer className="shrink-0 rounded-b-none sm:rounded-b-[8px] bg-white px-4 py-3.5 sm:px-6 sm:py-4 shadow-[0_-4px_10px_rgba(0,0,0,0.08)] flex flex-col sm:flex-row items-center justify-between gap-2.5 pb-[max(14px,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={handleClose}
            className="order-2 sm:order-1 text-[12px] font-medium text-[#666666] underline underline-offset-2 hover:text-[#000000] transition-colors cursor-pointer"
          >
            Fortsätt till butiken
          </button>

          {allActivated || appliedCoupon ? (
            <Link
              href="/cart"
              onClick={handleClose}
              className="order-1 sm:order-2 flex h-[44px] w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full bg-[#000000] hover:bg-[#222222] px-6 text-[14px] font-bold text-white transition-colors shein-tap"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                Till varukorgen (
                {appliedCoupon?.discountPercent ??
                  primaryCoupon.discountPercent}{" "}
                %{activeCount > 1 ? ` · ${activeCount} hämtade` : ""})
              </span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={activatingAll}
              onClick={() => void handleCollectAll()}
              className="order-1 sm:order-2 flex h-[44px] w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full bg-[#000000] hover:bg-[#222222] px-6 text-[15px] font-bold text-white transition-colors cursor-pointer disabled:opacity-65 shein-tap"
            >
              {activatingAll ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Hämtar…</span>
                </>
              ) : bundle.coupons.length > 1 ? (
                "Hämta alla"
              ) : (
                "Hämta nu"
              )}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
