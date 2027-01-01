"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  Gift,
  Loader2,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
  Zap,
} from "lucide-react";
import CouponCountdown from "@/components/cart/CouponCountdown";
import SparkleStarField from "@/components/marketing/SparkleStarField";
import type {
  ConfirmationCouponItem,
  PostConfirmationOffersBundle,
} from "@/lib/registrationConfirmation";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";

const CONFIRMATION_READY_COOKIE_NAME = "noweste_confirm_ready";

/**
 * Delad in-flight-karta som gör hämtningen helt immun mot React 19 StrictMode
 * dubbelmontering och Next.js Suspense/hydrerings-omkörningar:
 * första och andra montering delar exakt samma Promise så svaret aldrig tappas.
 */
const inFlightBundleRequests = new Map<
  string,
  Promise<PostConfirmationOffersBundle | null>
>();

interface ConfettiParticleSpec {
  id: number;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  size: number;
  delay: string;
}

const CONFETTI_PARTICLES: readonly ConfettiParticleSpec[] = [
  { id: 0, tx: "-74px", ty: "-54px", rot: "-145deg", color: "#fbbf24", size: 8, delay: "0ms" },
  { id: 1, tx: "-44px", ty: "-72px", rot: "120deg", color: "#fa6338", size: 7, delay: "25ms" },
  { id: 2, tx: "-16px", ty: "-78px", rot: "-95deg", color: "#34d399", size: 8, delay: "40ms" },
  { id: 3, tx: "18px", ty: "-76px", rot: "155deg", color: "#fde68a", size: 7, delay: "15ms" },
  { id: 4, tx: "48px", ty: "-68px", rot: "-130deg", color: "#fb7185", size: 8, delay: "35ms" },
  { id: 5, tx: "76px", ty: "-50px", rot: "170deg", color: "#fbbf24", size: 7, delay: "20ms" },
  { id: 6, tx: "-82px", ty: "-14px", rot: "-110deg", color: "#6ee7b7", size: 6, delay: "55ms" },
  { id: 7, tx: "82px", ty: "-16px", rot: "135deg", color: "#fdba74", size: 6, delay: "50ms" },
  { id: 8, tx: "-58px", ty: "26px", rot: "-160deg", color: "#f59e0b", size: 7, delay: "65ms" },
  { id: 9, tx: "60px", ty: "28px", rot: "140deg", color: "#fa6338", size: 7, delay: "60ms" },
  { id: 10, tx: "-22px", ty: "38px", rot: "-85deg", color: "#ffffff", size: 6, delay: "75ms" },
  { id: 11, tx: "26px", ty: "36px", rot: "105deg", color: "#fde047", size: 6, delay: "70ms" },
];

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
      // Behåll i 350 ms så eventuell StrictMode-remount alltid delar samma resultat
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
  glow: string;
  shimmer: string;
  starVariant: "gold" | "coral" | "crimson" | "platinum" | "emerald" | "amber";
  orbColor: string;
} {
  switch (theme) {
    case "crimson_drop":
      return {
        shell:
          "border-[#fb7185]/50 bg-gradient-to-br from-[#2c0912] via-[#450d1a] to-[#17050a] text-white",
        badge: "bg-[#fb7185]/20 text-[#fecdd3] border border-[#fb7185]/40",
        percent: "text-white",
        cta: "bg-white text-[#18060a] hover:bg-rose-50",
        glow: "nw-glow-coral",
        shimmer: "nw-coupon-shimmer nw-coupon-shimmer-fast",
        starVariant: "crimson",
        orbColor: "rgba(251, 113, 133, 0.28)",
      };
    case "candlelight":
      return {
        shell:
          "border-[#e5b963]/55 bg-gradient-to-br from-[#191511] via-[#2b2217] to-[#11100e] text-white",
        badge: "bg-[#e5b963]/20 text-[#f6d379] border border-[#e5b963]/40",
        percent: "text-[#fff7e0]",
        cta: "bg-[#e5b963] text-[#111111] hover:bg-[#f0c975]",
        glow: "nw-glow-gold",
        shimmer: "nw-coupon-shimmer nw-coupon-shimmer-slow",
        starVariant: "gold",
        orbColor: "rgba(229, 185, 99, 0.26)",
      };
    case "coral_flash":
      return {
        shell:
          "border-[#fa6338]/50 bg-gradient-to-br from-[#ffffff] via-[#fff5f0] to-[#ffe8de] text-[#111111]",
        badge: "bg-[#fa6338] text-white",
        percent: "text-[#fa6338]",
        cta: "bg-[#111111] text-white hover:bg-black",
        glow: "nw-glow-coral",
        shimmer: "nw-coupon-shimmer nw-coupon-shimmer-fast",
        starVariant: "coral",
        orbColor: "rgba(250, 99, 56, 0.2)",
      };
    case "emerald_fresh":
      return {
        shell:
          "border-[#34d399]/45 bg-gradient-to-br from-[#06271e] via-[#0d3f31] to-[#051a14] text-white",
        badge: "bg-[#34d399]/20 text-[#a7f3d0] border border-[#34d399]/40",
        percent: "text-white",
        cta: "bg-[#6ee7b7] text-[#052019] hover:bg-[#a7f3d0]",
        glow: "nw-glow-gold",
        shimmer: "nw-coupon-shimmer nw-coupon-shimmer-slow",
        starVariant: "emerald",
        orbColor: "rgba(52, 211, 153, 0.24)",
      };
    case "noir_vip":
      return {
        shell:
          "border-white/20 bg-gradient-to-br from-[#121216] via-[#20222a] to-[#0a0a0d] text-white",
        badge: "bg-white/14 text-white border border-white/25",
        percent: "text-white",
        cta: "bg-white text-[#111111] hover:bg-zinc-100",
        glow: "nw-glow-gold",
        shimmer: "nw-coupon-shimmer",
        starVariant: "platinum",
        orbColor: "rgba(226, 232, 240, 0.16)",
      };
    case "amber_aurora":
    default:
      return {
        shell:
          "border-[#e5b963]/65 bg-gradient-to-br from-[#221509] via-[#341f0b] to-[#130b05] text-white",
        badge: "bg-[#fbbf24]/20 text-[#fde68a] border border-[#fbbf24]/40",
        percent:
          "text-transparent bg-clip-text bg-gradient-to-b from-[#fffbeb] via-[#fde68a] to-[#f59e0b]",
        cta: "bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#f59e0b] text-[#111111] hover:brightness-105",
        glow: "nw-glow-gold",
        shimmer: "nw-coupon-shimmer",
        starVariant: "amber",
        orbColor: "rgba(251, 191, 36, 0.28)",
      };
  }
}

function ActivationConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
    >
      {CONFETTI_PARTICLES.map((p) => (
        <span
          key={p.id}
          className="nw-confetti-particle absolute rounded-[2px]"
          style={
            {
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              animationDelay: p.delay,
              "--nw-tx": p.tx,
              "--nw-ty": p.ty,
              "--nw-rot": p.rot,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Temu-inspirerad, levande och professionell erbjudandeupplevelse som visas automatiskt
 * direkt efter att kunden har klickat på bekräftelselänken i registreringsmejlet.
 *
 * - Coupon Animations: perforerade kupongbiljetter, metallic light-sweep, svävande stjärnor,
 *   aurora-ljus, stämpel-entré och konfetti-/gnistexplosion vid aktivering.
 * - Flash Sale Animations: live-band med pulserande indikator, blixtikon, realtidsnedräkning,
 *   animerad mätare och prissänkningspilar på rabatterade produktrekommendationer.
 * - Motion UI & Micro-interactions: responsiv bottom-sheet på mobil, spring-modal på dator,
 *   staggered entréer, mjuka utgångsövergångar, taktil knapptryckning och kopieringsbekräftelse.
 * - Visar aldrig kr-avdrag, enbart exakt rabattprocent och verkliga villkor.
 * - Registrerar visningen först när modalen faktiskt visas för kunden så samma kuponger aldrig
 *   visas upprepade gånger men aldrig heller tappas vid omdirigering/StrictMode-remount.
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
  const [activatedCodes, setActivatedCodes] = useState<Record<string, string>>(
    {}
  );
  const [burstKey, setBurstKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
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

  // Rensa ev. aktiv stängningstimer vid unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Visa diskret meddelande om en bekräftelselänk har löpt ut eller är ogiltig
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

  // Bekräfta visning på servern (idempotent) så samma kuponger inte visas upprepade gånger
  const acknowledgeOffersShown = useCallback(
    (targetBundle: PostConfirmationOffersBundle | null) => {
      if (!targetBundle || !targetBundle.shouldShow || targetBundle.coupons.length === 0) {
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

  // Mjuk animerad stängning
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
    }, 200);
  }, [acknowledgeOffersShown, bundle, closing]);

  // Hämta kundens aktuella, giltiga rabattkuponger & varierande produkter direkt efter bekräftelse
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

    // Om vi redan visar erbjudandena för denna token behöver vi inte hämta på nytt
    if (
      openTokenRef.current &&
      (!effectiveToken || openTokenRef.current === effectiveToken)
    ) {
      return;
    }

    activeConfirmTokenRef.current = effectiveToken;
    let active = true;

    // Visa omedelbar Temu-reveal-animation medan servern hämtar kundens erbjudanden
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

      // Ingen giltig eller ovisad kupong — rensa URL-parametrar och signalcookie tyst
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

  // Rensa URL-parametrar & registrera visning FÖRST när modalen faktiskt renderats synligt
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

  // Stäng med Escape och lås bakgrundsscroll när modalen eller laddaren är öppen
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

  const triggerBurst = useCallback((offerKey: string) => {
    setBurstKey(offerKey);
    window.setTimeout(() => {
      setBurstKey((prev) => (prev === offerKey ? null : prev));
    }, 900);
  }, []);

  const handleActivateCoupon = useCallback(
    async (item: ConfirmationCouponItem) => {
      if (activatingKey) return;
      acknowledgeOffersShown(bundle);
      setActivatingKey(item.offerKey);
      setActionError(null);

      try {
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
          const data = await res.json();
          if (!res.ok || !data?.valid || !data.coupon) {
            setActionError(
              data?.error ||
                "Kupongen är inte längre giltig och kunde inte aktiveras."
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
          triggerBurst(item.offerKey);
        } else {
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
          triggerBurst(item.offerKey);
        }
      } catch {
        setActionError("Tillfälligt anslutningsfel. Försök igen.");
      } finally {
        setActivatingKey(null);
      }
    },
    [acknowledgeOffersShown, activatingKey, bundle, setAppliedCoupon, total, triggerBurst]
  );

  const handleCopyCode = async (key: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignorera urklippsfel
    }
  };

  // Diskret feltoast vid ogiltig/utgången länk
  if (confirmErrorToast && !open && !loadingReveal) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-16 md:bottom-5 left-1/2 z-[85] w-[calc(100%-24px)] max-w-[460px] -translate-x-1/2 rounded-[10px] border border-[#e5b963]/35 bg-[#111111] px-4 py-3 text-white shadow-[0_14px_34px_rgba(0,0,0,0.34)] nw-popup-enter"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] leading-snug text-white/90">
            {confirmErrorToast}
          </p>
          <button
            type="button"
            onClick={() => setConfirmErrorToast(null)}
            aria-label="Stäng"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // Omedelbar Temu-inspirerad upplåsningsanimation medan erbjudandena hämtas
  if (loadingReveal && !open) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Hämtar dina aktuella rabattkuponger och erbjudanden"
        className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center sm:p-4 bg-black/65 backdrop-blur-[4px] shein-backdrop-enter"
      >
        <div className="relative w-full sm:max-w-[440px] overflow-hidden rounded-t-[20px] sm:rounded-[16px] border border-[#e5b963]/45 bg-gradient-to-br from-[#16110b] via-[#24180d] to-[#111111] px-6 py-8 text-center text-white shadow-[0_24px_64px_rgba(0,0,0,0.48)] nw-sheet-enter">
          <SparkleStarField variant="gold" dense />
          <div
            aria-hidden="true"
            className="nw-aurora-orb pointer-events-none absolute -top-12 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full blur-3xl"
            style={{ background: "rgba(250, 99, 56, 0.25)" }}
          />
          <div className="relative z-10 flex flex-col items-center">
            <div className="relative flex h-14 w-14 items-center justify-center">
              <span className="nw-orbit-loader absolute inset-0 rounded-full border-2 border-[#e5b963]/25 border-t-[#fbbf24] border-r-[#fa6338]" />
              <Gift className="h-6 w-6 text-[#fde68a] nw-percent-pop" />
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#34d399]/45 bg-[#007d49]/25 px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#a7f3d0]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Registrering bekräftad</span>
            </div>
            <p className="mt-2.5 text-[16px] font-black tracking-tight text-white">
              Låser upp dina aktuella erbjudanden…
            </p>
            <p className="mt-1 text-[12px] text-white/70">
              Hämtar dina giltiga rabattkuponger och personliga rekommendationer
            </p>
          </div>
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
  const activeCount = Object.keys(activatedCodes).length + (appliedCoupon && !Object.values(activatedCodes).includes(appliedCoupon.code) ? 1 : 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nw-confirm-offers-title"
      className={`fixed inset-0 z-[95] flex items-end sm:items-center justify-center sm:p-4 bg-black/68 backdrop-blur-[4px] ${
        closing ? "nw-backdrop-exit" : "shein-backdrop-enter"
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`relative flex w-full max-h-[92dvh] sm:max-h-[90vh] sm:max-w-[720px] flex-col overflow-hidden rounded-t-[20px] sm:rounded-[16px] bg-white border border-[#e5e5e5] shadow-[0_28px_72px_rgba(0,0,0,0.45)] ${
          closing ? "nw-sheet-exit" : "nw-sheet-enter"
        }`}
      >
        {/* ── 1. Dark Luxury Confirmation Header med Motion UI & Sparkles ── */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#111111] via-[#221a12] to-[#111111] px-4 pt-3 pb-4 sm:px-6 sm:py-5 text-white">
          <SparkleStarField variant="gold" dense />
          <div
            aria-hidden="true"
            className="nw-aurora-orb pointer-events-none absolute -top-14 -right-10 h-44 w-44 rounded-full blur-3xl"
            style={{ background: "rgba(250, 99, 56, 0.24)" }}
          />
          <div
            aria-hidden="true"
            className="nw-aurora-orb pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full blur-3xl"
            style={{
              background: "rgba(229, 185, 99, 0.2)",
              animationDelay: "1.8s",
            }}
          />

          {/* Mobil bottom-sheet-indikator */}
          <div
            aria-hidden="true"
            className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-white/25 sm:hidden"
          />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#007d49]/28 border border-[#34d399]/50 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#a7f3d0] nw-stagger-item">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 nw-check-pop" />
                <span>Konto bekräftat · Erbjudanden upplåsta</span>
              </div>
              <h2
                id="nw-confirm-offers-title"
                className="mt-2 text-[18px] sm:text-[23px] font-black leading-tight tracking-tight text-white nw-stagger-item"
                style={{ animationDelay: "55ms" }}
              >
                {firstName
                  ? `Välkommen ${firstName} — dina aktuella rabattkuponger`
                  : "Välkommen — dina aktuella rabattkuponger"}
              </h2>
              <p
                className="mt-1 text-[12px] sm:text-[13px] text-white/78 leading-snug nw-stagger-item"
                style={{ animationDelay: "100ms" }}
              >
                Aktivera din rabattkupong med ett klick så tillämpas rabatten
                automatiskt i din varukorg och kassa.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Stäng erbjudanden"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/12 text-white/85 hover:bg-white/24 hover:text-white transition-all cursor-pointer shein-tap"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* ── 2. Temu-inspirerad Flash Sale Live Ribbon ── */}
        <div
          className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#fa6338] via-[#e8485a] to-[#f59e0b] px-4 py-2 sm:px-6 text-white nw-flash-ribbon nw-stagger-item"
          style={{ animationDelay: "110ms" }}
        >
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="nw-flash-ring absolute inline-flex h-full w-full rounded-full bg-white/85" />
                <span className="nw-flash-dot relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              <Zap className="h-3.5 w-3.5 shrink-0 fill-[#fde68a] text-[#fde68a] nw-zap-pulse" />
              <span className="text-[11px] sm:text-[11.5px] font-black uppercase tracking-[0.11em]">
                Blixterbjudande Live · Upp till {primaryCoupon.discountPercent} %
              </span>
            </div>
            {primaryCoupon.expiresAt && (
              <div className="rounded-full bg-black/22 px-2.5 py-0.5 backdrop-blur-[2px]">
                <CouponCountdown
                  expiresAt={primaryCoupon.expiresAt}
                  tone="dark"
                />
              </div>
            )}
          </div>
          {/* Subtil animerad blixt-progressindikator */}
          <div
            aria-hidden="true"
            className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-black/20"
          >
            <div className="nw-progress-shimmer relative h-full w-[78%] overflow-hidden rounded-full bg-gradient-to-r from-[#fde68a] via-white to-[#fde68a]" />
          </div>
        </div>

        {/* ── 3. Scrollable Body (Mobile + Desktop, smooth momentum scroll) ── */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5 space-y-5">
          {actionError && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#fa6338]/40 bg-[#fff5f5] px-3.5 py-2.5 text-[12px] font-medium text-[#c0392b] shein-promo-slide-in"
            >
              {actionError}
            </div>
          )}

          {/* ── 3A. Primary Perforated VIP Discount Coupon Ticket ── */}
          <div
            className={`relative overflow-hidden rounded-[14px] border p-4 sm:p-5 shadow-[0_14px_34px_rgba(17,17,17,0.18)] nw-coupon-stamp ${primaryVisual.shimmer} ${primaryVisual.shell}`}
            style={{ animationDelay: "135ms" }}
          >
            <SparkleStarField variant={primaryVisual.starVariant} dense />
            <div
              aria-hidden="true"
              className="nw-aurora-orb pointer-events-none -top-10 -left-10 absolute h-36 w-36 rounded-full blur-2xl"
              style={{ background: primaryVisual.orbColor }}
            />
            <ActivationConfettiBurst
              active={burstKey === primaryCoupon.offerKey}
            />

            {/* Perforerade kupongbiljett-utskärningar (Temu/Voucher-känsla) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-2.5 top-1/2 z-20 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow-inner"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-2.5 top-1/2 z-20 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow-inner"
            />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              {/* Vänster: Rabattprocent + villkor */}
              <div className="min-w-0 flex-1 sm:pr-4 sm:border-r sm:border-dashed sm:border-white/22">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] ${primaryVisual.badge}`}
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>{primaryCoupon.campaignLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/90">
                    <Flame className="h-3 w-3 text-[#fa6338]" />
                    <span>{primaryCoupon.categoryLabel}</span>
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline gap-2.5 nw-percent-pop origin-left">
                  <span
                    className={`text-[48px] sm:text-[58px] font-black leading-none tracking-[-0.045em] ${primaryVisual.percent}`}
                  >
                    {primaryCoupon.discountPercent}%
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="text-[15px] sm:text-[18px] font-extrabold uppercase tracking-[0.14em] text-[#f6d379]">
                      RABATT
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/70">
                      Medlemskupong
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-[13.5px] font-bold leading-snug">
                  {primaryCoupon.title}
                </p>
                <p className="mt-1 text-[11.5px] opacity-82 leading-relaxed">
                  {primaryCoupon.termsText}
                  {primaryExpiry ? ` · Gäller t.o.m. ${primaryExpiry}` : ""}
                </p>
              </div>

              {/* Höger/Nederkant: Kod & 1-klicks aktivering med micro-interactions */}
              <div className="flex flex-col gap-2.5 sm:w-[224px] shrink-0 pt-3 sm:pt-0 border-t border-dashed border-white/22 sm:border-t-0">
                {primaryDisplayCode && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyCode(
                        primaryCoupon.offerKey,
                        primaryDisplayCode
                      )
                    }
                    className={`flex h-[40px] w-full items-center justify-between gap-2 rounded-[7px] border border-dashed border-[#f6d379]/80 bg-white/10 px-3 font-mono text-[12.5px] font-bold tracking-wider text-white hover:bg-white/18 transition-all cursor-pointer shein-tap ${
                      copiedKey === primaryCoupon.offerKey
                        ? "shein-micro-pop border-[#6ee7b7] bg-[#007d49]/25"
                        : ""
                    }`}
                    title="Kopiera rabattkod"
                  >
                    <span className="truncate">{primaryDisplayCode}</span>
                    {copiedKey === primaryCoupon.offerKey ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-sans font-bold text-[#6ee7b7] shrink-0">
                        <Check className="h-3.5 w-3.5" />
                        <span>Kopierad</span>
                      </span>
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0 opacity-85" />
                    )}
                  </button>
                )}

                {primaryActivatedCode ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-center gap-1.5 rounded-[7px] bg-[#007d49]/30 border border-[#34d399]/55 py-2 text-[11.5px] font-extrabold text-[#a7f3d0] nw-check-pop">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Aktiverad i kassan</span>
                    </div>
                    <Link
                      href={primaryCoupon.offerUrl}
                      onClick={handleClose}
                      className="flex h-[44px] w-full items-center justify-center gap-1.5 rounded-[7px] bg-[#fa6338] hover:bg-[#e5532a] text-[12px] font-extrabold uppercase tracking-[0.1em] text-white transition-all shein-tap nw-cta-shine nw-glow-coral"
                    >
                      <span>Shoppa med {primaryCoupon.discountPercent} %</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={activatingKey === primaryCoupon.offerKey}
                    onClick={() => void handleActivateCoupon(primaryCoupon)}
                    className={`flex h-[46px] w-full items-center justify-center gap-2 rounded-[7px] text-[12px] font-extrabold uppercase tracking-[0.11em] transition-all cursor-pointer disabled:opacity-70 shein-tap nw-cta-shine ${primaryVisual.glow} ${primaryVisual.cta}`}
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

          {/* ── 3B. Additional Valid Complementary Offers (max 2, staggered) ── */}
          {secondaryCoupons.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-[#333333]">
                  <Sparkles className="h-3.5 w-3.5 text-[#fa6338]" />
                  <span>Fler aktuella erbjudanden för dig</span>
                </h3>
                <span className="text-[10.5px] font-semibold text-[#767676]">
                  1-klicksaktivering
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {secondaryCoupons.map((offer, idx) => {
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
                  const offerExpiry = formatExpiryShortSv(offer.expiresAt);

                  return (
                    <div
                      key={offer.offerKey}
                      className={`relative flex flex-col justify-between overflow-hidden rounded-[12px] border p-4 nw-stagger-item nw-offer-card ${visual.shimmer} ${visual.shell}`}
                      style={{ animationDelay: `${200 + idx * 75}ms` }}
                    >
                      <ActivationConfettiBurst
                        active={burstKey === offer.offerKey}
                      />
                      {/* Diskreta kupongutskärningar på sidorna */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-2 top-[58%] h-4 w-4 -translate-y-1/2 rounded-full bg-white"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-2 top-[58%] h-4 w-4 -translate-y-1/2 rounded-full bg-white"
                      />

                      <div className="relative z-10">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.1em] ${visual.badge}`}
                          >
                            {offer.campaignLabel}
                          </span>
                          <span className="text-[10px] font-semibold opacity-70 truncate">
                            {offer.categoryLabel}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-baseline gap-1.5">
                          <span
                            className={`text-[34px] font-black leading-none tracking-[-0.04em] ${visual.percent}`}
                          >
                            {offer.discountPercent}%
                          </span>
                          <span className="text-[12px] font-extrabold uppercase tracking-[0.12em] opacity-85">
                            RABATT
                          </span>
                        </div>

                        <p className="mt-1 text-[12.5px] font-bold leading-snug">
                          {offer.title}
                        </p>
                        <p className="mt-0.5 text-[10.5px] opacity-78 leading-snug">
                          {offer.termsText}
                          {offerExpiry ? ` · T.o.m. ${offerExpiry}` : ""}
                        </p>
                      </div>

                      <div
                        className={`relative z-10 mt-3 pt-3 border-t border-dashed ${
                          isLightCard ? "border-[#fa6338]/30" : "border-white/22"
                        }`}
                      >
                        {unlockedCode ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyCode(
                                  offer.offerKey,
                                  unlockedCode
                                )
                              }
                              className={`flex h-[38px] flex-1 items-center justify-between gap-1 rounded-[6px] bg-white px-2.5 font-mono text-[11px] font-bold text-[#111111] cursor-pointer shein-tap ${
                                copiedKey === offer.offerKey
                                  ? "shein-micro-pop ring-2 ring-[#007d49]"
                                  : ""
                              }`}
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
                              onClick={handleClose}
                              className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-[6px] bg-[#007d49] px-3.5 text-[11px] font-extrabold uppercase tracking-wider text-white hover:bg-[#00663b] transition-colors shein-tap nw-check-pop"
                            >
                              Shoppa
                            </Link>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isActivating}
                            onClick={() => void handleActivateCoupon(offer)}
                            className={`flex h-[40px] w-full items-center justify-center gap-1.5 rounded-[6px] text-[11.5px] font-extrabold uppercase tracking-[0.09em] transition-all cursor-pointer disabled:opacity-70 shein-tap ${visual.cta}`}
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

          {/* ── 3C. Varied Relevant Product Recommendations med Flash Price-Drop ── */}
          {bundle.products.length > 0 && (
            <div className="pt-0.5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-[#111111]">
                  Utvalda produkter för dig just nu
                </h3>
                <Link
                  href="/products"
                  onClick={handleClose}
                  className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#111111] hover:text-[#fa6338] transition-colors"
                >
                  <span>Visa fler</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {bundle.products.map((product, idx) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    onClick={handleClose}
                    className="group flex flex-col overflow-hidden rounded-[10px] border border-[#ececec] hover:border-[#111111] bg-white transition-all nw-stagger-item nw-offer-card shein-tap"
                    style={{ animationDelay: `${290 + idx * 55}ms` }}
                  >
                    <div className="relative aspect-[3/4] bg-[#f6f6f6] overflow-hidden">
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 44vw, 160px"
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
                        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-[4px] bg-[#fa6338] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white shadow-sm">
                          <ArrowDown className="h-2.5 w-2.5 nw-price-drop-arrow" />
                          <span>-{product.discountPercent}%</span>
                        </span>
                      ) : product.badgeLabel ? (
                        <span className="absolute top-1.5 left-1.5 rounded-[4px] bg-[#111111]/90 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-white">
                          {product.badgeLabel}
                        </span>
                      ) : null}
                    </div>
                    <div className="p-2.5">
                      <p className="text-[11.5px] font-medium text-[#222222] truncate group-hover:underline">
                        {product.name}
                      </p>
                      <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                        <span
                          className={`text-[13px] font-extrabold ${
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

        {/* ── 4. Sticky Footer Actions (Mobile Safe-Area + Desktop) ── */}
        <div className="shrink-0 border-t border-[#ececec] bg-[#fafafa] px-4 py-3 sm:px-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pb-[max(12px,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={handleClose}
            className="h-[42px] rounded-[7px] border border-[#d4d4d4] bg-white px-4 text-[12px] font-bold uppercase tracking-wider text-[#222222] hover:border-[#111111] transition-colors cursor-pointer shein-tap"
          >
            Fortsätt till butiken
          </button>
          <div className="flex items-center gap-2">
            {appliedCoupon ? (
              <Link
                href="/cart"
                onClick={handleClose}
                className="flex h-[42px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-[7px] bg-[#111111] hover:bg-black px-5 text-[12px] font-extrabold uppercase tracking-wider text-white transition-all shein-tap shein-badge-pop nw-glow-coral"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#fbbf24]" />
                <span>
                  Till kundvagnen ({appliedCoupon.discountPercent} %
                  {activeCount > 1 ? ` · ${activeCount} aktiva` : ""})
                </span>
              </Link>
            ) : (
              <Link
                href={primaryCoupon.offerUrl}
                onClick={handleClose}
                className="flex h-[42px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-[7px] bg-[#111111] hover:bg-black px-5 text-[12px] font-bold uppercase tracking-wider text-white transition-colors shein-tap"
              >
                <span>Utforska erbjudanden</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
