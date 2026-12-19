"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/types";

interface HeroCardItem {
  id: string;
  title: string;
  price: string;
  currency: string;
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
  watermark?: string;
  cards: HeroCardItem[];
}

const FALLBACK_SALE_CARDS: HeroCardItem[] = [
  {
    id: "s1-1",
    title: "Utvald stil",
    price: "384",
    currency: "kr",
    href: "/products",
    image: null,
    gradient: "linear-gradient(160deg, #fce7f3 0%, #fbcfe8 100%)",
  },
  {
    id: "s1-2",
    title: "Nyhet",
    price: "419",
    currency: "kr",
    href: "/category/klader",
    image: null,
    gradient: "linear-gradient(160deg, #ffedd5 0%, #fed7aa 100%)",
  },
  {
    id: "s1-3",
    title: "Populär",
    price: "516",
    currency: "kr",
    href: "/products?sort=new",
    image: null,
    gradient: "linear-gradient(160deg, #fef3c7 0%, #fde68a 100%)",
  },
];

const FALLBACK_TREND_CARDS: HeroCardItem[] = [
  {
    id: "s2-1",
    title: "Trend 1",
    price: "357",
    currency: "kr",
    href: "/products",
    image: null,
    gradient: "linear-gradient(160deg, #f3f4f6 0%, #d1d5db 100%)",
  },
  {
    id: "s2-2",
    title: "Trend 2",
    price: "416",
    currency: "kr",
    href: "/category/klader",
    image: null,
    gradient: "linear-gradient(160deg, #ede9fe 0%, #ddd6fe 100%)",
  },
  {
    id: "s2-3",
    title: "Trend 3",
    price: "448",
    currency: "kr",
    href: "/products?sort=new",
    image: null,
    gradient: "linear-gradient(160deg, #f5f3ff 0%, #c4b5fd 100%)",
  },
  {
    id: "s2-4",
    title: "Trend 4",
    price: "557",
    currency: "kr",
    href: "/products",
    image: null,
    gradient: "linear-gradient(160deg, #e5e7eb 0%, #9ca3af 100%)",
  },
];

function isRealImage(url: string | undefined): url is string {
  return Boolean(url && /^https?:\/\//i.test(url) && !url.includes("picsum.photos"));
}

function toHeroCard(product: Product, gradient: string): HeroCardItem {
  const image =
    product.images?.find((img) => isRealImage(img.url))?.url ??
    product.images?.[0]?.url ??
    null;

  return {
    id: product.id,
    title: product.name,
    price: String(product.price),
    currency: "kr",
    href: `/products/${product.slug}`,
    image,
    gradient,
  };
}

function buildHeroSlides(products: Product[]): HeroSlide[] {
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

  return [
    {
      id: 1,
      variant: "sale",
      eyebrow: "CYBER SALE · BEGRÄNSAT ERBJUDANDE",
      headline: "HETASTE NYHETERNA\nI BUTIKEN NU",
      cta: "SHOPPA NU",
      ctaHref: "/products?featured=true",
      bgStyle: "linear-gradient(125deg, #ff6b7a 0%, #ff8a75 48%, #ffb199 100%)",
      cards: saleCards,
    },
    {
      id: 2,
      variant: "trends",
      eyebrow: "Trends",
      headline: "#Nyheter & Favoriter",
      cta: "UTFORSKA",
      ctaHref: "/products?sort=new",
      bgStyle:
        "linear-gradient(105deg, #4c1d95 0%, #6d28d9 28%, #c4b5fd 65%, #ede9fe 100%)",
      watermark: "Trends",
      cards: trendCards,
    },
  ];
}

interface HeroProps {
  products?: Product[];
}

function SheinHeroCarousel({ products = [] }: HeroProps) {
  const slides = useMemo(() => buildHeroSlides(products), [products]);
  const [idx, setIdx] = useState(0);
  const [animating, setAnimating] = useState(false);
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
    timerRef.current = setTimeout(() => go(idx + 1), 6000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [idx, go]);

  const slide = slides[idx] ?? slides[0];
  const isSale = slide.variant === "sale";

  return (
    <section className="max-w-[1440px] mx-auto px-0 sm:px-6 lg:px-10 py-0 sm:py-3">
      <div
        className="relative overflow-hidden min-h-[220px] sm:min-h-[280px] lg:h-[340px] flex items-center sm:rounded-[8px]"
        style={{ background: slide.bgStyle }}
      >
        {/* Decorative background circles & 4-point sparkles (Slide 1) */}
        {isSale && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-white/15 blur-xl" />
            <div className="absolute -bottom-20 left-1/3 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
            <svg
              className="hidden sm:block absolute top-6 left-[42%] w-5 h-5 text-white/70"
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
            <span className="text-[110px] sm:text-[150px] font-black italic tracking-tighter text-white/15 leading-none">
              {slide.watermark}
            </span>
          </div>
        )}

        {/* Asymmetric 2-column internal split (SHEIN.se .new-promotions-frame / .new-trends-frame) */}
        <div
          className={`relative z-10 w-full h-full px-4 sm:px-14 lg:px-16 pt-5 pb-9 sm:py-7 flex flex-col md:flex-row items-center gap-4 sm:gap-8 transition-opacity duration-200 ${
            animating ? "opacity-0" : "opacity-100"
          }`}
        >
          {/* Left column: Promo copy & CTA */}
          <div
            className={`flex flex-col justify-center shrink-0 ${
              isSale
                ? "w-full md:w-[44%] items-center text-center"
                : "w-full md:w-[27%] items-center md:items-start text-center md:text-left"
            }`}
          >
            <p
              className={`text-white/95 tracking-widest mb-1 ${
                isSale
                  ? "text-[10px] sm:text-[11px] font-bold uppercase"
                  : "text-xl sm:text-3xl font-black italic tracking-tight"
              }`}
            >
              {slide.eyebrow}
            </p>

            <h1
              className={`text-white font-black leading-[1.08] tracking-tight mb-3 sm:mb-4 ${
                isSale
                  ? "text-xl sm:text-3xl lg:text-[36px] uppercase"
                  : "text-base sm:text-xl lg:text-[26px] font-bold"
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
              className="inline-flex items-center justify-center text-white text-[11px] sm:text-sm font-bold uppercase tracking-[0.14em] px-5 sm:px-6 py-1.5 sm:py-2 border-2 border-white bg-white/10 hover:bg-white/20 transition-colors rounded-[2px]"
            >
              {slide.cta}
            </Link>
          </div>

          {/* Right column: 3 or 4 real 3:4 portrait product cards framed like SHEIN.se */}
          <div
            className={`w-full flex items-center justify-center gap-2.5 sm:gap-5 ${
              isSale ? "md:w-[56%]" : "md:w-[73%]"
            }`}
          >
            {slide.cards.map((card, cardIdx) => (
              <Link
                key={`${slide.id}-${card.id}-${cardIdx}`}
                href={card.href}
                title={card.title}
                className={`group relative flex-1 max-w-[108px] sm:max-w-[172px] lg:max-w-[186px] aspect-[3/4] rounded-[3px] p-[4px] sm:p-[6px] overflow-hidden hover:-translate-y-1 transition-transform duration-200 ${
                  cardIdx >= 3 ? "hidden sm:block" : "block"
                }`}
                style={{
                  background:
                    "linear-gradient(0deg, rgba(133,90,255,0.07), rgba(133,90,255,0.07)), rgba(255,255,255,0.82)",
                }}
              >
                <div
                  className="relative w-full h-full rounded-[2px] overflow-hidden bg-[#f6f6f6]"
                  style={card.image ? undefined : { background: card.gradient }}
                >
                  {card.image ? (
                    <Image
                      src={card.image}
                      alt={card.title}
                      fill
                      sizes="(max-width: 640px) 108px, 186px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center px-2">
                      <span className="text-[10px] sm:text-xs font-semibold text-[#222222] text-center line-clamp-2">
                        {card.title}
                      </span>
                    </div>
                  )}

                  {/* SHEIN frosted white pill price badge centered at bottom */}
                  <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 min-h-[22px] sm:min-h-[28px] max-w-[88%] bg-white/85 backdrop-blur-[2px] text-[#222222] rounded-full px-2.5 sm:px-3 py-0.5 shadow-sm flex items-baseline justify-center whitespace-nowrap">
                    <span className="text-[11px] sm:text-[15px] font-bold leading-none tracking-tight">
                      {card.price}
                    </span>
                    <span className="text-[9px] sm:text-[11px] font-bold leading-none ml-[1px]">
                      {card.currency}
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
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/60 hover:bg-white hover:shadow-[0_0_8px_rgba(34,34,34,0.1)] items-center justify-center text-[#222222] transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => go(idx + 1)}
          aria-label="Nästa bild"
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/60 hover:bg-white hover:shadow-[0_0_8px_rgba(34,34,34,0.1)] items-center justify-center text-[#222222] transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Bottom pagination dots / active pill (SHEIN.se style) */}
        <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Slide ${i + 1}`}
              className="h-2 sm:h-3 rounded-full transition-all duration-300 cursor-pointer"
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
  return (
    <div className="bg-white">
      <SheinHeroCarousel products={products} />
    </div>
  );
}
