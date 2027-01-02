"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Laptop,
  Shirt,
  Home as HomeIcon,
  Dumbbell,
  ShoppingBag,
  Headphones,
  Watch,
  Armchair,
  type LucideIcon,
} from "lucide-react";
import {
  SHEIN_CIRCLE_COUNTER_ROTATE,
  SHEIN_CIRCLE_SHAPE_STYLE,
  type CategoryTile,
} from "@/lib/categoryTiles";
import { useLocale } from "@/store/localeStore";

/* Ikonnamn som lagras i databasens kategori-fält mappas till lucide-ikoner */
const ICON_MAP: Record<string, LucideIcon> = {
  Laptop,
  Shirt,
  Home: HomeIcon,
  Dumbbell,
  Headphones,
  Watch,
  Armchair,
};

/*
 * Uppmätt från shein.se (desktop 1440px):
 * - 2 rader, kolumnvis flöde, 8 kolumner per vy (bredd = 100% / 8, inget gap)
 * - Form 108×108 px, organisk "blob": asymmetrisk border-radius roterad -16°,
 *   bilden motroteras +16° så att den står rakt. Bakgrund #F0EEEC.
 * - Etikett 16px (13px ≤1080px), vikt 400, #000, line-height 1.45rem,
 *   fast höjd 2.9rem (2 rader), margin-top 8px.
 * - Varje objekt har margin-top 16px. Spårets padding 6px 8px 16px.
 * - Pilar 36×36 px vita cirklar, 2px in från kanterna, alltid synliga
 *   (opacity .5 när inaktiva). Hover: #f6f6f6 + drop-shadow.
 */
const GRID_STYLE: CSSProperties = {
  gridAutoColumns: "calc(100% / var(--cols))",
};

const FONT_STACK: CSSProperties = {
  fontFamily: 'var(--font-shein-sans), "Muli", "Helvetica Neue", Helvetica, Arial, sans-serif',
};

interface ScrollState {
  canPrev: boolean;
  canNext: boolean;
}

const CircleItem = memo(function CircleItem({ tile }: { tile: CategoryTile }) {
  const { translateCategory } = useLocale();
  const FallbackIcon = (tile.icon && ICON_MAP[tile.icon]) || ShoppingBag;
  const label = translateCategory(tile.name);

  return (
    <Link
      href={tile.href}
      aria-label={label}
      className="flex flex-col items-center w-full max-w-[110px] mt-4 rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
    >
      <span
        className="relative block w-16 h-16 sm:w-[84px] sm:h-[84px] lg:w-[108px] lg:h-[108px] mx-auto overflow-hidden"
        style={SHEIN_CIRCLE_SHAPE_STYLE}
      >
        <span className="absolute inset-0 block" style={SHEIN_CIRCLE_COUNTER_ROTATE}>
          {tile.image ? (
            <Image
              src={tile.image}
              alt=""
              fill
              loading="lazy"
              decoding="async"
              sizes="(max-width: 640px) 64px, (max-width: 1024px) 84px, 108px"
              className="object-cover"
              draggable={false}
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center">
              <FallbackIcon
                className="h-7 w-7 text-[#999]"
                strokeWidth={1.4}
                aria-hidden="true"
              />
            </span>
          )}
        </span>
      </span>
      <span
        className="mt-2 w-full text-center font-normal text-black break-words line-clamp-2 text-[11px] leading-[1.45] h-[2.9em] sm:text-[13px] min-[1081px]:text-base min-[1081px]:leading-[1.45rem] min-[1081px]:h-[2.9rem]"
        style={FONT_STACK}
      >
        {label}
      </span>
    </Link>
  );
});

function ArrowButton({
  direction,
  enabled,
  onClick,
}: {
  direction: "prev" | "next";
  enabled: boolean;
  onClick: () => void;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!enabled}
      aria-label={direction === "prev" ? "Föregående kategorier" : "Nästa kategorier"}
      className={`hidden md:flex absolute top-1/2 -mt-[18px] z-10 w-9 h-9 items-center justify-center rounded-full bg-white text-[#222] transition-colors ${
        direction === "prev" ? "left-[2px]" : "right-[2px]"
      } ${
        enabled
          ? "cursor-pointer hover:bg-[#f6f6f6] hover:drop-shadow-[1px_1px_3px_rgba(0,0,0,0.14)]"
          : "opacity-50 cursor-not-allowed"
      }`}
    >
      <Icon className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
    </button>
  );
}

/*
 * SHEIN-kategoricirklar: två rader som flödar kolumnvis och bläddras en
 * hel vy i taget med pilarna (desktop) eller sveps (mobil).
 */
export default function CategoryCircles({ tiles }: { tiles: CategoryTile[] }) {
  const scrollerRef = useRef<HTMLUListElement>(null);
  const [scroll, setScroll] = useState<ScrollState>({
    canPrev: false,
    canNext: false,
  });

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setScroll({
      canPrev: el.scrollLeft > 1,
      canNext: el.scrollLeft < max - 1,
    });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update, tiles.length]);

  const scrollPage = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="relative bg-[#f6f6f6] pt-[6px] pb-4 px-2">
      <ul
        ref={scrollerRef}
        style={GRID_STYLE}
        className="grid grid-rows-2 grid-flow-col [--cols:4] sm:[--cols:6] md:[--cols:7] min-[1081px]:[--cols:8] overflow-x-auto overscroll-x-contain snap-x snap-mandatory scrollbar-none"
      >
        {tiles.map((tile) => (
          <li key={tile.key} className="flex justify-center snap-start min-w-0">
            <CircleItem tile={tile} />
          </li>
        ))}
      </ul>

      <ArrowButton direction="prev" enabled={scroll.canPrev} onClick={() => scrollPage(-1)} />
      <ArrowButton direction="next" enabled={scroll.canNext} onClick={() => scrollPage(1)} />
    </div>
  );
}
