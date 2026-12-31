"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  LayoutGrid,
  Package,
  X,
} from "lucide-react";
import { UserAccountIcon } from "@/components/ui/CustomIcons";
import {
  MOBILE_CATEGORY_TREE,
  type CategoryThumbnailsPayload,
  type MobileCategoryNode,
} from "@/lib/mobileCategoryTree";
import CategoryCircleImage, {
  getCachedCategoryThumbnails,
  loadCategoryThumbnails,
} from "@/components/ui/CategoryCircleImage";
import MobileSheinCategoryFooter from "@/components/layout/MobileSheinCategoryFooter";
import { useLocale } from "@/store/localeStore";
import type { Category } from "@/types";

interface MobileCategoryDrawerProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  pathname: string;
  onAccountClick: () => void;
}

const DRAWER_CHANNELS = [
  { id: "all", label: "Alla" },
  ...MOBILE_CATEGORY_TREE.map((node) => ({ id: node.slug, label: node.name })),
];

/**
 * Full-height left slide-out Category Drawer modeled directly on SHEIN.com (m.shein.se).
 * Mobile-only (`md:hidden`) — never affects desktop.
 * - Top channel tabs matching SHEIN's mobile drawer (`Alla`, `Kvinnor`, `Män`, `Skor`, ...).
 * - Under `Alla`: clean vertical list with circular photo thumbnails & right chevrons;
 *   tapping a category with subcategories drills smoothly into its subcategory view.
 * - Under any channel tab: direct `"Visa alla"` + 3-column squircle subcategory grid with real product thumbnails.
 * - Pinned 4-icon bottom utility bar (`Hem`, `Sparat`, `Ordrar`, `Konto`) + floating black × close button.
 */
export default function MobileCategoryDrawer({
  open,
  onClose,
  categories,
  pathname,
  onAccountClick,
}: MobileCategoryDrawerProps) {
  const { t, translateCategory } = useLocale();
  const [channel, setChannel] = useState<string>("all");
  const [drilledNodeId, setDrilledNodeId] = useState<string | null>(null);
  const [thumbnails, setThumbnails] =
    useState<CategoryThumbnailsPayload | null>(() =>
      getCachedCategoryThumbnails()
    );

  useEffect(() => {
    if (!open) return;
    let active = true;
    loadCategoryThumbnails().then((data) => {
      if (active && data) setThumbnails(data);
    });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const dbImageBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      if (c.image && !c.image.includes("picsum.photos")) {
        map.set(c.slug, c.image);
      }
    }
    return map;
  }, [categories]);

  const activeNode: MobileCategoryNode | null = useMemo(() => {
    if (channel !== "all") {
      return MOBILE_CATEGORY_TREE.find((n) => n.slug === channel) ?? null;
    }
    if (drilledNodeId) {
      return MOBILE_CATEGORY_TREE.find((n) => n.id === drilledNodeId) ?? null;
    }
    return null;
  }, [channel, drilledNodeId]);

  if (!open) return null;

  return (
    <div
      className="md:hidden fixed inset-0 z-[80] flex"
      role="dialog"
      aria-modal="true"
      aria-label="Kategorimeny"
    >
      {/* Dimmed backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="shein-backdrop-enter fixed inset-0 bg-black/45"
      />

      {/* Left Slide-Out Drawer Panel (~82vw, max 330px) */}
      <aside className="shein-drawer-left relative z-10 w-[82vw] max-w-[330px] h-dvh bg-white flex flex-col shadow-[6px_0_28px_rgba(0,0,0,0.22)]">
        {/* Top Channel Tabs (SHEIN m.shein.se drawer header) */}
        <div
          role="tablist"
          aria-label="Kategorikanaler"
          className="h-[46px] px-3 border-b border-[#ebebeb] flex items-center gap-4 overflow-x-auto scrollbar-none shrink-0 bg-white"
        >
          {DRAWER_CHANNELS.map((tab) => {
            const active = channel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setChannel(tab.id);
                  setDrilledNodeId(null);
                }}
                className={`relative h-full flex items-center text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "font-bold text-[#000000]"
                    : "font-normal text-[#666666]"
                }`}
              >
                {tab.id === "all" ? t.viewAll.split(" ")[0] : translateCategory(tab.label)}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#000000] rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content: Top-Level Category List OR Drill-Down Subcategories View + SHEIN Drawer Footer */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {!activeNode ? (
            <div className="py-1">
              {/* SHEIN-style Vertical Category Rows with Circular Thumbnails & Right Chevrons */}
              {MOBILE_CATEGORY_TREE.map((node) => {
                const hasMultipleSubs = node.subcategories.length > 1;
                const active = pathname === node.href;
                const dbFallback = dbImageBySlug.get(node.slug);
                const urls = [
                  ...(thumbnails?.main[node.slug] ?? []),
                  ...(dbFallback ? [dbFallback] : []),
                ];

                if (hasMultipleSubs) {
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setDrilledNodeId(node.id)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left active:bg-[#f6f6f6] transition-colors cursor-pointer ${
                        active ? "bg-[#fafafa]" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="relative w-[46px] h-[46px] rounded-full overflow-hidden bg-[#f2f1ef] shrink-0 flex items-center justify-center border border-[#eceae6]">
                          <CategoryCircleImage
                            urls={urls}
                            alt={translateCategory(node.name)}
                            slug={node.slug}
                            sizes="46px"
                            fallback={
                              <LayoutGrid className="w-4 h-4 text-[#888888]" />
                            }
                          />
                        </div>
                        <span
                          className={`text-[14px] truncate ${
                            active
                              ? "font-bold text-[#000000]"
                              : "font-normal text-[#222222]"
                          }`}
                        >
                          {translateCategory(node.name)}
                        </span>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 text-[#999999] shrink-0"
                        strokeWidth={1.6}
                      />
                    </button>
                  );
                }

                return (
                  <Link
                    key={node.id}
                    href={node.href}
                    onClick={onClose}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 active:bg-[#f6f6f6] transition-colors ${
                      active ? "bg-[#fafafa]" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative w-[46px] h-[46px] rounded-full overflow-hidden bg-[#f2f1ef] shrink-0 flex items-center justify-center border border-[#eceae6]">
                        <CategoryCircleImage
                          urls={urls}
                          alt={translateCategory(node.name)}
                          slug={node.slug}
                          sizes="46px"
                          fallback={
                            <LayoutGrid className="w-4 h-4 text-[#888888]" />
                          }
                        />
                      </div>
                      <span
                        className={`text-[14px] truncate ${
                          active
                            ? "font-bold text-[#000000]"
                            : "font-normal text-[#222222]"
                        }`}
                      >
                        {translateCategory(node.name)}
                      </span>
                    </div>
                    <ChevronRight
                      className="w-4 h-4 text-[#999999] shrink-0"
                      strokeWidth={1.6}
                    />
                  </Link>
                );
              })}
            </div>
          ) : (
            /* Subcategory Drill-Down / Channel View (SHEIN m.shein.se style) */
            <div className="p-3.5">
              {channel === "all" && (
                <button
                  type="button"
                  onClick={() => setDrilledNodeId(null)}
                  className="mb-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#666666] active:text-[#000000] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{t.allCategories}</span>
                </button>
              )}

              <div className="flex items-center justify-between mb-3.5">
                <span className="text-[12px] font-bold uppercase tracking-wide text-[#111111]">
                  {t.shopByCategory}
                </span>
                <Link
                  href={activeNode.href}
                  onClick={onClose}
                  className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#666666]"
                >
                  <span>{t.viewAll}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-x-2.5 gap-y-4">
                <Link
                  href={activeNode.href}
                  onClick={onClose}
                  className="flex flex-col items-center text-center shein-tap"
                >
                  <div className="w-[68px] h-[68px] rounded-full bg-[#f0eeec] flex items-center justify-center text-[#222222]">
                    <LayoutGrid className="w-6 h-6" strokeWidth={1.6} />
                  </div>
                  <span className="mt-1.5 text-[11px] font-semibold text-[#222222] leading-tight">
                    {t.viewAll}
                  </span>
                </Link>

                {activeNode.subcategories.map((sub) => {
                  const subDbFallback = dbImageBySlug.get(sub.matchSlug);
                  const urls = [
                    ...(thumbnails?.sub[sub.id] ??
                      thumbnails?.main[sub.matchSlug] ??
                      []),
                    ...(subDbFallback ? [subDbFallback] : []),
                  ];
                  return (
                    <Link
                      key={sub.id}
                      href={sub.href}
                      onClick={onClose}
                      className="flex flex-col items-center text-center shein-tap"
                    >
                      <div className="relative w-[68px] h-[68px] rounded-full overflow-hidden bg-[#f0eeec] border border-[#eceae6] flex items-center justify-center">
                        <CategoryCircleImage
                          urls={urls}
                          alt={translateCategory(sub.name)}
                          slug={sub.matchSlug}
                          sizes="68px"
                          fallback={
                            <LayoutGrid className="w-5 h-5 text-[#999999]" />
                          }
                        />
                      </div>
                      <span className="mt-1.5 text-[11px] text-[#333333] leading-tight line-clamp-2">
                        {translateCategory(sub.name)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* SHEIN.se Drawer Footer (längst ned inne i kategorimenyn, ovanför bottenraden) */}
          <MobileSheinCategoryFooter onLinkClick={onClose} />
        </div>

        {/* Pinned 4-Icon Utility Bar (SHEIN m.shein.se drawer footer) */}
        <div className="h-[54px] border-t border-[#ebebeb] bg-white grid grid-cols-4 shrink-0">
          <Link
            href="/"
            onClick={onClose}
            className="flex flex-col items-center justify-center gap-0.5 text-[#222222] active:bg-[#f6f6f6] shein-tap"
            aria-label={t.home}
          >
            <Home className="w-[19px] h-[19px]" strokeWidth={1.7} />
            <span className="text-[10px] font-medium leading-none">{t.home}</span>
          </Link>

          <Link
            href="/wishlist"
            onClick={onClose}
            className="flex flex-col items-center justify-center gap-0.5 text-[#222222] active:bg-[#f6f6f6] shein-tap"
            aria-label={t.wishlist}
          >
            <Heart className="w-[19px] h-[19px]" strokeWidth={1.7} />
            <span className="text-[10px] font-medium leading-none">{t.wishlist}</span>
          </Link>

          <Link
            href="/orders"
            onClick={onClose}
            className="flex flex-col items-center justify-center gap-0.5 text-[#222222] active:bg-[#f6f6f6] shein-tap"
            aria-label={t.orders}
          >
            <Package className="w-[19px] h-[19px]" strokeWidth={1.7} />
            <span className="text-[10px] font-medium leading-none">{t.orders}</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              onClose();
              onAccountClick();
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-[#222222] active:bg-[#f6f6f6] shein-tap cursor-pointer"
            aria-label={t.account}
          >
            <UserAccountIcon className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium leading-none">{t.account}</span>
          </button>
        </div>
      </aside>

      {/* SHEIN Floating Black Square Close Button (×) outside right edge of drawer */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Stäng kategorimeny"
        className="shein-backdrop-enter relative z-10 mt-3 ml-2.5 w-9 h-9 bg-[#111111]/90 text-white flex items-center justify-center rounded-[2px] shadow-md active:scale-95 transition-transform cursor-pointer shrink-0"
      >
        <X className="w-5 h-5" strokeWidth={2} />
      </button>
    </div>
  );
}
