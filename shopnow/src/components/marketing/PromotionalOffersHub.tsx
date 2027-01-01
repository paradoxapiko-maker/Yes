"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Gift,
  Loader2,
  RotateCw,
  Sparkles,
  Tag,
  Zap,
} from "lucide-react";
import type { CouponTierPercent, CouponVisualTheme } from "@/lib/coupons";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import { getProductPricing } from "@/lib/productCardBadge";
import SparkleStarField, {
  type StarConstellationVariant,
} from "./SparkleStarField";

type CardArchetype =
  | "champagne"
  | "coral"
  | "crimson"
  | "noir"
  | "emerald"
  | "amber";

interface OfferCardDefinition {
  id: string;
  percent: CouponTierPercent;
  kicker: string;
  title: string;
  subtitle: string;
  categoryLabel: string;
  categorySlug: string | null;
  offerUrl: string;
  visualTheme: CouponVisualTheme;
  archetype: CardArchetype;
  starVariant: StarConstellationVariant;
  featured: boolean;
  group: "starter" | "mid" | "mega";
}

/**
 * Samtliga 16 officiella rabattprocenter (15 %–100 %) med varierade visuella
 * teman, ljuseffekter, stjärnmönster och rörelser så att inga intilliggande
 * rabattkort känns likadana. Visar ENBART rabattprocent — aldrig kr-belopp.
 */
export const OFFER_CARD_CATALOG: readonly OfferCardDefinition[] = [
  {
    id: "offer-100",
    percent: 100,
    kicker: "VIP TOPPKUPONG",
    title: "Maximal VIP-rabatt",
    subtitle: "Exklusivt tidsbegränsat toppsläpp",
    categoryLabel: "Utvalda favoriter",
    categorySlug: null,
    offerUrl: "/products?sale=true",
    visualTheme: "amber_aurora",
    archetype: "amber",
    starVariant: "amber",
    featured: true,
    group: "mega",
  },
  {
    id: "offer-85",
    percent: 85,
    kicker: "FLASH SALE · HETAST",
    title: "Blixtkampanj på bästsäljare",
    subtitle: "Aktiveras direkt med ett klick",
    categoryLabel: "Toppsäljare",
    categorySlug: null,
    offerUrl: "/products?featured=true",
    visualTheme: "crimson_drop",
    archetype: "crimson",
    starVariant: "crimson",
    featured: true,
    group: "mega",
  },
  {
    id: "offer-70",
    percent: 70,
    kicker: "GULDKUPONG",
    title: "Utvalt för hem & stil",
    subtitle: "Gäller rekommenderade favoriter",
    categoryLabel: "Hem & Kök",
    categorySlug: "hem-kok",
    offerUrl: "/products?category=hem-kok",
    visualTheme: "candlelight",
    archetype: "champagne",
    starVariant: "gold",
    featured: true,
    group: "mega",
  },
  {
    id: "offer-50",
    percent: 50,
    kicker: "HALVA PRISET-SLÄPP",
    title: "Säsongens superkupong",
    subtitle: "Begränsad tid — ta del nu",
    categoryLabel: "Nyheter & Mode",
    categorySlug: "klader",
    offerUrl: "/products?sort=new",
    visualTheme: "coral_flash",
    archetype: "coral",
    starVariant: "coral",
    featured: true,
    group: "mid",
  },
  {
    id: "offer-40",
    percent: 40,
    kicker: "MEDLEMSFAVORIT",
    title: "Exklusiv stilkupong",
    subtitle: "Tillämpas automatiskt i kassan",
    categoryLabel: "Mode & Accessoarer",
    categorySlug: "klader",
    offerUrl: "/products?featured=true",
    visualTheme: "noir_vip",
    archetype: "noir",
    starVariant: "platinum",
    featured: true,
    group: "mid",
  },
  {
    id: "offer-30",
    percent: 30,
    kicker: "SÄSONGSKUPONG",
    title: "Sport & livsstilsdeal",
    subtitle: "Smidig aktivering i varukorgen",
    categoryLabel: "Sport & Fritid",
    categorySlug: "sport",
    offerUrl: "/products?category=sport",
    visualTheme: "emerald_fresh",
    archetype: "emerald",
    starVariant: "emerald",
    featured: true,
    group: "starter",
  },
  {
    id: "offer-95",
    percent: 95,
    kicker: "SÄLLSYNT VIP-SLÄPP",
    title: "Sällsynt guldkupong",
    subtitle: "Begränsat antal aktiveringar",
    categoryLabel: "Exklusiva fynd",
    categorySlug: null,
    offerUrl: "/products?sale=true",
    visualTheme: "candlelight",
    archetype: "champagne",
    starVariant: "gold",
    featured: false,
    group: "mega",
  },
  {
    id: "offer-80",
    percent: 80,
    kicker: "STORERBJUDANDE",
    title: "Kvällens toppdeal",
    subtitle: "Direkt aktivering till kassan",
    categoryLabel: "Erbjudanden",
    categorySlug: null,
    offerUrl: "/products?sale=true",
    visualTheme: "noir_vip",
    archetype: "noir",
    starVariant: "platinum",
    featured: false,
    group: "mega",
  },
  {
    id: "offer-75",
    percent: 75,
    kicker: "VIP-KAMPANJ",
    title: "Utvalda rekommendationer",
    subtitle: "Aktivera innan nedräkningen slutar",
    categoryLabel: "Utvalda favoriter",
    categorySlug: null,
    offerUrl: "/products?featured=true",
    visualTheme: "emerald_fresh",
    archetype: "emerald",
    starVariant: "emerald",
    featured: false,
    group: "mega",
  },
  {
    id: "offer-65",
    percent: 65,
    kicker: "SPECIALSLÄPP",
    title: "Tidsbegränsad kampanj",
    subtitle: "Handplockat sortiment i lager",
    categoryLabel: "Nyheter",
    categorySlug: null,
    offerUrl: "/products?sort=new",
    visualTheme: "crimson_drop",
    archetype: "crimson",
    starVariant: "crimson",
    featured: false,
    group: "mid",
  },
  {
    id: "offer-60",
    percent: 60,
    kicker: "EXTRA RABATT",
    title: "Stark medlemskupong",
    subtitle: "Redo att användas direkt idag",
    categoryLabel: "Erbjudanden",
    categorySlug: null,
    offerUrl: "/products?sale=true",
    visualTheme: "amber_aurora",
    archetype: "amber",
    starVariant: "amber",
    featured: false,
    group: "mid",
  },
  {
    id: "offer-45",
    percent: 45,
    kicker: "BLIXTKAMPANJ",
    title: "Snabbstart på favoriter",
    subtitle: "Gäller utvalda rekommendationer",
    categoryLabel: "Toppsäljare",
    categorySlug: null,
    offerUrl: "/products?featured=true",
    visualTheme: "coral_flash",
    archetype: "coral",
    starVariant: "coral",
    featured: false,
    group: "mid",
  },
  {
    id: "offer-35",
    percent: 35,
    kicker: "KAMPANJKUPONG",
    title: "Utvalt veckosläpp",
    subtitle: "Gäller nya och populära val",
    categoryLabel: "Nyheter",
    categorySlug: null,
    offerUrl: "/products?sort=new",
    visualTheme: "amber_aurora",
    archetype: "amber",
    starVariant: "amber",
    featured: false,
    group: "starter",
  },
  {
    id: "offer-25",
    percent: 25,
    kicker: "MEDLEMSDEAL",
    title: "Smidig vardagsrabatt",
    subtitle: "Aktivera och fortsätt handla",
    categoryLabel: "Hem & Kök",
    categorySlug: "hem-kok",
    offerUrl: "/products?category=hem-kok",
    visualTheme: "coral_flash",
    archetype: "coral",
    starVariant: "coral",
    featured: false,
    group: "starter",
  },
  {
    id: "offer-20",
    percent: 20,
    kicker: "EXKLUSIV KUPONG",
    title: "Populära val just nu",
    subtitle: "Aktiveras direkt i kundvagnen",
    categoryLabel: "Alla produkter",
    categorySlug: null,
    offerUrl: "/products",
    visualTheme: "noir_vip",
    archetype: "noir",
    starVariant: "platinum",
    featured: false,
    group: "starter",
  },
  {
    id: "offer-15",
    percent: 15,
    kicker: "VÄLKOMSTBONUS",
    title: "Startkupong för alla köp",
    subtitle: "Enkel aktivering med ett klick",
    categoryLabel: "Hela sortimentet",
    categorySlug: null,
    offerUrl: "/products",
    visualTheme: "emerald_fresh",
    archetype: "emerald",
    starVariant: "emerald",
    featured: false,
    group: "starter",
  },
];

interface ArchetypeStyle {
  shell: string;
  orb: string;
  kicker: string;
  percentText: string;
  rabattLabel: string;
  titleText: string;
  subText: string;
  divider: string;
  notchBg: string;
  cta: string;
  shimmerMod: string;
  percentAnim: string;
}

const ARCHETYPE_STYLES: Record<CardArchetype, ArchetypeStyle> = {
  amber: {
    shell:
      "bg-gradient-to-br from-[#1f1309] via-[#2c190a] to-[#130b06] border-[#d4a853]/55 text-white",
    orb: "bg-[#f59e0b]/25",
    kicker: "bg-[#fbbf24]/15 text-[#fde68a] border border-[#fbbf24]/35",
    percentText:
      "text-transparent bg-clip-text bg-gradient-to-b from-[#fffbeb] via-[#fde68a] to-[#f59e0b]",
    rabattLabel: "text-[#fbbf24]",
    titleText: "text-white",
    subText: "text-amber-100/75",
    divider: "border-amber-200/20",
    notchBg: "bg-[#f6f6f6]",
    cta: "bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] text-[#111111] hover:brightness-105 nw-glow-gold",
    shimmerMod: "nw-coupon-shimmer-fast",
    percentAnim: "nw-percent-pop",
  },
  crimson: {
    shell:
      "bg-gradient-to-br from-[#2a0a11] via-[#450d18] to-[#18060a] border-[#fb7185]/45 text-white",
    orb: "bg-[#f43f5e]/25",
    kicker: "bg-[#fb7185]/18 text-[#fecdd3] border border-[#fb7185]/35",
    percentText: "text-white drop-shadow-[0_2px_14px_rgba(251,113,133,0.45)]",
    rabattLabel: "text-[#fda4af]",
    titleText: "text-white",
    subText: "text-rose-100/75",
    divider: "border-rose-200/20",
    notchBg: "bg-[#f6f6f6]",
    cta: "bg-white text-[#18060a] hover:bg-rose-50",
    shimmerMod: "",
    percentAnim: "nw-percent-pop",
  },
  champagne: {
    shell:
      "bg-gradient-to-br from-[#171411] via-[#241f18] to-[#11100e] border-[#e5b963]/50 text-white",
    orb: "bg-[#e5b963]/22",
    kicker: "bg-[#e5b963]/16 text-[#f6d379] border border-[#e5b963]/35",
    percentText: "text-[#fff7e0] drop-shadow-[0_2px_12px_rgba(229,185,99,0.4)]",
    rabattLabel: "text-[#e5b963]",
    titleText: "text-white",
    subText: "text-stone-300/80",
    divider: "border-stone-500/30",
    notchBg: "bg-[#f6f6f6]",
    cta: "bg-[#e5b963] text-[#111111] hover:bg-[#f0c975]",
    shimmerMod: "nw-coupon-shimmer-slow",
    percentAnim: "",
  },
  coral: {
    shell:
      "bg-gradient-to-br from-[#ffffff] via-[#fff7f4] to-[#ffede6] border-[#fa6338]/45 text-[#111111]",
    orb: "bg-[#fa6338]/15",
    kicker: "bg-[#fa6338] text-white",
    percentText: "text-[#fa6338]",
    rabattLabel: "text-[#111111]",
    titleText: "text-[#111111]",
    subText: "text-[#555555]",
    divider: "border-[#fa6338]/25",
    notchBg: "bg-[#f6f6f6]",
    cta: "bg-[#111111] text-white hover:bg-black nw-glow-coral",
    shimmerMod: "nw-coupon-shimmer-fast",
    percentAnim: "nw-percent-pop",
  },
  noir: {
    shell:
      "bg-gradient-to-br from-[#121215] via-[#1d1e24] to-[#0b0b0d] border-white/15 text-white",
    orb: "bg-white/12",
    kicker: "bg-white/12 text-white border border-white/20",
    percentText: "text-white",
    rabattLabel: "text-[#d4d4d8]",
    titleText: "text-white",
    subText: "text-zinc-300/80",
    divider: "border-white/15",
    notchBg: "bg-[#f6f6f6]",
    cta: "bg-white text-[#111111] hover:bg-zinc-100",
    shimmerMod: "nw-coupon-shimmer-slow",
    percentAnim: "",
  },
  emerald: {
    shell:
      "bg-gradient-to-br from-[#07261e] via-[#0d3b2e] to-[#061b15] border-[#34d399]/40 text-white",
    orb: "bg-[#10b981]/22",
    kicker: "bg-[#34d399]/16 text-[#a7f3d0] border border-[#34d399]/35",
    percentText: "text-white drop-shadow-[0_2px_12px_rgba(52,211,153,0.35)]",
    rabattLabel: "text-[#6ee7b7]",
    titleText: "text-white",
    subText: "text-emerald-100/75",
    divider: "border-emerald-200/20",
    notchBg: "bg-[#f6f6f6]",
    cta: "bg-[#6ee7b7] text-[#052019] hover:bg-[#a7f3d0]",
    shimmerMod: "",
    percentAnim: "nw-percent-pop",
  },
};

type OfferFilterTab = "featured" | "starter" | "mid" | "mega" | "all";

const FILTER_TABS: readonly { id: OfferFilterTab; label: string }[] = [
  { id: "featured", label: "Utvalda" },
  { id: "mega", label: "70–100 %" },
  { id: "mid", label: "40–65 %" },
  { id: "starter", label: "15–35 %" },
  { id: "all", label: "Alla 16" },
];

function computeDailyFlashSeconds(): number {
  const now = new Date();
  const endOfCycle = new Date(now);
  endOfCycle.setHours(23, 59, 59, 999);
  const diff = Math.floor((endOfCycle.getTime() - now.getTime()) / 1000);
  return Math.max(60, diff);
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

interface PromotionalOffersHubProps {
  products?: Product[];
  compact?: boolean;
}

/**
 * Professionell Temu-inspirerad kampanj- och rabattkupongsektion med:
 * - Ljussatta, glittrande stjärnor i mjuk upp- och nedrörelse runt varje kort
 * - Varierade rabattkort (6 distinkta designer, ljuseffekter & animationer)
 * - Samtliga 16 procentnivåer (15 %–100 %) — visar ENBART procent, aldrig kr
 * - Parallax-bakgrund, Flash Sale-nedräkning, animerade prissänkningar,
 *   laddningsanimationer, mikrointeraktioner, samt snabbknappar för
 *   Lyckohjul (Spin-to-Win) & Skraplott (Scratch & Win).
 */
export default function PromotionalOffersHub({
  products = [],
  compact = false,
}: PromotionalOffersHubProps) {
  const { appliedCoupon, setAppliedCoupon } = useCartStore();
  const { formatPrice } = useLocale();

  const sectionRef = useRef<HTMLElement>(null);
  const [parallaxOffset, setParallaxOffset] = useState(0);
  const [activeTab, setActiveTab] = useState<OfferFilterTab>("featured");
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimedMap, setClaimedMap] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [flashSeconds, setFlashSeconds] = useState<number | null>(null);

  // Live Flash Sale countdown ticker (hydration-safe, zero sync setState in effect)
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setFlashSeconds(computeDailyFlashSeconds());
    });
    const timer = window.setInterval(() => {
      setFlashSeconds((prev) =>
        prev === null || prev <= 1 ? computeDailyFlashSeconds() : prev - 1
      );
    }, 1000);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(timer);
    };
  }, []);

  // Scroll-driven Parallax for background starlight & ambient light orbs
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let rafId = 0;
    const updateParallax = () => {
      const el = sectionRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const viewportH = window.innerHeight || 800;
        if (rect.bottom >= -100 && rect.top <= viewportH + 100) {
          const progress = (viewportH / 2 - rect.top) / viewportH;
          setParallaxOffset(Math.max(-28, Math.min(28, progress * 24)));
        }
      }
      rafId = 0;
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateParallax);
    };
    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const visibleOffers = useMemo(() => {
    if (activeTab === "all") return OFFER_CARD_CATALOG;
    if (activeTab === "featured") {
      return OFFER_CARD_CATALOG.filter((o) => o.featured);
    }
    return OFFER_CARD_CATALOG.filter((o) => o.group === activeTab);
  }, [activeTab]);

  const recommendedDrops = useMemo(() => {
    const withImages = products.filter(
      (p) =>
        p.images &&
        p.images.length > 0 &&
        p.images[0].url &&
        !p.images[0].url.includes("picsum.photos")
    );
    const pool = withImages.length > 0 ? withImages : products;
    const discounted = pool.filter(
      (p) => typeof p.compare_price === "number" && p.compare_price > p.price
    );
    return (discounted.length >= 4 ? discounted : pool).slice(0, 6);
  }, [products]);

  const handleClaimOffer = useCallback(
    async (offer: OfferCardDefinition) => {
      if (claimingId) return;
      setClaimingId(offer.id);
      try {
        const res = await fetch("/api/coupons/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            discountPercent: offer.percent,
            campaignLabel: `${offer.kicker} · ${offer.percent} % RABATT`,
            categorySlug: offer.categorySlug,
            categoryLabel: offer.categoryLabel,
            offerUrl: offer.offerUrl,
            visualTheme: offer.visualTheme,
            codePrefix: "NW",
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
          setClaimedMap((prev) => ({
            ...prev,
            [offer.id]: data.coupon.code as string,
          }));
        }
      } catch {
        // Ignorera nätverksfel tyst
      } finally {
        setClaimingId(null);
      }
    },
    [claimingId, setAppliedCoupon]
  );

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const openPromoModal = (tab: "popup" | "spin" | "scratch") => {
    window.dispatchEvent(
      new CustomEvent("noweste:open-promo-modal", { detail: { tab } })
    );
  };

  const hours = flashSeconds !== null ? Math.floor(flashSeconds / 3600) : 0;
  const minutes =
    flashSeconds !== null ? Math.floor((flashSeconds % 3600) / 60) : 0;
  const seconds = flashSeconds !== null ? flashSeconds % 60 : 0;

  return (
    <section
      ref={sectionRef}
      aria-label="Erbjudanden och rabattkuponger"
      className="relative overflow-hidden bg-[#f6f6f6] py-5 sm:py-8"
    >
      {/* ── Parallax Ambient Background Layer (moves slower than foreground) ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          transform: `translate3d(0, ${parallaxOffset.toFixed(1)}px, 0)`,
          willChange: "transform",
        }}
      >
        <div className="nw-aurora-orb absolute -top-24 left-[8%] h-64 w-64 rounded-full bg-[#fa6338]/[0.08] blur-3xl" />
        <div className="nw-aurora-orb absolute top-1/3 right-[6%] h-72 w-72 rounded-full bg-[#e5b963]/[0.11] blur-3xl [animation-delay:1.8s]" />
        <div className="nw-aurora-orb absolute -bottom-20 left-[42%] h-60 w-60 rounded-full bg-[#111111]/[0.05] blur-3xl [animation-delay:3.2s]" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto px-2.5 sm:px-6 lg:px-10">
        {/* ═══════════════════════════════════════════════════════════════
            1. FLASH SALE CAMPAIGN HEADER + COUNTDOWN + INTERACTIVE GAMES
            ═══════════════════════════════════════════════════════════════ */}
        <div className="relative overflow-hidden rounded-[10px] bg-gradient-to-r from-[#111111] via-[#1c1917] to-[#111111] border border-[#2b2620] px-4 py-4 sm:px-6 sm:py-5 text-white shadow-[0_12px_32px_rgba(17,17,17,0.14)] nw-coupon-shimmer nw-coupon-shimmer-slow">
          <SparkleStarField variant="gold" dense />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Left: Live Flash Sale Title + Countdown Timer */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 min-w-0">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#f6d379]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#fa6338] nw-flash-dot" />
                  <Zap className="h-3 w-3 text-[#fa6338]" fill="currentColor" />
                  <span>Flash Sale · Upp till 100 % rabatt</span>
                </div>
                <h2 className="mt-1.5 text-[18px] sm:text-[23px] font-black tracking-tight text-white leading-tight">
                  Exklusiva erbjudanden &amp; rabattkuponger
                </h2>
              </div>

              {/* Animated Countdown Timer */}
              <div className="inline-flex items-center gap-2 self-start sm:self-center rounded-[6px] bg-white/[0.07] border border-white/12 px-3 py-2 backdrop-blur-xs">
                <Clock className="h-3.5 w-3.5 text-[#f6d379] shrink-0" />
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-white/75 hidden sm:inline">
                  Slutar om
                </span>
                <div className="flex items-center gap-1 font-mono text-[13px] font-extrabold tabular-nums">
                  <span className="min-w-[28px] rounded-[3px] bg-white px-1.5 py-0.5 text-center text-[#111111]">
                    {pad2(hours)}
                  </span>
                  <span className="text-[#f6d379] font-black">:</span>
                  <span className="min-w-[28px] rounded-[3px] bg-white px-1.5 py-0.5 text-center text-[#111111]">
                    {pad2(minutes)}
                  </span>
                  <span className="text-[#f6d379] font-black">:</span>
                  <span
                    key={seconds}
                    className="min-w-[28px] rounded-[3px] bg-[#fa6338] px-1.5 py-0.5 text-center text-white nw-countdown-tick"
                  >
                    {pad2(seconds)}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Spin-to-Win & Scratch & Win Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openPromoModal("spin")}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-gradient-to-r from-[#e5b963] to-[#f6d379] px-3.5 py-2 text-[11.5px] font-extrabold uppercase tracking-wider text-[#111111] shadow-[0_4px_14px_rgba(229,185,99,0.28)] hover:brightness-105 transition-all cursor-pointer shein-tap"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Snurra &amp; vinn</span>
              </button>

              <button
                type="button"
                onClick={() => openPromoModal("scratch")}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-white/12 border border-white/25 hover:bg-white/20 px-3.5 py-2 text-[11.5px] font-bold uppercase tracking-wider text-white transition-all cursor-pointer shein-tap"
              >
                <Gift className="h-3.5 w-3.5 text-[#f6d379]" />
                <span>Skrapa &amp; vinn</span>
              </button>
            </div>
          </div>

          {/* Tier Filter Pills */}
          <div className="relative z-10 mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between gap-3 flex-wrap">
            <div
              role="tablist"
              aria-label="Filtrera rabattprocent"
              className="flex items-center gap-1.5 overflow-x-auto scrollbar-none"
            >
              {FILTER_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-bold transition-all cursor-pointer shein-tap ${
                      selected
                        ? "bg-white text-[#111111] shadow-xs"
                        : "bg-white/8 text-white/80 hover:bg-white/15 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {appliedCoupon && (
              <Link
                href="/cart"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#007d49]/25 border border-[#34d399]/40 px-3 py-1 text-[11px] font-bold text-[#a7f3d0] hover:bg-[#007d49]/35 transition-colors"
              >
                <Check className="h-3 w-3" />
                <span>
                  Aktiv kupong: {appliedCoupon.discountPercent} % ({appliedCoupon.code})
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            2. VARIED ANIMATED COUPON CARDS GRID (6 distinct styles + stars)
            ═══════════════════════════════════════════════════════════════ */}
        <div
          key={activeTab}
          className="mt-3.5 sm:mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5"
        >
          {visibleOffers.map((offer, idx) => {
            const theme = ARCHETYPE_STYLES[offer.archetype];
            const isClaiming = claimingId === offer.id;
            const claimedCode =
              claimedMap[offer.id] ??
              (appliedCoupon?.discountPercent === offer.percent &&
              appliedCoupon.campaignLabel?.includes(offer.kicker)
                ? appliedCoupon.code
                : null);

            return (
              <div
                key={offer.id}
                style={{ animationDelay: `${Math.min(idx * 45, 240)}ms` }}
                className={`nw-offer-card nw-coupon-shimmer ${theme.shimmerMod} ${
                  idx % 3 === 0 ? "nw-card-levitate" : ""
                } group relative flex flex-col justify-between rounded-[10px] border p-3 sm:p-3.5 shadow-[0_6px_20px_rgba(17,17,17,0.08)] shein-promo-slide-in ${
                  theme.shell
                }`}
              >
                {/* Ambient glowing light orb */}
                <div
                  aria-hidden="true"
                  className={`nw-aurora-orb pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full blur-2xl ${theme.orb}`}
                />

                {/* Illuminated glittering stars moving smoothly up & down */}
                <SparkleStarField variant={offer.starVariant} />

                {/* Perforated ticket notches left & right */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -left-[7px] top-[58%] h-3.5 w-3.5 rounded-full ${theme.notchBg}`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-[7px] top-[58%] h-3.5 w-3.5 rounded-full ${theme.notchBg}`}
                />

                {/* Top section: Kicker + Big Animated Percentage (ONLY %, NEVER kr) */}
                <div className="relative z-10">
                  <span
                    className={`inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.1em] leading-none ${theme.kicker}`}
                  >
                    <Sparkles className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{offer.kicker}</span>
                  </span>

                  <div
                    className={`mt-2.5 flex items-baseline gap-1 ${theme.percentAnim}`}
                  >
                    <span
                      className={`font-black leading-none tracking-[-0.04em] ${
                        offer.percent === 100
                          ? "text-[34px] sm:text-[38px]"
                          : "text-[38px] sm:text-[42px]"
                      } ${theme.percentText}`}
                    >
                      {offer.percent}%
                    </span>
                    <span
                      className={`text-[11px] sm:text-[12px] font-extrabold uppercase tracking-[0.12em] ${theme.rabattLabel}`}
                    >
                      RABATT
                    </span>
                  </div>

                  <p
                    className={`mt-1.5 text-[12px] font-bold leading-snug line-clamp-1 ${theme.titleText}`}
                  >
                    {offer.title}
                  </p>
                  <p
                    className={`mt-0.5 text-[10.5px] leading-snug line-clamp-2 ${theme.subText}`}
                  >
                    {offer.subtitle}
                  </p>
                </div>

                {/* Perforated dashed divider + Action Button */}
                <div
                  className={`relative z-10 mt-3 pt-2.5 border-t border-dashed ${theme.divider}`}
                >
                  {claimedCode ? (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(offer.id, claimedCode)}
                        className="w-full flex items-center justify-between gap-1 rounded-[5px] bg-white/95 px-2 py-1.5 text-[10.5px] font-mono font-bold text-[#111111] hover:bg-white transition-colors cursor-pointer shein-tap"
                        title="Kopiera rabattkod"
                      >
                        <span className="truncate">{claimedCode}</span>
                        {copiedId === offer.id ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#007d49]" />
                        ) : (
                          <Copy className="h-3 w-3 shrink-0 text-[#555555]" />
                        )}
                      </button>
                      <Link
                        href={offer.offerUrl}
                        className="flex w-full items-center justify-center gap-1 rounded-[5px] bg-[#007d49] hover:bg-[#00663b] px-2 py-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-white transition-colors shein-tap"
                      >
                        <span>Shoppa nu</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isClaiming}
                      onClick={() => void handleClaimOffer(offer)}
                      className={`w-full h-[34px] rounded-[5px] text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.09em] transition-all cursor-pointer shein-tap inline-flex items-center justify-center gap-1.5 disabled:opacity-70 ${theme.cta}`}
                    >
                      {isClaiming ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Aktiverar…</span>
                        </>
                      ) : (
                        <>
                          <Tag className="h-3 w-3" />
                          <span>Aktivera {offer.percent} %</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            3. RECOMMENDED PRODUCTS WITH ANIMATED PRICE DROPS
            ═══════════════════════════════════════════════════════════════ */}
        {!compact && recommendedDrops.length > 0 && (
          <div className="mt-4 rounded-[10px] bg-white border border-[#ececec] p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#fff3ef] text-[#fa6338]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-[13px] sm:text-[15px] font-extrabold text-[#111111] truncate">
                  Rekommenderade produkter till dina erbjudanden
                </h3>
              </div>
              <Link
                href="/products?sale=true"
                className="inline-flex items-center gap-1 shrink-0 text-[11.5px] font-bold text-[#111111] hover:text-[#fa6338] transition-colors"
              >
                <span>Visa alla</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
              {recommendedDrops.map((product) => {
                const imgUrl = product.images?.[0]?.url;
                const { hasDiscount, discountPercent } =
                  getProductPricing(product);

                return (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    className="group flex flex-col rounded-[6px] border border-[#f0f0f0] hover:border-[#222222] bg-white overflow-hidden transition-all duration-200"
                  >
                    <div className="relative aspect-[3/4] bg-[#f6f6f6] overflow-hidden">
                      {imgUrl && (
                        <Image
                          src={imgUrl}
                          alt={product.name}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 28vw, 15vw"
                          className="object-cover shein-img-zoom"
                        />
                      )}
                      {hasDiscount && discountPercent !== null && (
                        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-[3px] bg-[#111111]/90 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                          <span
                            aria-hidden="true"
                            className="text-[#fa6338] nw-price-drop-arrow leading-none"
                          >
                            ↓
                          </span>
                          -{discountPercent}%
                        </span>
                      )}
                    </div>

                    <div className="p-2">
                      <p className="text-[11.5px] font-medium text-[#222222] truncate group-hover:underline">
                        {product.name}
                      </p>
                      <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                        <span
                          className={`text-[13px] font-extrabold leading-none ${
                            hasDiscount ? "text-[#fa6338]" : "text-[#111111]"
                          }`}
                        >
                          {formatPrice(product.price)}
                        </span>
                        {hasDiscount && product.compare_price && (
                          <span className="text-[10.5px] text-[#999999] line-through leading-none">
                            {formatPrice(product.compare_price)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
