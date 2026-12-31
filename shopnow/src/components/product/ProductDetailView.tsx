"use client";

import Link from "next/link";
import { useState, useCallback } from "react";
import {
  Check,
  ChevronRight,
  Copy,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  Truck,
  X,
  Zap,
} from "lucide-react";
import type { Product } from "@/types";
import { useLocale } from "@/store/localeStore";
import ProductImageGallery from "./ProductImageGallery";
import AddToCartButton from "./AddToCartButton";
import ProductReviews from "./ProductReviews";

interface ProductDetailViewProps {
  product: Product;
}

const SIZE_CHART_CM = [
  { size: "XS", eu: "34", bust: "80-84", waist: "62-66", hip: "86-90" },
  { size: "S", eu: "36", bust: "84-88", waist: "66-70", hip: "90-94" },
  { size: "M", eu: "38", bust: "88-92", waist: "70-74", hip: "94-98" },
  { size: "L", eu: "40/42", bust: "92-98", waist: "74-80", hip: "98-104" },
  { size: "XL", eu: "44", bust: "98-104", waist: "80-86", hip: "104-110" },
];

const SIZE_CHART_IN = [
  { size: "XS", eu: "34", bust: "31.5-33.1", waist: "24.4-26.0", hip: "33.9-35.4" },
  { size: "S", eu: "36", bust: "33.1-34.6", waist: "26.0-27.6", hip: "35.4-37.0" },
  { size: "M", eu: "38", bust: "34.6-36.2", waist: "27.6-29.1", hip: "37.0-38.6" },
  { size: "L", eu: "40/42", bust: "36.2-38.6", waist: "29.1-31.5", hip: "38.6-40.9" },
  { size: "XL", eu: "44", bust: "38.6-40.9", waist: "31.5-33.9", hip: "40.9-43.3" },
];

export default function ProductDetailView({ product }: ProductDetailViewProps) {
  const [activeVariant, setActiveVariant] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(product.color);
  const [selectedSize, setSelectedSize] = useState<string | null>(product.size);
  const [activeStock, setActiveStock] = useState<number>(product.stock);
  const [skuCopied, setSkuCopied] = useState(false);
  const { formatPrice, formatPriceParts, t, translateCategory } = useLocale();
  const priceParts = formatPriceParts(product.price);

  const handleSelectionChange = useCallback(
    (sel: { color: string | null; size: string | null; stock: number }) => {
      setSelectedColor(sel.color);
      setSelectedSize(sel.size);
      setActiveStock(sel.stock);
    },
    []
  );
  const [linkCopied, setLinkCopied] = useState(false);
  const [reviewStats, setReviewStats] = useState<{ count: number; average: number }>({
    count: 0,
    average: 0,
  });

  // Accordions state (Description open by default, like SHEIN)
  const [openDesc, setOpenDesc] = useState(true);
  const [openSizeFit, setOpenSizeFit] = useState(false);
  const [openShipping, setOpenShipping] = useState(false);

  // Size chart unit toggle & modal
  const [unit, setUnit] = useState<"CM" | "IN">("CM");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const displayImages =
    activeVariant?.images && activeVariant.images.length > 0
      ? activeVariant.images
      : product.images || [];

  const hasDiscount =
    product.compare_price !== null && product.compare_price > product.price;
  const discount = hasDiscount
    ? Math.round(
        ((product.compare_price! - product.price) / product.compare_price!) * 100
      )
    : null;
  const savings = hasDiscount ? product.compare_price! - product.price : 0;

  const skuCode =
    product.sku?.trim() ||
    activeVariant?.sku?.trim() ||
    `SN-${product.id.slice(0, 10).toUpperCase()}`;

  function handleCopySku() {
    navigator.clipboard?.writeText(skuCode).catch(() => {});
    setSkuCopied(true);
    setTimeout(() => setSkuCopied(false), 1800);
  }

  function handleShare() {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    }
  }

  const chartRows = unit === "CM" ? SIZE_CHART_CM : SIZE_CHART_IN;

  return (
    <>
      {/* ── SHEIN 2-Column Desktop (730fr / 420fr) + Single-Column Mobile ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,730fr)_minmax(0,420fr)] lg:gap-x-[48px] gap-y-3 lg:gap-y-10 items-start">
        {/* ── 1. GALLERY (Left Column Row 1 on Desktop, Top on Mobile) ── */}
        <div className="lg:col-start-1 lg:row-start-1">
          <ProductImageGallery
            images={displayImages}
            productName={product.name}
            productSlug={product.slug}
            onShare={handleShare}
            linkCopied={linkCopied}
          />
        </div>

        {/* ── 2. BUY BOX + SHIPPING + ACCORDIONS (Right Column on Desktop, Middle on Mobile) ── */}
        <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 flex flex-col">
          {/* ── MOBILE-ONLY SHEIN PRICE-FIRST HEADER (< lg) ── */}
          <div className="lg:hidden pb-3">
            {/* Price + Discount + Rating shortcut on one clean row */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 min-w-0">
                <span
                  className={`inline-flex items-baseline font-extrabold leading-none tracking-[-0.02em] ${
                    hasDiscount ? "text-[#fa6338]" : "text-[#000000]"
                  }`}
                >
                  {priceParts.prefix && (
                    <span className="text-[13px] font-bold mr-[2px]">
                      {priceParts.prefix}
                    </span>
                  )}
                  <span className="text-[24px]">{priceParts.number}</span>
                  {priceParts.suffix && (
                    <span className="text-[13px] font-bold ml-[2px]">
                      {priceParts.suffix}
                    </span>
                  )}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-[12.5px] text-[#999999] line-through leading-none">
                      {formatPrice(product.compare_price!)}
                    </span>
                    <span className="bg-[#ffece9] text-[#fa6338] text-[11px] font-bold px-1.5 py-[2px] rounded-[2px] leading-none">
                      -{discount}%
                    </span>
                  </>
                )}
              </div>

              <a
                href="#reviews"
                className="shrink-0 inline-flex items-center gap-0.5 text-[11.5px] text-[#666666]"
              >
                <svg
                  className="w-3.5 h-3.5 text-[#222222]"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                </svg>
                <span className="font-semibold text-[#222222]">
                  {reviewStats.count > 0 ? reviewStats.average.toFixed(1) : "5.0"}
                </span>
                <span>({reviewStats.count > 0 ? reviewStats.count : t.newBadge})</span>
              </a>
            </div>

            {/* Product Title (SHEIN mobile compact 2-line title) */}
            <h1 className="text-[14px] font-normal text-[#222222] leading-[1.4] mb-2">
              {product.name}
            </h1>

            {/* Compact SKU row on mobile */}
            <div className="flex items-center gap-1.5 text-[11px] text-[#888888] mb-2.5">
              <span>SKU: {skuCode}</span>
              <button
                type="button"
                onClick={handleCopySku}
                aria-label="Kopiera SKU"
                className="text-[#666666] active:text-[#000000] cursor-pointer"
              >
                {skuCopied ? (
                  <Check className="w-3 h-3 text-[#0d7a3e]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>

            {/* Warm cream category bestseller strip */}
            {product.category && (
              <Link
                href={`/category/${product.category.slug}`}
                className="flex items-center justify-between bg-[#fdf8ee] px-2.5 py-2 rounded-[4px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="bg-[#d49b2a] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] shrink-0">
                    {t.popular}
                  </span>
                  <span className="text-[12px] text-[#9e6b12] font-medium truncate">
                    {t.inCategoryPrefix} {translateCategory(product.category.name)}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9e6b12] shrink-0" />
              </Link>
            )}
          </div>

          {/* ── DESKTOP-ONLY HEADER (lg+, preserved 100% unchanged) ── */}
          <div className="hidden lg:block">
            {/* Title + Share icon */}
            <div className="flex items-start justify-between gap-3 mb-1.5">
              <h1 className="text-[15px] sm:text-[16px] font-normal text-[#222222] leading-[1.35]">
                {product.name}
              </h1>
              <button
                type="button"
                onClick={handleShare}
                title={linkCopied ? "Länk kopierad!" : "Dela produkt"}
                aria-label="Dela produkt"
                className="shrink-0 p-1 text-[#222222] hover:text-[#666666] transition-colors cursor-pointer"
              >
                {linkCopied ? (
                  <Check className="w-4 h-4 text-[#0d7a3e]" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* SKU + Rating row (SHEIN signature) */}
            <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs mb-3">
              <div className="inline-flex items-center gap-1 text-[#767676]">
                <span>SKU: {skuCode}</span>
                <button
                  type="button"
                  onClick={handleCopySku}
                  aria-label="Kopiera SKU"
                  title={skuCopied ? "Kopierad!" : "Kopiera SKU"}
                  className="text-[#2d68a8] hover:opacity-80 cursor-pointer"
                >
                  {skuCopied ? (
                    <Check className="w-3.5 h-3.5 text-[#0d7a3e]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <a
                href="#reviews"
                className="inline-flex items-center gap-1 text-[#d48806] hover:underline"
              >
                <span className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className="w-3.5 h-3.5"
                      fill={
                        reviewStats.count === 0 ||
                        star <= Math.round(reviewStats.average)
                          ? "#f5a623"
                          : "#e5e5e5"
                      }
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                  ))}
                </span>
                <span>
                  ({reviewStats.count > 0 ? `${reviewStats.count} ${t.reviews}` : t.reviews})
                </span>
              </a>
            </div>

            {/* Price / Flash Sale Box (SHEIN yellow-framed promo card when discounted) */}
            {hasDiscount ? (
              <div className="border border-[#facf19] rounded-[4px] overflow-hidden mb-3">
                <div className="bg-[#facf19] px-3 py-1.5 flex items-center justify-between text-xs text-[#222222]">
                  <span className="inline-flex items-center gap-1 font-bold">
                    <Zap className="w-3.5 h-3.5 fill-[#222222]" />
                    {t.deals}
                  </span>
                  <span className="font-medium">
                    {t.save} {formatPrice(savings)}
                  </span>
                </div>
                <div className="bg-white px-3 py-2.5 flex items-baseline flex-wrap gap-2">
                  <span className="text-[26px] sm:text-[28px] font-bold text-[#fa6338] leading-none tracking-tight">
                    {formatPrice(product.price)}
                  </span>
                  <span className="text-sm text-[#767676] line-through">
                    {formatPrice(product.compare_price!)}
                  </span>
                  <span className="bg-[#fa6338] text-white text-[11px] font-bold px-1.5 py-0.5 rounded-[2px] leading-none">
                    -{discount}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="pb-3 mb-3 border-b border-[#efefef]">
                <span className="text-[26px] sm:text-[28px] font-bold text-[#222222] leading-none tracking-tight">
                  {formatPrice(product.price)}
                </span>
              </div>
            )}

            {/* SHEIN-style warm cream category / bestseller strip */}
            {product.category && (
              <Link
                href={`/category/${product.category.slug}`}
                className="flex items-center justify-between bg-[#fdf8ee] hover:bg-[#faf1de] px-3 py-2 rounded-[2px] mb-5 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="bg-[#d49b2a] text-white text-[11px] font-bold px-2 py-0.5 rounded-[2px] shrink-0">
                    {t.popular}
                  </span>
                  <span className="text-xs text-[#9e6b12] font-medium truncate">
                    {t.inCategoryPrefix} {translateCategory(product.category.name)}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9e6b12] shrink-0" />
              </Link>
            )}
          </div>

          {/* Color Swatches, Size Pills, Quantity, ADD TO CART + Wishlist, Mobile Sticky Bar */}
          <div className="border-t-[8px] border-[#f6f6f6] -mx-3 sm:-mx-5 px-3 sm:px-5 pt-4 pb-4 lg:border-t-0 lg:mx-0 lg:px-0 lg:pt-0 lg:pb-0 lg:mb-5">
            <AddToCartButton
              product={product}
              onColorVariantChange={(variant) => setActiveVariant(variant)}
              onSelectionChange={handleSelectionChange}
              onOpenSizeGuide={() => setSizeGuideOpen(true)}
            />
          </div>

          {/* SHEIN Shipping / Returns / Security Card (Mobile: white card with 8px gray band | Desktop: #f7f7f7 card) */}
          <div className="border-t-[8px] border-[#f6f6f6] -mx-3 sm:-mx-5 px-3 sm:px-5 py-4 bg-white lg:border-t-0 lg:mx-0 lg:bg-[#f7f7f7] lg:p-4 space-y-3.5 lg:mb-5">
            <div className="flex items-start gap-3">
              <Truck className="w-4 h-4 text-[#0d7a3e] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-[#0d7a3e] leading-snug">
                  {t.free} {t.shipping}
                </p>
                <p className="text-xs text-[#555555] mt-0.5">
                  {t.estimatedDelivery}:{" "}
                  <span className="text-[#0d7a3e] font-medium">2–5</span>
                </p>
              </div>
              <Link
                href="/shipping"
                aria-label={t.shippingInfo}
                className="text-[#767676] hover:text-[#222222]"
              >
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="flex items-start gap-3">
              <RotateCcw className="w-4 h-4 text-[#0d7a3e] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-[#222222] leading-snug">
                  {t.returnsAndClaims}
                </p>
                <p className="text-xs text-[#767676] mt-0.5">
                  {t.returnPolicy}
                </p>
              </div>
              <Link
                href="/returns"
                aria-label={t.returnsAndClaims}
                className="text-[#767676] hover:text-[#222222]"
              >
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#0d7a3e] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-[#222222] leading-snug mb-1.5">
                  {t.dataProtected}
                </p>
              </div>
            </div>
          </div>

          {/* ── SHEIN Collapsible Accordions (Description / Size & Fit / Shipping) ── */}
          <div className="border-t-[8px] border-[#f6f6f6] -mx-3 sm:-mx-5 px-3 sm:px-5 lg:border-t lg:border-[#efefef] lg:mx-0 lg:px-0 divide-y divide-[#efefef]">
            {/* Beskrivning */}
            <div>
              <button
                type="button"
                aria-expanded={openDesc}
                onClick={() => setOpenDesc((v) => !v)}
                className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-bold text-[#222222]">
                  {t.description}
                </span>
                {openDesc ? (
                  <Minus className="w-4 h-4 text-[#222222]" />
                ) : (
                  <Plus className="w-4 h-4 text-[#222222]" />
                )}
              </button>

              {openDesc && (
                <div className="pb-4 space-y-3">
                  {product.description && (
                    <p className="text-[13px] text-[#444444] leading-relaxed">
                      {product.description}
                    </p>
                  )}

                  {/* SHEIN 2-column bordered attribute table */}
                  <div className="border border-[#ebebeb] text-xs">
                    {product.category && (
                      <div className="grid grid-cols-[120px_1fr] border-b border-[#ebebeb]">
                        <div className="bg-[#fafafa] px-3 py-2 text-[#767676]">
                          {t.category}:
                        </div>
                        <div className="px-3 py-2 text-[#222222]">
                          {translateCategory(product.category.name)}
                        </div>
                      </div>
                    )}
                    {(selectedColor || product.color) && (
                      <div className="grid grid-cols-[120px_1fr] border-b border-[#ebebeb]">
                        <div className="bg-[#fafafa] px-3 py-2 text-[#767676]">
                          {t.color}:
                        </div>
                        <div className="px-3 py-2 text-[#222222]">
                          {selectedColor || activeVariant?.color || product.color}
                        </div>
                      </div>
                    )}
                    {(selectedSize || product.size) && (
                      <div className="grid grid-cols-[120px_1fr] border-b border-[#ebebeb]">
                        <div className="bg-[#fafafa] px-3 py-2 text-[#767676]">
                          {t.size}:
                        </div>
                        <div className="px-3 py-2 text-[#222222]">
                          {selectedSize || product.size}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-[120px_1fr] border-b border-[#ebebeb]">
                      <div className="bg-[#fafafa] px-3 py-2 text-[#767676]">
                        {t.status}:
                      </div>
                      <div className="px-3 py-2 text-[#222222]">
                        {activeStock > 0 ? `${t.inStock} (${activeStock})` : t.soldOut}
                      </div>
                    </div>
                    <div className="grid grid-cols-[120px_1fr]">
                      <div className="bg-[#fafafa] px-3 py-2 text-[#767676]">
                        SKU:
                      </div>
                      <div className="px-3 py-2 text-[#222222] font-mono">
                        {skuCode}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Storlek & Passform */}
            <div>
              <button
                type="button"
                aria-expanded={openSizeFit}
                onClick={() => setOpenSizeFit((v) => !v)}
                className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-bold text-[#222222]">
                  {t.sizeGuide}
                </span>
                {openSizeFit ? (
                  <Minus className="w-4 h-4 text-[#222222]" />
                ) : (
                  <Plus className="w-4 h-4 text-[#222222]" />
                )}
              </button>

              {openSizeFit && (
                <div className="pb-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#222222]">
                      Måttabell
                    </span>
                    <div className="inline-flex items-center bg-[#f2f2f2] rounded-full p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setUnit("CM")}
                        className={`px-2.5 py-0.5 rounded-full font-semibold transition-colors cursor-pointer ${
                          unit === "CM"
                            ? "bg-[#222222] text-white"
                            : "text-[#666666]"
                        }`}
                      >
                        CM
                      </button>
                      <button
                        type="button"
                        onClick={() => setUnit("IN")}
                        className={`px-2.5 py-0.5 rounded-full font-semibold transition-colors cursor-pointer ${
                          unit === "IN"
                            ? "bg-[#222222] text-white"
                            : "text-[#666666]"
                        }`}
                      >
                        IN
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-[#ebebeb]">
                    <table className="w-full text-center text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#fafafa] text-[#222222] border-b border-[#ebebeb]">
                          <th className="py-2 px-2 font-semibold">Storlek</th>
                          <th className="py-2 px-2 font-semibold">EU</th>
                          <th className="py-2 px-2 font-semibold">Byst</th>
                          <th className="py-2 px-2 font-semibold">Midja</th>
                          <th className="py-2 px-2 font-semibold">Höft</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ebebeb] text-[#444444]">
                        {chartRows.map((row) => (
                          <tr key={row.size}>
                            <td className="py-2 px-2 font-semibold text-[#222222] bg-[#fafafa]">
                              {row.size}
                            </td>
                            <td className="py-2 px-2">{row.eu}</td>
                            <td className="py-2 px-2">{row.bust}</td>
                            <td className="py-2 px-2">{row.waist}</td>
                            <td className="py-2 px-2">{row.hip}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Leverans & Retur */}
            <div>
              <button
                type="button"
                aria-expanded={openShipping}
                onClick={() => setOpenShipping((v) => !v)}
                className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-bold text-[#222222]">
                  {t.shippingAndReturns}
                </span>
                {openShipping ? (
                  <Minus className="w-4 h-4 text-[#222222]" />
                ) : (
                  <Plus className="w-4 h-4 text-[#222222]" />
                )}
              </button>

              {openShipping && (
                <div className="pb-4 text-xs text-[#555555] space-y-2 leading-relaxed">
                  <p>{t.shippingInfo}: 2–5</p>
                  <p>
                    <Link href="/returns" className="text-[#2d68a8] hover:underline">
                      {t.returnPolicy}
                    </Link>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── 3. CUSTOMER REVIEWS (Left Column Row 2 on Desktop, Bottom on Mobile) ── */}
        <div className="lg:col-start-1 lg:row-start-2 pt-6 lg:pt-2 border-t lg:border-t-0 border-[#efefef]">
          <ProductReviews
            productId={product.id}
            productName={product.name}
            onStatsLoaded={setReviewStats}
          />
        </div>
      </div>

      {/* ── SIZE GUIDE MODAL ── */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Storleksguide"
          className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            className="bg-white w-full max-w-lg p-5 sm:p-6 shadow-xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#efefef]">
              <h3 className="text-base font-bold text-[#222222]">{t.sizeGuide}</h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label={t.close}
                className="p-1 text-[#767676] hover:text-[#222222] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-[#666666]">
                Välj måttenhet nedan för kroppsmått.
              </p>
              <div className="inline-flex items-center bg-[#f2f2f2] rounded-full p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setUnit("CM")}
                  className={`px-3 py-0.5 rounded-full font-semibold cursor-pointer ${
                    unit === "CM" ? "bg-[#222222] text-white" : "text-[#666666]"
                  }`}
                >
                  CM
                </button>
                <button
                  type="button"
                  onClick={() => setUnit("IN")}
                  className={`px-3 py-0.5 rounded-full font-semibold cursor-pointer ${
                    unit === "IN" ? "bg-[#222222] text-white" : "text-[#666666]"
                  }`}
                >
                  IN
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#ebebeb]">
              <table className="w-full text-center text-xs border-collapse">
                <thead>
                  <tr className="bg-[#fafafa] text-[#222222] border-b border-[#ebebeb]">
                    <th className="py-2.5 px-3 font-semibold">Storlek</th>
                    <th className="py-2.5 px-3 font-semibold">EU</th>
                    <th className="py-2.5 px-3 font-semibold">Byst ({unit})</th>
                    <th className="py-2.5 px-3 font-semibold">Midja ({unit})</th>
                    <th className="py-2.5 px-3 font-semibold">Höft ({unit})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebebeb] text-[#444444]">
                  {chartRows.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2.5 px-3 font-semibold text-[#222222] bg-[#fafafa]">
                        {row.size}
                      </td>
                      <td className="py-2.5 px-3">{row.eu}</td>
                      <td className="py-2.5 px-3">{row.bust}</td>
                      <td className="py-2.5 px-3">{row.waist}</td>
                      <td className="py-2.5 px-3">{row.hip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
