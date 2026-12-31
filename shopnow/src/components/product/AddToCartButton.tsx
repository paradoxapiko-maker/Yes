"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Check, Heart, Ruler, Hourglass } from "lucide-react";
import { HeartAddIcon, ShoppingBasketFavoriteIcon } from "@/components/ui/CustomIcons";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import { useHydration } from "@/hooks/useHydration";
import type { Product } from "@/types";

/* ── Färgmappning (fallback när variant saknar egen bild) ─────────── */
const COLOR_MAP: Record<string, string> = {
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

function colorToCss(name: string | null): string {
  if (!name) return "#e5e7eb";
  return COLOR_MAP[name.toLowerCase()] ?? "#e5e7eb";
}

function isLight(hex: string): boolean {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

const SIZE_ORDER = [
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "2XL",
  "3XL",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
  "46",
  "One Size",
];

interface AddToCartButtonProps {
  product: Product;
  selectedSize?: string | null;
  requiresSize?: boolean;
  onColorVariantChange?: (variant: Product | null) => void;
  onSelectionChange?: (selection: {
    color: string | null;
    size: string | null;
    stock: number;
  }) => void;
  onOpenSizeGuide?: () => void;
}

export default function AddToCartButton({
  product,
  selectedSize: externalSelectedSize,
  onColorVariantChange,
  onSelectionChange,
  onOpenSizeGuide,
}: AddToCartButtonProps) {
  const addItem = useCartStore((state) => state.addItem);
  const itemCount = useCartStore((state) => state.itemCount());
  const { t } = useLocale();
  const hydrated = useHydration();

  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [colorError, setColorError] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`shopnow-wishlist-${product.id}`);
      if (saved === "1") setWishlisted(true);
    } catch {
      // ignore storage errors
    }
  }, [product.id]);

  function toggleWishlist() {
    const next = !wishlisted;
    setWishlisted(next);
    try {
      if (next) {
        localStorage.setItem(`shopnow-wishlist-${product.id}`, "1");
      } else {
        localStorage.removeItem(`shopnow-wishlist-${product.id}`);
      }
    } catch {
      // ignore storage errors
    }
  }

  // Skapa färglista från produktvarianter (om finns)
  const colorVariants =
    product.variants && product.variants.length > 0
      ? Array.from(
          new Map(
            product.variants.map((v) => [(v.color ?? "").toLowerCase(), v])
          ).values()
        )
      : product.color
      ? [product]
      : [];

  const hasColors = colorVariants.length > 0;
  const hasMultipleColors = colorVariants.length > 1;

  // Förvalj produktens egen färg och storlek – produkten är i sig en giltig variant
  const [selectedColor, setSelectedColor] = useState<string | null>(
    product.color?.trim() || null
  );
  const [selectedSize, setSelectedSize] = useState<string | null>(
    externalSelectedSize ?? product.size ?? null
  );

  // Skapa storlekslista från produktvarianter (om finns)
  const rawSizes =
    product.variants && product.variants.length > 0
      ? Array.from(
          new Set(product.variants.map((v) => v.size).filter(Boolean) as string[])
        )
      : product.size
      ? [product.size]
      : [];

  if (product.size && !rawSizes.includes(product.size)) {
    rawSizes.push(product.size);
  }

  const sizes = rawSizes.sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a);
    const ib = SIZE_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const hasSizes = sizes.length > 0;

  function sizeInStock(size: string): boolean {
    if (!product.variants || product.variants.length === 0) {
      return product.stock > 0;
    }

    const match = product.variants.find(
      (v) =>
        v.size === size &&
        (!selectedColor ||
          (v.color ?? "").toLowerCase() === selectedColor.toLowerCase())
    );
    return match ? match.stock > 0 : false;
  }

  function getActiveStock(): number {
    let stockToUse = product.stock;
    if (
      product.variants &&
      product.variants.length > 0 &&
      (selectedColor || selectedSize)
    ) {
      const matchingVariant = product.variants.find(
        (v) =>
          (!selectedColor ||
            (v.color ?? "").toLowerCase() === selectedColor.toLowerCase()) &&
          (!selectedSize || v.size === selectedSize)
      );
      if (matchingVariant) {
        stockToUse = matchingVariant.stock;
      }
    }
    return stockToUse;
  }

  const activeStock = getActiveStock();

  useEffect(() => {
    onSelectionChange?.({
      color: selectedColor,
      size: selectedSize,
      stock: activeStock,
    });
  }, [selectedColor, selectedSize, activeStock, onSelectionChange]);

  function handleAdd() {
    if (hasMultipleColors && !selectedColor) {
      setColorError(true);
      setTimeout(() => setColorError(false), 2500);
      return;
    }

    if (hasSizes && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2500);
      return;
    }

    const stockToUse = getActiveStock();
    if (stockToUse === 0) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2500);
      return;
    }

    addItem(product, Math.min(quantity, stockToUse), selectedColor, selectedSize);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  const isOutOfStock = product.stock === 0;

  const ctaLabel = isOutOfStock
    ? t.soldOut
    : added
    ? t.addedToCart
    : sizeError
    ? t.size
    : colorError
    ? t.color
    : t.addToCart;

  return (
    <div className="flex flex-col gap-5">
      {/* ── Färgväljare (SHEIN.com-stil med porträttminiatyrer eller färgcirklar) ── */}
      {hasColors && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-[14px]">
              <span className="font-bold text-[#222222]">{t.color}:</span>
              <span className="text-[#222222]">{selectedColor ?? t.color}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {colorVariants.map((variant) => {
              const thumbUrl = variant.images?.[0]?.url;
              const css = colorToCss(variant.color);
              const light = isLight(css);
              const isSelected = variant.color === selectedColor;
              const outOfStock = variant.stock === 0;

              function selectColor() {
                if (outOfStock) return;
                const nextColor = variant.color ?? null;
                setSelectedColor(nextColor);
                setColorError(false);
                onColorVariantChange?.(variant);
                if (
                  nextColor &&
                  selectedSize &&
                  product.variants &&
                  product.variants.length > 0
                ) {
                  const sizeAvailable = product.variants.some(
                    (v) =>
                      v.size === selectedSize &&
                      (v.color ?? "").toLowerCase() === nextColor.toLowerCase()
                  );
                  if (!sizeAvailable) setSelectedSize(null);
                }
              }

              // SHEIN portrait thumbnail swatch when image exists
              if (thumbUrl) {
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={selectColor}
                    disabled={outOfStock}
                    title={variant.color ?? variant.name}
                    className={`relative w-[50px] h-[64px] shrink-0 bg-[#f6f6f6] transition-all cursor-pointer ${
                      isSelected
                        ? "border border-[#222222] p-[2px]"
                        : "border border-[#e5e5e5] hover:border-[#999999]"
                    } ${outOfStock ? "opacity-40 cursor-not-allowed" : ""}`}
                  >
                    <div className="relative w-full h-full overflow-hidden">
                      <Image
                        src={thumbUrl}
                        alt={variant.color ?? variant.name}
                        fill
                        className="object-cover"
                        unoptimized
                        sizes="50px"
                      />
                    </div>
                  </button>
                );
              }

              // Fallback color swatch circle
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={selectColor}
                  disabled={outOfStock}
                  title={variant.color ?? ""}
                  className={`relative flex items-center justify-center rounded-full transition-all ${
                    isSelected
                      ? "ring-[1.5px] ring-offset-2 ring-[#222222]"
                      : "ring-1 ring-[#dddddd] hover:ring-[#767676]"
                  } ${outOfStock ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
                  style={{ width: 32, height: 32, backgroundColor: css, flexShrink: 0 }}
                >
                  {isSelected && (
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                      <polyline
                        points="3,7 6,10 11,4"
                        stroke={light ? "#111111" : "#ffffff"}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>

          {colorError && (
            <p className="mt-2 text-xs text-[#fa6338] font-medium">
              Välj en färg innan du lägger i varukorgen.
            </p>
          )}
        </div>
      )}

      {/* ── Storleksväljare (SHEIN.com rundade piller) ── */}
      {hasSizes && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-bold text-[#222222]">{t.size}</span>
              <span className="text-[11px] text-[#666666] border border-[#e5e5e5] rounded-full px-2.5 py-0.5 leading-tight">
                EU
              </span>
              {selectedSize && (
                <span className="text-xs text-[#767676]">{selectedSize}</span>
              )}
            </div>
            {onOpenSizeGuide && (
              <button
                type="button"
                onClick={onOpenSizeGuide}
                className="inline-flex items-center gap-1 text-xs text-[#2d68a8] hover:underline cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>{t.sizeGuide}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const inStock = sizeInStock(size);
              const isSelected = size === selectedSize;

              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    if (!inStock) return;
                    setSelectedSize(size === selectedSize ? null : size);
                    setSizeError(false);
                  }}
                  disabled={!inStock}
                  className={`relative min-w-[64px] h-[34px] px-4 text-[13px] rounded-full border transition-all ${
                    isSelected
                      ? "bg-white border-[#222222] ring-1 ring-[#222222] text-[#222222] font-bold"
                      : inStock
                      ? "bg-white border-[#e5e5e5] text-[#222222] font-normal hover:border-[#222222] cursor-pointer"
                      : "bg-[#f7f7f7] border-[#ebebeb] text-[#bdbdbd] line-through cursor-not-allowed"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          {sizeError && (
            <p className="mt-2 text-xs text-[#fa6338] font-medium">
              Välj en storlek innan du lägger i varukorgen.
            </p>
          )}
        </div>
      )}

      {/* ── Lagerstatus / Brådska (SHEIN-stil) + Antal ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-col gap-1">
          {activeStock > 0 && activeStock <= 10 ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#fa6338] font-medium">
              <Hourglass className="w-3.5 h-3.5 shrink-0" />
              {t.inStock} ({activeStock})
            </span>
          ) : activeStock > 10 ? (
            <span className="text-xs text-[#0d7a3e] font-medium">
              {t.inStock} ({activeStock})
            </span>
          ) : (
            <span className="text-xs text-[#999999] font-medium">
              {t.soldOut}
            </span>
          )}

          {!hasSizes && onOpenSizeGuide && (
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="inline-flex items-center gap-1 text-xs text-[#2d68a8] hover:underline w-fit cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>{t.sizeGuide}</span>
            </button>
          )}
        </div>

        {/* Kompakt antalväljare */}
        {!isOutOfStock && (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center border border-[#e5e5e5] bg-white">
              <button
                type="button"
                aria-label="Minska antal"
                className="w-8 h-8 flex items-center justify-center text-sm text-[#222222] hover:bg-[#f6f6f6] transition-colors cursor-pointer"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="w-9 text-center text-xs font-semibold text-[#222222]">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Öka antal"
                className="w-8 h-8 flex items-center justify-center text-sm text-[#222222] hover:bg-[#f6f6f6] transition-colors cursor-pointer"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))}
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── DESKTOP CTA ROW (SHEIN #000/#222 rektangel + cirkulär hjärtknapp; hidden on mobile since sticky bar is primary) ── */}
      <div className="hidden lg:flex items-center gap-3.5 pt-1">
        <button
          type="button"
          onClick={handleAdd}
          disabled={isOutOfStock}
          className={`flex-1 h-[52px] rounded-none font-bold text-[15px] uppercase tracking-[0.06em] flex items-center justify-center gap-2 transition-colors ${
            isOutOfStock
              ? "bg-[#cccccc] text-white cursor-not-allowed"
              : added
              ? "bg-[#0d7a3e] text-white cursor-pointer"
              : sizeError || colorError
              ? "bg-[#fa6338] text-white cursor-pointer"
              : "bg-[#222222] hover:bg-[#444444] text-white cursor-pointer"
          }`}
        >
          {added && <Check className="w-5 h-5" />}
          <span>{ctaLabel}</span>
        </button>

        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={wishlisted ? "Ta bort från önskelista" : "Spara i önskelista"}
          className="w-[52px] h-[52px] shrink-0 rounded-full border border-[#e5e5e5] bg-white hover:border-[#222222] flex items-center justify-center transition-colors cursor-pointer"
        >
          {wishlisted ? (
            <Heart className="w-5 h-5 transition-colors fill-[#fa6338] text-[#fa6338]" />
          ) : (
            <HeartAddIcon className="w-5 h-5 transition-colors text-[#222222]" />
          )}
        </button>
      </div>

      {/* ── MOBILE STICKY BOTTOM BAR (SHEIN.com m-site signatur, z-[60] över Mobilnavigering) ── */}
      <div className="fixed bottom-0 inset-x-0 z-[60] bg-white border-t border-[#efefef] px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center gap-2 lg:hidden shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={wishlisted ? "Ta bort från önskelista" : "Spara i önskelista"}
          className="flex flex-col items-center justify-center w-11 h-10 text-[#222222] shrink-0 shein-tap cursor-pointer"
        >
          {wishlisted ? (
            <Heart
              className="w-[21px] h-[21px] fill-[#e21882] text-[#e21882]"
              strokeWidth={1.7}
            />
          ) : (
            <HeartAddIcon className="w-[21px] h-[21px] text-[#222222]" />
          )}
          <span className="text-[10px] text-[#555555] leading-none mt-1">
            {t.save}
          </span>
        </button>

        <Link
          href="/cart"
          aria-label={t.cart}
          className="relative flex flex-col items-center justify-center w-11 h-10 text-[#222222] shrink-0 shein-tap"
        >
          <ShoppingBasketFavoriteIcon className="w-[21px] h-[21px]" />
          <span className="text-[10px] text-[#555555] leading-none mt-1">
            {t.cart}
          </span>
          {hydrated && itemCount > 0 && (
            <span className="absolute top-0 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#e9431d] text-white text-[10px] font-bold flex items-center justify-center leading-none">
              {itemCount > 99 ? "99+" : itemCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={handleAdd}
          disabled={isOutOfStock}
          className={`flex-1 h-[42px] rounded-full font-bold text-[13px] uppercase tracking-[0.05em] flex items-center justify-center gap-1.5 transition-colors shein-tap cursor-pointer ${
            isOutOfStock
              ? "bg-[#cccccc] text-white cursor-not-allowed"
              : added
              ? "bg-[#0d7a3e] text-white"
              : sizeError || colorError
              ? "bg-[#fa6338] text-white"
              : "bg-[#222222] active:bg-[#444444] text-white"
          }`}
        >
          {added && <Check className="w-4 h-4" />}
          <span>{ctaLabel}</span>
        </button>
      </div>
    </div>
  );
}
