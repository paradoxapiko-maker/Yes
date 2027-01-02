"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import type { Product } from "@/types";
import { useLocale } from "@/store/localeStore";
import type { UIStrings } from "@/lib/i18n";

interface HeroCardItem {
  id: string;
  title: string;
  priceAmount: number;
  href: string;
  image: string | null;
  gradient: string;
}

interface HeroSlide {
  id: number;
  variant: "sale" | "trends";
  eyebrow: string;
  headline: string;
  cta: string;
  ctaHref: string;
  bgStyle: string;
  mobileBgImage: string | null;
  mobileOverlay: string;
  watermark?: string;
  cards: HeroCardItem[];
}

const FALLBACK_SALE_CARDS: HeroCardItem[] = [
  {
    id: "s1-1",
    title: "Noweste",
    priceAmount: 384,
    href: "/products",
    image: null,
    gradient: "linear-gradient(160deg, #fce7f3 0%, #fbcfe8 100%)",
  },
  {
    id: "s1-2",
    title: "Noweste",
    priceAmount: 419,
    href: "/category/klader",
    image: null,
    gradient: "linear-gradient(160deg, #ffedd5 0%, #fed7aa 100%)",
  },
  {
    id: "s1-3",
    title: "Noweste",
    priceAmount: 516,
    href: "/products?sort=new",
    image: null,
    gradient: "linear-gradient(160deg, #fef3c7 0%, #fde68a 100%)",
  },
];

const FALLBACK_TREND_CARDS: HeroCardItem[] = [
  {
    id: "s2-1",
    title: "Trend 1",
    priceAmount: 357,
    href: "/products",
    image: null,
    gradient: "linear-gradient(160deg, #f3f4f6 0%, #d1d5db 100%)",
  },
  {
    id: "s2-2",
    title: "Trend 2",
    priceAmount: 416,
    href: "/category/klader",
    image: null,
    gradient: "linear-gradient(160deg, #ede9fe 0%, #ddd6fe 100%)",
  },
  {
    id: "s2-3",
    title: "Trend 3",
    priceAmount: 448,
    href: "/products?sort=new",
    image: null,
    gradient: "linear-gradient(160deg, #f5f3ff 0%, #c4b5fd 100%)",
  },
  {
    id: "s2-4",
    title: "Trend 4",
    priceAmount: 557,
    href: "/products",
    image: null,
    gradient: "linear-gradient(160deg, #e5e7eb 0%, #9ca3af 100%)",
  },
];

function isRealImage(url: string | undefined): url is string {
  return Boolean(
    url && /^https?:\/\//i.test(url) && !url.includes("picsum.photos")
  );
}

function toHeroCard(product: Product, gradient: string): HeroCardItem {
  const image =
    product.images?.find((img) => isRealImage(img.url))?.url ??
    product.images?.[0]?.url ??
    null;

  return {
    id: product.id,
    title: product.name,
    priceAmount: product.price,
    href: `/products/${product.slug}`,
    image,
    gradient,
  };
}

function buildHeroSlides(products: Product[], t: UIStrings): HeroSlide[] {
  const withRealImages = products.filter((p) =>
    p.images?.some((img) => isRealImage(img.url))
  );
  const pool = withRealImages.length > 0 ? withRealImages : products;

  const saleCards: HeroCardItem[] =
    pool.length > 0
      ? Array.from({ length: Math.min(3, pool.length) }, (_, i) =>
          toHeroCard(
            pool[i % pool.length],
            FALLBACK_SALE_CARDS[i % FALLBACK_SALE_CARDS.length].gradient
          )
        )
      : FALLBACK_SALE_CARDS;

  const trendStart = pool.length >= 4 ? 3 : 0;
  const trendCards: HeroCardItem[] =
    pool.length > 0
      ? Array.from({ length: Math.min(4, pool.length) }, (_, i) =>
          toHeroCard(
            pool[(trendStart + i) % pool.length],
            FALLBACK_TREND_CARDS[i % FALLBACK_TREND_CARDS.length].gradient
          )
        )
      : FALLBACK_TREND_CARDS;

  const saleBgImage =
    saleCards.find((c) => c.image)?.image ??
    "https://picsum.photos/seed/nu75-hero-sale/900/600";
  const trendBgImage =
    trendCards.find((c) => c.image)?.image ??
    "https://picsum.photos/seed/nu75-hero-trends/900/600";

  return [
    {
      id: 1,
      variant: "sale",
      eyebrow: `CYBER SALE · ${t.specialOffers.toUpperCase()}`,
      headline: `${t.newIn.toUpperCase()}\n${t.bestSellers.toUpperCase()}`,
      cta: t.startShopping.toUpperCase(),
      ctaHref: "/products?featured=true",
      bgStyle: "linear-gradient(125deg, #ff6b7a 0%, #ff8a75 48%, #ffb199 100%)",
      mobileBgImage: saleBgImage,
      mobileOverlay:
        "linear-gradient(95deg, rgba(17,17,17,0.78) 0%, rgba(17,17,17,0.52) 52%, rgba(250,99,56,0.22) 100%)",
      cards: saleCards,
    },
    {
      id: 2,
      variant: "trends",
      eyebrow: t.trends,
      headline: `#${t.newIn} & ${t.featuredProducts}`,
      cta: t.explore.toUpperCase(),
      ctaHref: "/products?sort=new",
      bgStyle:
        "linear-gradient(105deg, #4c1d95 0%, #6d28d9 28%, #c4b5fd 65%, #ede9fe 100%)",
      mobileBgImage: trendBgImage,
      mobileOverlay:
        "linear-gradient(95deg, rgba(46,16,101,0.82) 0%, rgba(76,29,149,0.52) 55%, rgba(17,17,17,0.28) 100%)",
      watermark: t.trends,
      cards: trendCards,
    },
  ];
}

interface HeroProps {
  products?: Product[];
}

function useIsDesktopViewport(): boolean | null {
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return isDesktop;
}

/* ═══════════════════════════════════════════════════════════════════
   MOBILE-ONLY HERO CAROUSEL (< md)
   Full-bleed background images inspired by SHEIN.se mobile homepage.
   Does NOT affect desktop (md+).
   ═══════════════════════════════════════════════════════════════════ */
function MobileBackgroundHeroCarousel({
  slides,
  isActiveViewport,
}: {
  slides: HeroSlide[];
  isActiveViewport: boolean;
}) {
  const { formatPrice } = useLocale();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const go = useCallback(
    (next: number) => {
      setIdx((next + slides.length) % slides.length);
    },
    [slides.length]
  );

  useEffect(() => {
    if (!isActiveViewport || paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [isActiveViewport, paused, slides.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null || endX === null) return;
    const delta = endX - startX;
    if (Math.abs(delta) > 36) {
      if (delta < 0) go(idx + 1);
      else go(idx - 1);
    }
  };

  return (
    <section
      className="md:hidden relative -mt-[82px] w-full overflow-hidden bg-[#111111]"
      aria-label="Utvalda kampanjer"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* GPU-accelerated horizontal carousel track */}
      <div
        className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{ transform: `translate3d(-${idx * 100}%, 0, 0)` }}
      >
        {slides.map((slide, sIdx) => {
          const isSale = slide.variant === "sale";
          const miniCards = slide.cards.slice(0, 2);

          return (
            <div
              key={slide.id}
              className="relative w-full shrink-0 h-[288px] overflow-hidden select-none"
              style={{ background: slide.bgStyle }}
            >
              {/* Full-bleed background image (mobile-only SHEIN style) */}
              {slide.mobileBgImage && (
                <Image
                  src={slide.mobileBgImage}
                  alt={slide.headline.replace("\n", " ")}
                  fill
                  loading={sIdx === 0 ? "eager" : "lazy"}
                  fetchPriority={sIdx === 0 ? "high" : "auto"}
                  decoding="async"
                  sizes="100vw"
                  className={`object-cover object-center transition-transform duration-[900ms] ease-out ${
                    idx === sIdx ? "scale-100" : "scale-105"
                  }`}
                />
              )}

              {/* Editorial gradient scrim + top header readability vignette */}
              <div
                className="absolute inset-0"
                style={{ background: slide.mobileOverlay }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-[110px]"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.18) 55%, rgba(0,0,0,0) 100%)",
                }}
              />

              {/* Foreground content below the 82px transparent mobile header + category tabs */}
              <div className="relative z-10 h-full px-3.5 pt-[90px] pb-7 flex items-center justify-between gap-2.5">
                <div className="flex-1 min-w-0 flex flex-col items-start justify-center">
                  <span
                    className={`inline-block px-2 py-0.5 mb-1.5 text-[9px] font-extrabold uppercase tracking-[0.1em] rounded-[2px] ${
                      isSale
                        ? "bg-[#fa6338] text-white"
                        : "bg-white/20 text-white backdrop-blur-xs"
                    }`}
                  >
                    {slide.eyebrow}
                  </span>

                  <h1 className="text-white font-black text-[20px] leading-[1.08] tracking-tight mb-3 drop-shadow-[0_2px_6px_rgba(0,0,0,0.38)]">
                    {slide.headline.split("\n").map((line, i) => (
                      <span key={i} className="block">
                        {line}
                      </span>
                    ))}
                  </h1>

                  <Link
                    href={slide.ctaHref}
                    className="shein-tap inline-flex items-center gap-1.5 border border-white/95 bg-white/15 backdrop-blur-xs text-white text-[10.5px] font-extrabold uppercase tracking-[0.12em] px-3.5 py-1.5 rounded-[2px] shadow-[0_2px_10px_rgba(0,0,0,0.2)]"
                  >
                    <span>{slide.cta}</span>
                    <ArrowRight className="w-3 h-3" strokeWidth={2.5} />
                  </Link>
                </div>

                {/* SHEIN m.shein.se white-framed 3:4 product preview cards */}
                <div className="flex items-center gap-2 shrink-0">
                  {miniCards.map((card, cIdx) => (
                    <Link
                      key={`${slide.id}-m-${card.id}-${cIdx}`}
                      href={card.href}
                      title={card.title}
                      className="shein-tap relative w-[80px] aspect-[3/4] rounded-[4px] p-[3px] bg-white/95 shadow-[0_6px_16px_rgba(0,0,0,0.26)] overflow-hidden"
                    >
                      <div className="relative w-full h-full rounded-[2px] overflow-hidden bg-[#f5f5f5]">
                        {card.image ? (
                          <Image
                            src={card.image}
                            alt={card.title}
                            fill
                            loading="lazy"
                            decoding="async"
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <div
                            className="w-full h-full"
                            style={{ background: card.gradient }}
                          />
                        )}
                        <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 bg-white/92 text-[#111111] text-[10.5px] font-extrabold px-2 py-[1.5px] rounded-full whitespace-nowrap shadow-xs">
                          {formatPrice(card.priceAmount)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom pagination pill dots */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => go(i)}
            aria-label={`Slide ${i + 1}`}
            className="h-[4px] rounded-full transition-all duration-300 cursor-pointer"
            style={{
              width: i === idx ? "18px" : "5px",
              backgroundColor:
                i === idx ? "#ffffff" : "rgba(255,255,255,0.5)",
            }}
          />
        ))}
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   DESKTOP HERO CAROUSEL (md+) — Preserved SHEIN.se desktop layout
   ═══════════════════════════════════════════════════════════════════ */
function DesktopSheinHeroCarousel({
  slides,
  isActiveViewport,
}: {
  slides: HeroSlide[];
  isActiveViewport: boolean;
}) {
  const { formatPrice } = useLocale();
  const [idx, setIdx] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const go = useCallback(
    (next: number) => {
      if (animating) return;
      setAnimating(true);
      setTimeout(() => {
        setIdx((next + slides.length) % slides.length);
        setAnimating(false);
      }, 220);
    },
    [animating, slides.length]
  );

  useEffect(() => {
    if (!isActiveViewport || paused) return;
    timerRef.current = setTimeout(() => go(idx + 1), 6000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [idx, go, isActiveViewport, paused]);

  const slide = slides[idx] ?? slides[0];
  const isSale = slide.variant === "sale";

  return (
    <section
      className="hidden md:block max-w-[1440px] mx-auto px-6 lg:px-10 py-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="relative overflow-hidden min-h-[280px] lg:h-[340px] flex items-center rounded-[8px]"
        style={{ background: slide.bgStyle }}
      >
        {/* Decorative background circles & 4-point sparkles (Slide 1) */}
        {isSale && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-white/15 blur-xl" />
            <div className="absolute -bottom-20 left-1/3 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
            <svg
              className="absolute top-6 left-[42%] w-5 h-5 text-white/70"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
            <svg
              className="absolute bottom-8 left-[8%] w-3.5 h-3.5 text-white/60"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
          </div>
        )}

        {/* Subtle watermark (Slide 2) */}
        {slide.watermark && (
          <div className="pointer-events-none absolute inset-y-0 right-8 flex items-center select-none overflow-hidden">
            <span className="text-[150px] font-black italic tracking-tighter text-white/15 leading-none">
              {slide.watermark}
            </span>
          </div>
        )}

        {/* Asymmetric 2-column internal split (SHEIN.se .new-promotions-frame / .new-trends-frame) */}
        <div
          className={`relative z-10 w-full h-full px-14 lg:px-16 py-7 flex flex-row items-center gap-8 transition-opacity duration-200 ${
            animating ? "opacity-0" : "opacity-100"
          }`}
        >
          {/* Left column: Promo copy & CTA */}
          <div
            className={`flex flex-col justify-center shrink-0 ${
              isSale
                ? "w-[44%] items-center text-center"
                : "w-[27%] items-start text-left"
            }`}
          >
            <p
              className={`text-white/95 tracking-widest mb-1 ${
                isSale
                  ? "text-[11px] font-bold uppercase"
                  : "text-3xl font-black italic tracking-tight"
              }`}
            >
              {slide.eyebrow}
            </p>

            <h1
              className={`text-white font-black leading-[1.08] tracking-tight mb-4 ${
                isSale
                  ? "text-3xl lg:text-[36px] uppercase"
                  : "text-xl lg:text-[26px] font-bold"
              }`}
            >
              {slide.headline.split("\n").map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </h1>

            <Link
              href={slide.ctaHref}
              className="shein-tap inline-flex items-center justify-center text-white text-sm font-bold uppercase tracking-[0.14em] px-6 py-2 border-2 border-white bg-white/10 hover:bg-white/20 transition-colors rounded-[2px]"
            >
              {slide.cta}
            </Link>
          </div>

          {/* Right column: 3 or 4 real 3:4 portrait product cards framed like SHEIN.se */}
          <div
            className={`w-full flex items-center justify-center gap-5 ${
              isSale ? "w-[56%]" : "w-[73%]"
            }`}
          >
            {slide.cards.map((card, cardIdx) => (
              <Link
                key={`${slide.id}-${card.id}-${cardIdx}`}
                href={card.href}
                title={card.title}
                className="group relative flex-1 max-w-[172px] lg:max-w-[186px] aspect-[3/4] rounded-[3px] p-[6px] overflow-hidden hover:-translate-y-1 transition-transform duration-200 block"
                style={{
                  background:
                    "linear-gradient(0deg, rgba(133,90,255,0.07), rgba(133,90,255,0.07)), rgba(255,255,255,0.82)",
                }}
              >
                <div
                  className="relative w-full h-full rounded-[2px] overflow-hidden bg-[#f6f6f6]"
                  style={
                    card.image ? undefined : { background: card.gradient }
                  }
                >
                  {card.image ? (
                    <Image
                      src={card.image}
                      alt={card.title}
                      fill
                      loading={idx === 0 && cardIdx === 0 ? "eager" : "lazy"}
                      fetchPriority={idx === 0 && cardIdx === 0 ? "high" : "auto"}
                      decoding="async"
                      sizes="186px"
                      className="object-cover shein-img-zoom"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center px-2">
                      <span className="text-xs font-semibold text-[#222222] text-center line-clamp-2">
                        {card.title}
                      </span>
                    </div>
                  )}

                  {/* SHEIN frosted white pill price badge centered at bottom */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 min-h-[28px] max-w-[88%] bg-white/85 backdrop-blur-[2px] text-[#222222] rounded-full px-3 py-0.5 shadow-sm flex items-baseline justify-center whitespace-nowrap">
                    <span className="text-[14px] font-bold leading-none tracking-tight">
                      {formatPrice(card.priceAmount)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Prev / Next 36x36px circular buttons (SHEIN.se style) */}
        <button
          type="button"
          onClick={() => go(idx - 1)}
          aria-label="Föregående bild"
          className="flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/60 hover:bg-white hover:shadow-[0_0_8px_rgba(34,34,34,0.1)] items-center justify-center text-[#222222] transition-all cursor-pointer shein-tap"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => go(idx + 1)}
          aria-label="Nästa bild"
          className="flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/60 hover:bg-white hover:shadow-[0_0_8px_rgba(34,34,34,0.1)] items-center justify-center text-[#222222] transition-all cursor-pointer shein-tap"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Bottom pagination dots / active pill (SHEIN.se style) */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Slide ${i + 1}`}
              className="h-3 rounded-full transition-all duration-300 cursor-pointer"
              style={{
                width: i === idx ? "28px" : "10px",
                backgroundColor:
                  i === idx ? "#ffffff" : "rgba(255,255,255,0.55)",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Hero({ products = [] }: HeroProps) {
  const { t } = useLocale();
  const isDesktop = useIsDesktopViewport();
  const slides = useMemo(() => buildHeroSlides(products, t), [products, t]);

  return (
    <div className="bg-white">
      <MobileBackgroundHeroCarousel
        slides={slides}
        isActiveViewport={isDesktop === false}
      />
      <DesktopSheinHeroCarousel
        slides={slides}
        isActiveViewport={isDesktop === true}
      />
    </div>
  );
}
