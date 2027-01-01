"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Info,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { ShoppingBasketFavoriteIcon } from "@/components/ui/CustomIcons";
import { useCartStore, type CartProduct } from "@/store/cartStore";
import CouponCodeBox from "@/components/cart/CouponCodeBox";
import { useLocale } from "@/store/localeStore";
import type { Product } from "@/types";

export interface MobileCartProductDetails {
  color?: string;
  size?: string | null;
  comparePrice?: number | null;
  slug?: string;
  image?: string | null;
}

interface MobileSheinCartProps {
  items: CartProduct[];
  filteredItems: CartProduct[];
  productDetails: Record<string, MobileCartProductDetails>;
  availableColors: Array<{ name: string; count: number }>;
  activeSelectedColors: string[];
  recommendedProducts: Product[];
  selectedIds: string[];
  allVisibleSelected: boolean;
  someVisibleSelected: boolean;
  totalItems: number;
  subtotal: number;
  referenceTotal: number;
  totalSavings: number;
  shipping: number;
  orderTotal: number;
  shippingProgress: number;
  shippingRemaining: number;
  onToggleSelect: (itemId: string) => void;
  onToggleSelectAll: () => void;
  onDeleteSelected: () => void;
  onColorToggle: (color: string) => void;
  onClearFilters: () => void;
  onRemoveItem: (itemId: string) => void;
  onUpdateQuantity: (itemId: string, quantity: number) => void;
  onAddRecommended: (product: Product) => void;
}

const COLOR_DOT_MAP: Record<string, string> = {
  svart: "#1a1a1a",
  vit: "#ffffff",
  vitt: "#ffffff",
  grå: "#9ca3af",
  ljusgrå: "#d1d5db",
  mörkgrå: "#4b5563",
  blå: "#3b82f6",
  marinblå: "#1e3a5f",
  marin: "#1e3a5f",
  ljusblå: "#93c5fd",
  röd: "#ef4444",
  rosa: "#f9a8d4",
  lila: "#a855f7",
  grön: "#22c55e",
  gul: "#facc15",
  orange: "#fb923c",
  brun: "#92400e",
  beige: "#e5d3b3",
  khaki: "#c3b17d",
  mörkblå: "#1e3a8a",
  ljusbrun: "#b08860",
  silver: "#c0c0c0",
  guld: "#d4a017",
  black: "#1a1a1a",
  white: "#ffffff",
  gray: "#9ca3af",
  grey: "#9ca3af",
  blue: "#3b82f6",
  red: "#ef4444",
  pink: "#f9a8d4",
  purple: "#a855f7",
  green: "#22c55e",
  yellow: "#facc15",
  brown: "#92400e",
  navy: "#1e3a5f",
};

function getColorDot(color: string | null | undefined): string | null {
  if (!color) return null;
  return COLOR_DOT_MAP[color.trim().toLowerCase()] ?? null;
}

/* ── SHEIN.com Mobile Circular Checkbox ──────────────────────────────── */
function SheinCircleCheckbox({
  checked,
  onChange,
  ariaLabel,
  size = "md",
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-[18px] w-[18px]" : "h-[20px] w-[20px]";
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`flex ${dim} shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
        checked
          ? "border-[#222222] bg-[#222222] text-white"
          : "border-[#cccccc] bg-white"
      }`}
    >
      {checked && <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />}
    </button>
  );
}

/* ── SHEIN.com Mobile Quantity Popover (`1 v` -> listbox + Enter Qty) ── */
function SheinQtyDropdown({
  quantity,
  maxQuantity,
  onChange,
}: {
  quantity: number;
  maxQuantity: number;
  onChange: (qty: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [customQty, setCustomQty] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const safeMax = Math.max(1, Math.min(maxQuantity || 99, 40));
  const options = useMemo(
    () => Array.from({ length: Math.min(safeMax, 10) }, (_, i) => i + 1),
    [safeMax]
  );

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const applyCustom = () => {
    const parsed = parseInt(customQty, 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      onChange(Math.min(parsed, maxQuantity || parsed));
      setCustomQty("");
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Antal: ${quantity}`}
        aria-expanded={open}
        className="inline-flex h-[26px] min-w-[46px] items-center justify-between gap-1 rounded-[3px] border border-[#dcdcdc] bg-white px-2 text-[12px] font-bold text-[#222222] active:bg-[#f5f5f5] cursor-pointer"
      >
        <span>{quantity}</span>
        <ChevronDown className="h-3 w-3 text-[#666666]" strokeWidth={2} />
      </button>

      {open && (
        <div className="absolute right-0 top-[30px] z-40 w-[96px] rounded-[4px] border border-[#ebebeb] bg-white shadow-[0_6px_20px_rgba(0,0,0,0.12)] overflow-hidden">
          <div className="max-h-[176px] overflow-y-auto divide-y divide-[#f5f5f5]">
            {options.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  onChange(n);
                  setOpen(false);
                }}
                className={`flex h-[34px] w-full items-center justify-center text-[13px] cursor-pointer ${
                  n === quantity
                    ? "font-bold text-[#fa6338] bg-[#fff8f6]"
                    : "font-medium text-[#222222] active:bg-[#f5f5f5]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="border-t border-[#eeeeee] bg-[#fafafa] p-1.5">
            <input
              type="number"
              min={1}
              max={maxQuantity || 99}
              inputMode="numeric"
              value={customQty}
              onChange={(e) => setCustomQty(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyCustom();
                }
              }}
              onBlur={applyCustom}
              placeholder="Ange antal"
              className="h-[26px] w-full rounded-[2px] border border-[#e0e0e0] bg-white px-1.5 text-center text-[11px] text-[#222222] placeholder:text-[#999999] focus:border-[#222222] focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function MobileSheinCart({
  items,
  filteredItems,
  productDetails,
  availableColors,
  activeSelectedColors,
  recommendedProducts,
  selectedIds,
  allVisibleSelected,
  totalItems,
  subtotal,
  referenceTotal,
  totalSavings,
  shipping,
  orderTotal,
  shippingProgress,
  shippingRemaining,
  onToggleSelect,
  onToggleSelectAll,
  onColorToggle,
  onClearFilters,
  onRemoveItem,
  onUpdateQuantity,
  onAddRecommended,
}: MobileSheinCartProps) {
  const router = useRouter();
  const { appliedCoupon } = useCartStore();
  const couponEligible =
    Boolean(appliedCoupon) &&
    (!appliedCoupon!.minOrderSek || subtotal >= appliedCoupon!.minOrderSek);
  const couponDeduction =
    couponEligible && appliedCoupon
      ? Math.min(appliedCoupon.deductedSek || appliedCoupon.maxDeductionSek, subtotal)
      : 0;
  const { t, formatPrice } = useLocale();
  const [priceDetailsOpen, setPriceDetailsOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [manageSelectedIds, setManageSelectedIds] = useState<string[]>([]);
  const [quickFilter, setQuickFilter] = useState<"all" | "selected" | "lowStock">("all");
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const manageSelectedSet = useMemo(
    () => new Set(manageSelectedIds),
    [manageSelectedIds]
  );

  const lowStockCount = useMemo(
    () => items.filter((item) => item.stock > 0 && item.stock <= 10).length,
    [items]
  );

  // Apply mobile quick chip filter on top of existing color-filtered items
  const displayedItems = useMemo(() => {
    if (quickFilter === "selected") {
      return filteredItems.filter((item) => selectedIdSet.has(item.id));
    }
    if (quickFilter === "lowStock") {
      return filteredItems.filter((item) => item.stock > 0 && item.stock <= 10);
    }
    return filteredItems;
  }, [filteredItems, quickFilter, selectedIdSet]);

  const handleShareCart = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Min varukorg på Noweste",
          url: window.location.href,
        });
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      setShareToast("Länk kopierad");
      setTimeout(() => setShareToast(null), 2000);
    } catch {
      // Användaren avbröt delning
    }
  };

  const handleOpenManage = () => {
    setManageSelectedIds([]);
    setManageOpen(true);
  };

  const handleToggleManageItem = (id: string) => {
    setManageSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleManageAll = () => {
    if (manageSelectedIds.length === items.length) {
      setManageSelectedIds([]);
    } else {
      setManageSelectedIds(items.map((i) => i.id));
    }
  };

  const handleConfirmManageDelete = () => {
    manageSelectedIds.forEach((id) => onRemoveItem(id));
    setManageSelectedIds([]);
    setManageOpen(false);
  };

  const handleQuickAdd = (product: Product) => {
    onAddRecommended(product);
    setAddedToast(`${product.name} tillagd i varukorgen`);
    setTimeout(() => setAddedToast(null), 2000);
  };

  /* ── Tom varukorg i SHEIN-mobilvy ─────────────────────────────────── */
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#f6f6f6] pb-10">
        {/* SHEIN Mobil Header */}
        <header className="sticky top-0 z-40 flex h-[48px] items-center justify-between border-b border-[#efefef] bg-white px-3">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-[16px] font-extrabold text-[#222222] tracking-tight">
              {t.cart}
              <span className="ml-0.5 text-[11px] font-semibold text-[#666666] align-top">
                (0)
              </span>
            </h1>
          </div>
          <button
            type="button"
            onClick={() => router.back()}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center text-[#222222] cursor-pointer"
          >
            <X className="h-[20px] w-[20px]" strokeWidth={1.8} />
          </button>
        </header>

        {/* Tom varukorg-kort */}
        <div className="bg-white px-5 py-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center text-[#222222]">
            <ShoppingBasketFavoriteIcon className="h-11 w-11" />
          </div>
          <h2 className="text-[15px] font-extrabold uppercase tracking-wide text-[#222222]">
            {t.emptyCartTitle}
          </h2>
          <p className="mt-1.5 text-[12px] text-[#767676]">
            {t.emptyCartSub}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <Link
              href="/products"
              className="flex-1 max-w-[160px] h-[40px] inline-flex items-center justify-center border border-[#222222] bg-white text-[12px] font-bold uppercase tracking-wide text-[#222222] rounded-[2px]"
            >
              {t.continueShopping}
            </Link>
            <Link
              href="/auth/login"
              className="flex-1 max-w-[160px] h-[40px] inline-flex items-center justify-center bg-[#000000] text-[12px] font-bold uppercase tracking-wide text-white rounded-[2px]"
            >
              {t.signIn}
            </Link>
          </div>
        </div>

        {/* Rekommendationer även i tom varukorg precis som SHEIN */}
        {recommendedProducts.length > 0 && (
          <section className="mt-4 px-2.5">
            <div className="mb-3 flex items-center justify-center gap-2">
              <span className="h-1.5 w-1.5 rotate-45 bg-[#cccccc]" />
              <h3 className="text-[14px] font-extrabold text-[#222222]">
                {t.youMayAlsoLike}
              </h3>
              <span className="h-1.5 w-1.5 rotate-45 bg-[#cccccc]" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {recommendedProducts.slice(0, 6).map((product) => {
                const img = product.images?.[0]?.url ?? null;
                const hasDisc =
                  product.compare_price !== null &&
                  product.compare_price !== undefined &&
                  product.compare_price > product.price;
                return (
                  <div
                    key={product.id}
                    className="overflow-hidden rounded-[2px] bg-white"
                  >
                    <Link
                      href={`/products/${product.slug}`}
                      className="relative block aspect-[3/4] w-full bg-[#f4f4f4]"
                    >
                      {img ? (
                        <Image
                          src={img}
                          alt={product.name}
                          fill
                          sizes="50vw"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ShoppingBag className="h-6 w-6 text-[#cccccc]" />
                        </div>
                      )}
                    </Link>
                    <div className="p-2">
                      <Link
                        href={`/products/${product.slug}`}
                        className="block truncate text-[12px] text-[#222222]"
                      >
                        {product.name}
                      </Link>
                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <div className="flex items-baseline gap-1 min-w-0">
                          <span
                            className={`text-[14px] font-extrabold leading-none ${
                              hasDisc ? "text-[#fa6338]" : "text-[#222222]"
                            }`}
                          >
                            {formatPrice(product.price)}
                          </span>
                          {hasDisc && (
                            <span className="text-[10px] text-[#959595] line-through">
                              {formatPrice(product.compare_price!)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          aria-label={t.addToCart}
                          className="flex h-[26px] w-[30px] shrink-0 items-center justify-center rounded-[4px] border border-[#e5e5e5] bg-[#f7f7f7] text-[#222222] active:bg-[#ebebeb] cursor-pointer"
                        >
                          <ShoppingBasketFavoriteIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-[92px]">
      {/* ═══════════════════════════════════════════════════════════════
          1. SHEIN MOBIL STICKY HEADER:
             [✓ Alla | Varukorg(N) 📍Sverige]        [Share] [Manage] [X]
          ═══════════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 flex h-[48px] items-center justify-between border-b border-[#efefef] bg-white px-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <SheinCircleCheckbox
              checked={allVisibleSelected}
              onChange={onToggleSelectAll}
              ariaLabel="Välj alla artiklar"
            />
            <button
              type="button"
              onClick={onToggleSelectAll}
              className="text-[13px] font-medium text-[#222222] cursor-pointer"
            >
              Alla
            </button>
          </div>

          <span className="h-3.5 w-[1px] bg-[#e0e0e0] shrink-0" />

          <div className="flex items-center gap-1.5 min-w-0">
            <h1 className="text-[15px] font-extrabold text-[#222222] leading-none truncate">
              {t.cart}
              <span className="ml-0.5 text-[11px] font-semibold text-[#555555] align-top">
                ({totalItems})
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleShareCart}
            aria-label="Dela varukorg"
            className="flex h-8 w-8 items-center justify-center text-[#222222] active:opacity-60 cursor-pointer"
          >
            <Share2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={handleOpenManage}
            aria-label="Hantera varukorg"
            className="flex h-8 w-8 items-center justify-center text-[#222222] active:opacity-60 cursor-pointer"
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Stäng varukorg"
            className="flex h-8 w-8 items-center justify-center text-[#222222] active:opacity-60 cursor-pointer"
          >
            <X className="h-[20px] w-[20px]" strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════════
          2. SHEIN TEAL-BORDERED TRADE SERVICE / FREE SHIPPING BANNER
          ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-white px-3 pt-2 pb-2.5">
        <div className="rounded-[4px] border border-[#00897b]/60 bg-[#f6fcfb] px-2.5 py-2">
          <div className="flex items-center gap-x-3 gap-y-1 overflow-x-auto scrollbar-none whitespace-nowrap text-[11px] font-semibold text-[#007b8d]">
            <span className="inline-flex items-center gap-1 shrink-0">
              <Check className="h-3 w-3 text-[#00897b]" strokeWidth={2.8} />
              {t.inclVat}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Check className="h-3 w-3 text-[#00897b]" strokeWidth={2.8} />
              {shipping === 0
                ? t.freeShippingIncluded
                : `${t.free} ${t.shipping}`}
            </span>
          </div>

          {shipping > 0 && (
            <div className="mt-2 border-t border-[#d8f0ec] pt-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#222222]">
                <span className="flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5 text-[#0096ad] shrink-0" />
                  <span>
                    +<strong className="font-bold text-[#fa6338]">{formatPrice(shippingRemaining)}</strong> →{" "}
                    <strong>{t.free} {t.shipping}</strong>
                  </span>
                </span>
                <Link
                  href="/products"
                  className="shrink-0 text-[11px] font-bold text-[#222222] underline"
                >
                  {t.explore} &gt;
                </Link>
              </div>
              <div className="mt-1 h-[4px] overflow-hidden rounded-full bg-[#e3f4f2]">
                <div
                  className="h-full rounded-full bg-[#0096ad] transition-all duration-300"
                  style={{ width: `${shippingProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* ═════════════════════════════════════════════════════════════
            3. SHEIN FILTER CHIPS ROW (Selected Items, Low Stock, Colors)
            ═════════════════════════════════════════════════════════════ */}
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto scrollbar-none">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setQuickFilter((f) => (f === "selected" ? "all" : "selected"))
              }
              className={`shrink-0 rounded-[4px] px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                quickFilter === "selected"
                  ? "bg-[#222222] text-white"
                  : "bg-[#f5f5f5] text-[#222222]"
              }`}
            >
              Valda artiklar ({selectedIds.length})
            </button>
          )}

          {lowStockCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setQuickFilter((f) => (f === "lowStock" ? "all" : "lowStock"))
              }
              className={`shrink-0 rounded-[4px] px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                quickFilter === "lowStock"
                  ? "bg-[#222222] text-white"
                  : "bg-[#f5f5f5] text-[#222222]"
              }`}
            >
              Få kvar ({lowStockCount})
            </button>
          )}

          {availableColors.map(({ name, count }) => {
            const isSelected = activeSelectedColors.includes(name);
            const dot = getColorDot(name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => onColorToggle(name)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#222222] text-white"
                    : "bg-[#f5f5f5] text-[#222222]"
                }`}
              >
                {dot && (
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: dot }}
                  />
                )}
                <span>
                  {name} ({count})
                </span>
              </button>
            );
          })}

          {(activeSelectedColors.length > 0 || quickFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                onClearFilters();
                setQuickFilter("all");
              }}
              className="shrink-0 px-2 py-1.5 text-[12px] font-semibold text-[#fa6338] cursor-pointer"
            >
              Rensa
            </button>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          4. SHEIN STORE GROUP CARD & ITEM ROWS
          ═══════════════════════════════════════════════════════════════ */}
      <section className="mx-2.5 mt-2.5 overflow-hidden rounded-[6px] bg-white">
        {/* Store Header: [✓] [Store] Noweste [✓ Fri frakt] */}
        <div className="flex items-center justify-between border-b border-[#f3f3f3] px-3 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <SheinCircleCheckbox
              checked={allVisibleSelected}
              onChange={onToggleSelectAll}
              ariaLabel="Välj alla artiklar från Noweste"
            />
            <Store
              className="h-[16px] w-[16px] text-[#222222] shrink-0"
              strokeWidth={1.9}
            />
            <span className="text-[14px] font-extrabold tracking-wide text-[#222222]">
              Noweste
            </span>
            {shipping === 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0096ad] px-2 py-0.5 text-[10px] font-bold text-white leading-none">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
                Fri frakt
              </span>
            )}
          </div>
          <span className="text-[11px] text-[#767676] shrink-0">
            {displayedItems.length}{" "}
            {displayedItems.length === 1 ? t.itemSingular : t.itemPlural}
          </span>
        </div>

        {/* Item Rows */}
        {displayedItems.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-[13px] text-[#666666]">
              {t.noMatchingFilters}
            </p>
            <button
              type="button"
              onClick={() => {
                onClearFilters();
                setQuickFilter("all");
              }}
              className="mt-2.5 text-[12px] font-bold text-[#222222] underline cursor-pointer"
            >
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#f3f3f3]">
            {displayedItems.map((item) => {
              const detail = productDetails[item.product_id];
              const color = item.color || detail?.color || null;
              const size = item.size || detail?.size || null;
              const image = item.image || detail?.image || null;
              const slug = detail?.slug;
              const isSelected = selectedIdSet.has(item.id);
              const colorDot = getColorDot(color);
              const variantLabel = [color, size].filter(Boolean).join(" / ");

              const hasDiscount =
                detail?.comparePrice !== undefined &&
                detail?.comparePrice !== null &&
                detail.comparePrice > item.price;
              const discountPct = hasDiscount
                ? Math.round(
                    ((detail!.comparePrice! - item.price) /
                      detail!.comparePrice!) *
                      100
                  )
                : null;
              const itemSavings = hasDiscount
                ? (detail!.comparePrice! - item.price) * item.quantity
                : 0;

              const thumbNode = (
                <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-[3px] bg-[#f4f4f4]">
                  {image ? (
                    <Image
                      src={image}
                      alt={item.name}
                      fill
                      sizes="92px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <ShoppingBag className="h-6 w-6 text-[#cccccc]" />
                    </div>
                  )}
                  {item.stock > 0 && item.stock <= 10 && (
                    <div className="absolute inset-x-0 bottom-0 bg-[#ee5d29] py-0.5 text-center text-[10px] font-bold leading-tight text-white">
                      ⏳ {item.stock} kvar
                    </div>
                  )}
                </div>
              );

              return (
                <article key={item.id} className="px-3 py-3">
                  <div className="flex items-start gap-2.5">
                    {/* Circular Checkbox vertically centered to thumbnail */}
                    <div className="flex h-[92px] items-center shrink-0">
                      <SheinCircleCheckbox
                        checked={isSelected}
                        onChange={() => onToggleSelect(item.id)}
                        ariaLabel={`Välj ${item.name}`}
                      />
                    </div>

                    {/* Product Thumbnail */}
                    {slug ? (
                      <Link href={`/products/${slug}`} className="shrink-0">
                        {thumbNode}
                      </Link>
                    ) : (
                      thumbNode
                    )}

                    {/* Right Column Content */}
                    <div className="min-w-0 flex-1">
                      {/* Row 1: Badge + Title + Delete Trash Icon */}
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0 flex-1">
                          {slug ? (
                            <Link
                              href={`/products/${slug}`}
                              className="block truncate text-[13px] font-normal leading-snug text-[#222222]"
                            >
                              <span className="mr-1 inline-block rounded-[2px] bg-[#0096ad] px-1 py-[1px] text-[9px] font-bold text-white align-middle">
                                {t.inStock}
                              </span>
                              <span className="align-middle">{item.name}</span>
                            </Link>
                          ) : (
                            <h3 className="truncate text-[13px] font-normal leading-snug text-[#222222]">
                              <span className="mr-1 inline-block rounded-[2px] bg-[#0096ad] px-1 py-[1px] text-[9px] font-bold text-white align-middle">
                                {t.inStock}
                              </span>
                              <span className="align-middle">{item.name}</span>
                            </h3>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Ta bort ${item.name}`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center text-[#999999] active:text-[#222222] cursor-pointer"
                        >
                          <Trash2 className="h-[15px] w-[15px]" strokeWidth={1.7} />
                        </button>
                      </div>

                      {/* Row 2: Store & Variant Pill (`Säljs av Noweste | [dot] Färg / Storlek >`) */}
                      <div className="mt-1 flex items-center flex-wrap gap-1.5 text-[11px] text-[#767676]">
                        <span>Noweste</span>
                        {variantLabel && (
                          <>
                            <span className="text-[#dcdcdc]">|</span>
                            {slug ? (
                              <Link
                                href={`/products/${slug}`}
                                className="inline-flex items-center gap-1 rounded-[3px] bg-[#f5f5f5] px-1.5 py-0.5 text-[11px] text-[#333333] max-w-[165px]"
                              >
                                {colorDot && (
                                  <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                    style={{ backgroundColor: colorDot }}
                                  />
                                )}
                                <span className="truncate">{variantLabel}</span>
                                <ChevronRight className="h-3 w-3 text-[#888888] shrink-0" />
                              </Link>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#f5f5f5] px-1.5 py-0.5 text-[11px] text-[#333333]">
                                {colorDot && (
                                  <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                    style={{ backgroundColor: colorDot }}
                                  />
                                )}
                                <span className="truncate">{variantLabel}</span>
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      {/* Row 3: Price (left) + Quantity Dropdown `1 v` (right) */}
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-baseline flex-wrap gap-x-1.5">
                          <span
                            className={`text-[16px] font-extrabold leading-none tracking-tight ${
                              hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
                            }`}
                          >
                            {formatPrice(item.price)}
                          </span>
                          {hasDiscount && (
                            <span className="text-[11px] text-[#959595] line-through leading-none">
                              {formatPrice(detail!.comparePrice!)}
                            </span>
                          )}
                        </div>

                        <SheinQtyDropdown
                          quantity={item.quantity}
                          maxQuantity={item.stock}
                          onChange={(qty) => onUpdateQuantity(item.id, qty)}
                        />
                      </div>

                      {/* Row 4: Soft Peach Discount / Savings Pill */}
                      {hasDiscount && discountPct && (
                        <button
                          type="button"
                          onClick={() => setPriceDetailsOpen(true)}
                          className="mt-1.5 inline-flex items-center gap-1 rounded-[2px] bg-[#fff0eb] px-1.5 py-0.5 text-[10px] font-semibold text-[#fa6338] cursor-pointer"
                        >
                          <span>{t.save} {formatPrice(itemSavings)}</span>
                          <span className="font-bold">-{discountPct}%</span>
                          <ChevronRight className="h-2.5 w-2.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Subtle SHEIN Return Info Line */}
                  <div className="mt-2 flex items-center gap-1 pl-[30px] text-[10px] text-[#888888]">
                    <Info className="h-3 w-3 shrink-0 text-[#999999]" />
                    <span>{t.shippingAndReturns}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          4B. RABATTKUPONG (SHEIN/Temu-stil)
          ═══════════════════════════════════════════════════════════════ */}
      <section className="mx-2.5 mt-2.5 rounded-[6px] bg-white px-3">
        <CouponCodeBox subtotal={subtotal} compact />
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          5. SHEIN RECOMMENDATIONS GRID ("◆ Du kanske också gillar ◆")
          ═══════════════════════════════════════════════════════════════ */}
      {recommendedProducts.length > 0 && (
        <section className="mt-5 px-2.5">
          <div className="mb-3 flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#cccccc]" />
            <h2 className="text-[14px] font-extrabold text-[#222222]">
              {t.youMayAlsoLike}
            </h2>
            <span className="h-1.5 w-1.5 rotate-45 bg-[#cccccc]" />
          </div>

          <div className="grid grid-cols-2 gap-x-1.5 gap-y-2">
            {recommendedProducts.slice(0, 6).map((product) => {
              const img = product.images?.[0]?.url ?? null;
              const hasDisc =
                product.compare_price !== null &&
                product.compare_price !== undefined &&
                product.compare_price > product.price;
              return (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-[6px] bg-white"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-[3/4] w-full bg-[#f6f6f6]"
                  >
                    {img ? (
                      <Image
                        src={img}
                        alt={product.name}
                        fill
                        sizes="50vw"
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ShoppingBag className="h-6 w-6 text-[#cccccc]" />
                      </div>
                    )}
                  </Link>
                  <div className="px-2 pt-1.5 pb-2.5">
                    <Link
                      href={`/products/${product.slug}`}
                      className="block text-[12.5px] leading-[17px] text-[#222222] truncate"
                    >
                      {product.name}
                    </Link>
                    <Link
                      href={`/products/${product.slug}`}
                      className="mt-[5px] flex items-baseline flex-wrap gap-x-1.5 min-w-0"
                    >
                      <span
                        className={`inline-flex items-baseline font-extrabold leading-none text-[16px] tracking-[-0.02em] ${
                          hasDisc ? "text-[#fa6338]" : "text-[#000000]"
                        }`}
                      >
                        {formatPrice(product.price)}
                      </span>
                      {hasDisc && (
                        <span className="text-[11.5px] text-[#999999] line-through leading-none">
                          {formatPrice(product.compare_price!)}
                        </span>
                      )}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          6. SHEIN STICKY BOTTOM CHECKOUT BAR (flush bottom-0)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[#e8e8e8] bg-white px-3 py-2.5 shadow-[0_-4px_14px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Total + Compare + Expand Details */}
          <button
            type="button"
            onClick={() => setPriceDetailsOpen((v) => !v)}
            className="min-w-0 text-left cursor-pointer"
          >
            <div className="flex items-baseline gap-1.5">
              <span
                className={`text-[19px] font-extrabold leading-none tracking-tight ${
                  totalSavings > 0 ? "text-[#fa6338]" : "text-[#222222]"
                }`}
              >
                {formatPrice(orderTotal)}
              </span>
              {totalSavings > 0 && (
                <span className="text-[11px] text-[#959595] line-through leading-none">
                  {formatPrice(referenceTotal + shipping)}
                </span>
              )}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#666666]">
              ({t.inclVat})
            </div>
            <div className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#fa6338]">
              <span>
                {totalSavings > 0
                  ? `${t.save} ${formatPrice(totalSavings)}`
                  : t.details}
              </span>
              {priceDetailsOpen ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronUp className="h-3 w-3" />
              )}
            </div>
          </button>

          {/* Right: Solid Black Checkout CTA + Overlapping Teal Free Shipping Badge */}
          <div className="relative shrink-0">
            {shipping === 0 && (
              <span className="absolute -top-2.5 right-0 z-10 inline-flex items-center gap-0.5 rounded-[2px] bg-[#0096ad] px-1.5 py-[2px] text-[9px] font-bold text-white shadow-sm leading-none">
                <Truck className="h-2.5 w-2.5" strokeWidth={2.4} />
                {t.free} {t.shipping}
              </span>
            )}
            <Link
              href="/checkout"
              className="flex h-[44px] min-w-[168px] items-center justify-center rounded-[2px] bg-[#000000] px-5 text-[14px] font-bold tracking-wide text-white active:bg-[#222222]"
            >
              {t.proceedToCheckout} ({totalItems})
            </Link>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          7. SHEIN PRICE DETAILS BOTTOM-SHEET (`Detaljer`)
          ═══════════════════════════════════════════════════════════════ */}
      {priceDetailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label={t.details}
          onClick={() => setPriceDetailsOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] overflow-y-auto rounded-t-[12px] bg-white pb-[84px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex items-center justify-center border-b border-[#f0f0f0] px-4 py-3.5">
              <h2 className="text-[16px] font-extrabold text-[#222222]">
                {t.details}
              </h2>
              <button
                type="button"
                onClick={() => setPriceDetailsOpen(false)}
                aria-label={t.close}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center text-[#555555] cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.8} />
              </button>
            </div>

            <div className="px-4 py-3.5">
              <p className="text-[13px] font-bold text-[#222222]">
                {t.cart} ({totalItems})
              </p>

              {/* Thumbnails Row */}
              <div className="mt-2.5 flex items-center gap-2 overflow-x-auto scrollbar-none pb-3 border-b border-[#f0f0f0]">
                {items.map((item) => {
                  const thumb =
                    item.image || productDetails[item.product_id]?.image || null;
                  return (
                    <div
                      key={item.id}
                      className="relative h-[60px] w-[60px] shrink-0 overflow-hidden rounded-[3px] bg-[#f4f4f4]"
                    >
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.name}
                          fill
                          sizes="60px"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ShoppingBag className="h-5 w-5 text-[#cccccc]" />
                        </div>
                      )}
                      <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#222222] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      {item.quantity > 1 && (
                        <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center text-[9px] font-bold text-white">
                          ×{item.quantity}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Breakdown Rows */}
              <div className="mt-3 space-y-2.5 text-[13px]">
                {totalSavings > 0 && (
                  <>
                    <div className="flex items-center justify-between text-[#555555]">
                      <span>{t.regularPrice}</span>
                      <span className="font-semibold text-[#222222]">
                        {formatPrice(referenceTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#555555]">
                      <span>{t.discount}</span>
                      <span className="font-bold text-[#fa6338]">
                        -{formatPrice(totalSavings)}
                      </span>
                    </div>
                  </>
                )}

                {appliedCoupon && couponDeduction > 0 && (
                  <div className="flex items-center justify-between text-[#007d49]">
                    <span>
                      Rabattkupong ({appliedCoupon.code})
                    </span>
                    <span className="inline-flex items-center rounded-[2px] bg-[#fff3ef] border border-[#ffd8cc] px-1.5 py-0.5 text-[11.5px] font-extrabold text-[#fa6338]">
                      &minus;{appliedCoupon.discountPercent} %
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[#555555]">
                  <span>{t.subtotal}</span>
                  <span className="font-semibold text-[#222222]">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[#555555]">
                  <span>{t.shipping}</span>
                  <span
                    className={`font-semibold ${
                      shipping === 0 ? "text-[#0096ad]" : "text-[#222222]"
                    }`}
                  >
                    {shipping === 0 ? t.free : formatPrice(shipping)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-[#f0f0f0] pt-3">
                  <span className="text-[14px] font-extrabold text-[#222222]">
                    {t.total} ({t.inclVat})
                  </span>
                  <span className="text-[16px] font-extrabold text-[#222222]">
                    {formatPrice(orderTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          8. SHEIN MANAGE CART BOTTOM-SHEET (`Hantera varukorg`)
          ═══════════════════════════════════════════════════════════════ */}
      {manageOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label="Hantera varukorg"
          onClick={() => setManageOpen(false)}
        >
          <div
            className="flex max-h-[82vh] w-full flex-col rounded-t-[12px] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex items-center justify-center border-b border-[#f0f0f0] px-4 py-3.5">
              <h2 className="text-[16px] font-extrabold text-[#222222]">
                Hantera varukorg
              </h2>
              <button
                type="button"
                onClick={() => setManageOpen(false)}
                aria-label="Stäng"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center text-[#555555] cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.8} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3.5">
              <div className="flex items-center gap-2 mb-3">
                <SheinCircleCheckbox
                  checked={
                    items.length > 0 && manageSelectedIds.length === items.length
                  }
                  onChange={handleToggleManageAll}
                  ariaLabel="Välj alla för borttagning"
                />
                <span className="text-[13px] font-bold text-[#222222]">
                  Tillagda i varukorgen ({items.length})
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {items.map((item) => {
                  const thumb =
                    item.image || productDetails[item.product_id]?.image || null;
                  const checked = manageSelectedSet.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleManageItem(item.id)}
                      className="relative aspect-square w-full overflow-hidden rounded-[4px] bg-[#f4f4f4] cursor-pointer"
                    >
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.name}
                          fill
                          sizes="33vw"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ShoppingBag className="h-6 w-6 text-[#cccccc]" />
                        </div>
                      )}
                      <span
                        className={`absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border ${
                          checked
                            ? "border-[#222222] bg-[#222222] text-white"
                            : "border-[#cccccc] bg-white/90"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#efefef] bg-white px-4 py-3">
              <p className="mb-2 text-[12px] font-bold text-[#fa6338]">
                {manageSelectedIds.length} valda
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="h-[42px] border border-[#dcdcdc] bg-white text-[13px] font-bold text-[#222222] rounded-[2px] cursor-pointer"
                >
                  Avbryt
                </button>
                <button
                  type="button"
                  disabled={manageSelectedIds.length === 0}
                  onClick={handleConfirmManageDelete}
                  className="h-[42px] bg-[#000000] text-[13px] font-bold text-white rounded-[2px] disabled:bg-[#cccccc] cursor-pointer disabled:cursor-not-allowed"
                >
                  Ta bort ({manageSelectedIds.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast */}
      {(shareToast || addedToast) && (
        <div className="fixed bottom-[96px] left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#222222]/90 px-4 py-2 text-[12px] font-medium text-white shadow-lg whitespace-nowrap">
          {shareToast || addedToast}
        </div>
      )}
    </div>
  );
}
