"use client";

import { useRef, useState } from "react";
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
import type { Category, Product } from "@/types";
import {
  getSubcategoryLabels,
  pickProductImageForTile,
  SHEIN_CIRCLE_COUNTER_ROTATE,
  SHEIN_CIRCLE_SHAPE_STYLE,
} from "@/lib/categoryTiles";
import { EXTRA_MAIN_CATEGORIES } from "@/lib/extraCategories";

interface HierarchicalCategoriesViewProps {
  categories: Category[];
  products?: Product[];
}

const ICON_MAP: Record<string, LucideIcon> = {
  Laptop,
  Shirt,
  Home: HomeIcon,
  Dumbbell,
  Headphones,
  Watch,
  Armchair,
};

const QUICK_GROUPS: Array<{
  title: string;
  items: Array<{ label: string; href: string; seed: string; tag?: string }>;
}> = [
  {
    title: "Populärt just nu",
    items: [
      { label: "Nyheter", href: "/products?sort=new", seed: "shein-pop-new", tag: "NY" },
      { label: "Toppsäljare", href: "/products?featured=true", seed: "shein-pop-top", tag: "HOT" },
      { label: "Rea", href: "/products?sale=true", seed: "shein-pop-sale", tag: "REA" },
    ],
  },
];

function CircleFallback({ icon }: { icon: string | null }) {
  const Icon = (icon && ICON_MAP[icon]) || ShoppingBag;
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-[#f5f5f5]">
      <Icon className="h-6 w-6 text-[#666]" strokeWidth={1.5} aria-hidden="true" />
    </span>
  );
}

/*
 * Kategorisida i SHEIN-stil:
 * - Alla befintliga kategorier och underkategorier visas automatiskt direkt vid sidöppning
 * - Ingen "Visa alla"-knapp eller mellanliggande meny krävs
 * - Responsiv design: horisontell kategorirad på mobil, tvåspaltslayout med fast vänsterrail (256px) på dator
 */
export default function HierarchicalCategoriesView({
  categories,
  products = [],
}: HierarchicalCategoriesViewProps) {
  const [activeId, setActiveId] = useState<string>("all");
  const topNavRef = useRef<HTMLDivElement>(null);

  const scrollTopNav = (dir: -1 | 1) => {
    topNavRef.current?.scrollBy({ left: dir * 240, behavior: "smooth" });
  };

  if (categories.length === 0) {
    return (
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-[50px] py-16 text-center">
        <h1 className="text-base font-bold text-[#222] mb-2">Kategorier</h1>
        <p className="text-xs text-[#767676]">
          Inga kategorier är tillgängliga för tillfället.
        </p>
      </div>
    );
  }

  const allSections = [
    ...categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      href: `/category/${c.slug}`,
      hasImage: Boolean(c.image),
      icon: c.icon,
      subLabels: getSubcategoryLabels(c.slug),
    })),
    ...EXTRA_MAIN_CATEGORIES.filter(
      (extra) => !categories.some((c) => c.slug === extra.slug)
    ).map((extra) => ({
      id: extra.id,
      name: extra.name,
      slug: extra.slug,
      href: `/category/${extra.targetSlug}`,
      hasImage: true,
      icon: null as string | null,
      subLabels: extra.subcategories,
    })),
  ];

  const visibleSections =
    activeId === "all"
      ? allSections
      : allSections.filter((c) => c.id === activeId);

  const railItems = [
    { id: "all", name: "Visa alla" },
    ...allSections.map((c) => ({ id: c.id, name: c.name })),
  ];

  return (
    <div
      className="bg-white min-h-screen text-[#222]"
      style={{ fontFamily: "Muli, Arial, Helvetica, sans-serif" }}
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-[50px] pt-3 pb-20 md:pb-14">
        <h1 className="sr-only">Kategorier</h1>

        {/* Brödsmula (SHEIN: 13-14px, #767676 länkar, #222 aktiv) */}
        <nav
          aria-label="Brödsmula"
          className="flex items-center text-[12px] sm:text-[13px] leading-4 text-[#767676] mb-2.5"
        >
          <Link
            href="/"
            className="hover:text-[#222] hover:border-b hover:border-[#222] transition-colors"
          >
            Hem
          </Link>
          <span className="mx-2 text-[#999]" aria-hidden="true">
            /
          </span>
          <span className="text-[#222]">Kategorier</span>
        </nav>

        {/* Övre kategorinavigering i SHEIN-stil (mobil & dator) med "Visa alla" bredvid kategorierna */}
        <div
          role="tablist"
          aria-label="Kategorinavigering"
          className="relative flex items-center border-b border-[#ebebeb] bg-white mb-2"
        >
          <div
            ref={topNavRef}
            className="flex-1 flex items-center gap-5 sm:gap-6 overflow-x-auto scrollbar-none min-w-0 h-[40px]"
          >
            {railItems.map((item) => {
              const active = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(item.id)}
                  className={`relative shrink-0 h-full inline-flex items-center text-[13px] sm:text-[14px] whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "font-bold text-[#000000]"
                      : "font-normal text-[#666666] hover:text-[#000000]"
                  }`}
                >
                  {item.name}
                  {active && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#000000]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* SHEIN scrollpilar på dator */}
          <div className="hidden md:flex items-center gap-0.5 pl-3 bg-white shrink-0">
            <button
              type="button"
              onClick={() => scrollTopNav(-1)}
              aria-label="Scrolla kategorier vänster"
              className="w-7 h-7 flex items-center justify-center text-[#666666] hover:text-[#000000] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => scrollTopNav(1)}
              aria-label="Scrolla kategorier höger"
              className="w-7 h-7 flex items-center justify-center text-[#666666] hover:text-[#000000] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Tvåspaltslayout (SHEIN desktop) */}
        <div className="flex flex-col lg:flex-row items-start">
          {/* Vänster kategorirail (256px på desktop) */}
          <aside
            aria-label="Huvudkategorier"
            className="hidden lg:block w-[256px] shrink-0 border-r border-[#ebebeb] pr-4 py-4 sticky top-4"
          >
            <ul className="space-y-0.5">
              {railItems.map((item) => {
                const active = activeId === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      className={`w-full h-[38px] px-3 flex items-center justify-between text-left text-[13px] transition-colors cursor-pointer ${
                        active
                          ? "bg-[#ebebeb] text-[#222] font-bold"
                          : "text-[#222] hover:bg-[#f6f6f6]"
                      }`}
                    >
                      <span className="truncate">{item.name}</span>
                      <ChevronRight
                        className="w-4 h-4 shrink-0 text-[#222]/30"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Höger innehållsyta — visar samtliga kategorier automatiskt från start */}
          <div className="w-full flex-1 min-w-0 lg:pl-8 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-8">
              {/* Utvald grupp (visas i "Alla kategorier"-vyn) */}
              {activeId === "all" &&
                QUICK_GROUPS.map((group) => (
                  <section
                    key={group.title}
                    className="md:border-r md:border-[#ebebeb] md:pr-6 last:border-r-0"
                  >
                    <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase leading-[1.14] text-[#c44a01] mb-3.5">
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 16 16"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <rect x="1" y="1" width="3.5" height="3.5" rx="0.5" />
                        <rect x="6.25" y="1" width="3.5" height="3.5" rx="0.5" />
                        <rect x="11.5" y="1" width="3.5" height="3.5" rx="0.5" />
                        <rect x="1" y="6.25" width="3.5" height="3.5" rx="0.5" />
                        <rect x="6.25" y="6.25" width="3.5" height="3.5" rx="0.5" />
                        <rect x="11.5" y="6.25" width="3.5" height="3.5" rx="0.5" />
                        <rect x="1" y="11.5" width="3.5" height="3.5" rx="0.5" />
                        <rect x="6.25" y="11.5" width="3.5" height="3.5" rx="0.5" />
                        <rect x="11.5" y="11.5" width="3.5" height="3.5" rx="0.5" />
                      </svg>
                      {group.title}
                    </h2>

                    <ul className="grid grid-cols-3 gap-x-2 gap-y-3">
                      {group.items.map((item, itemIdx) => {
                        const imgUrl = pickProductImageForTile(
                          products,
                          [item.label],
                          itemIdx,
                          `https://picsum.photos/seed/${item.seed}/160/160`
                        );
                        return (
                          <li key={item.label}>
                            <Link
                              href={item.href}
                              className="group flex flex-col items-center py-1 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black rounded-sm"
                            >
                              <span
                                className="relative block w-16 h-16 sm:w-[76px] sm:h-[76px] overflow-hidden"
                                style={SHEIN_CIRCLE_SHAPE_STYLE}
                              >
                                <span
                                  className="absolute inset-0 block"
                                  style={SHEIN_CIRCLE_COUNTER_ROTATE}
                                >
                                  {imgUrl && (
                                    <Image
                                      src={imgUrl}
                                      alt=""
                                      fill
                                      sizes="(max-width: 640px) 64px, 76px"
                                      className="object-cover"
                                      unoptimized
                                    />
                                  )}
                                  {item.tag && (
                                    <span
                                      className="absolute bottom-0 inset-x-0 text-[9px] font-bold text-white text-center leading-[14px]"
                                      style={{
                                        background:
                                          "linear-gradient(91deg, #f54d3b 0.48%, #ff831e 100.48%)",
                                      }}
                                    >
                                      {item.tag}
                                    </span>
                                  )}
                                </span>
                              </span>
                              <span className="mt-2 text-xs text-black text-center font-normal leading-[1.35] line-clamp-2">
                                {item.label}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}

              {/* Huvudkategorier (databas + kompletterande huvudkategorier) */}
              {visibleSections.map((category, idx) => {
                const isFirstSingle = activeId !== "all" && idx === 0;

                return (
                  <section
                    key={category.id}
                    aria-labelledby={`cat-${category.id}`}
                    className={`${
                      activeId === "all"
                        ? "md:border-r md:border-[#ebebeb] md:pr-6 xl:[&:nth-child(3n)]:border-r-0"
                        : "col-span-full"
                    }`}
                  >
                    <h2
                      id={`cat-${category.id}`}
                      className="mb-3.5"
                    >
                      <Link
                        href={category.href}
                        className={`group inline-flex items-center gap-1 text-sm font-bold uppercase leading-[1.14] transition-colors hover:text-[#c44a01] ${
                          isFirstSingle ? "text-[#c44a01]" : "text-black"
                        }`}
                      >
                        <span>{category.name}</span>
                        <ChevronRight
                          className="h-4 w-4 text-[#999] transition-transform group-hover:translate-x-0.5 group-hover:text-[#c44a01]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </Link>
                    </h2>

                    <ul
                      className={`grid gap-x-2 gap-y-3 ${
                        activeId === "all"
                          ? "grid-cols-3"
                          : "grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7"
                      }`}
                    >
                      {category.subLabels.map((label, i) => {
                        const subImgUrl = pickProductImageForTile(
                          products,
                          [label, category.name, category.slug],
                          idx * 6 + i,
                          category.hasImage
                            ? `https://picsum.photos/seed/${category.slug}-${i}/160/160`
                            : null
                        );
                        return (
                          <li key={label}>
                            <Link
                              href={category.href}
                              className="group flex flex-col items-center py-1 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black rounded-sm"
                            >
                              <span
                                className="relative block w-16 h-16 sm:w-[76px] sm:h-[76px] overflow-hidden"
                                style={SHEIN_CIRCLE_SHAPE_STYLE}
                              >
                                <span
                                  className="absolute inset-0 block"
                                  style={SHEIN_CIRCLE_COUNTER_ROTATE}
                                >
                                  {subImgUrl ? (
                                    <Image
                                      src={subImgUrl}
                                      alt=""
                                      fill
                                      sizes="(max-width: 640px) 64px, 76px"
                                      className="object-cover"
                                      unoptimized
                                    />
                                  ) : (
                                    <CircleFallback icon={category.icon} />
                                  )}
                                </span>
                              </span>
                              <span className="mt-2 text-xs text-black text-center font-normal leading-[1.35] line-clamp-2">
                                {label}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
