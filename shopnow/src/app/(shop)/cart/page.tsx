"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { ShoppingBasketFavoriteIcon } from "@/components/ui/CustomIcons";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import CartColorFilter from "@/components/cart/CartColorFilter";
import CouponCodeBox from "@/components/cart/CouponCodeBox";
import MobileSheinCart from "@/components/cart/MobileSheinCart";
import type { Product } from "@/types";
import { useEffect, useState } from "react";

interface ProductDetails {
  color?: string;
  size?: string | null;
  comparePrice?: number | null;
  slug?: string;
  image?: string | null;
}

interface CartProductData {
  details: Record<string, ProductDetails>;
  colors: Array<{ name: string; count: number }>;
}

const FREE_SHIPPING_THRESHOLD = 390;
const TEST_PRODUCT_SLUG = "testprodukt-1kr";

/* ── SHEIN 4-stegs centrerad förloppsindikator ────────────────────── */
function CheckoutSteps() {
  const { t } = useLocale();
  const steps = [t.cart, t.orders, t.paymentMethod, t.done];

  return (
    <nav
      aria-label="Checkout"
      className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] sm:text-[13px] text-[#999999]"
    >
      {steps.map((step, index) => (
        <div key={step} className="flex items-center gap-2">
          {index > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#cccccc]" />}
          <span className={index === 0 ? "font-bold text-[#222222]" : ""}>
            {step}
          </span>
        </div>
      ))}
    </nav>
  );
}

/* ── SHEIN svart kvadratisk kryssruta ─────────────────────────────── */
function SheinCheckbox({
  checked,
  indeterminate = false,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[2px] border transition-colors cursor-pointer ${
        checked || indeterminate
          ? "border-[#222222] bg-[#222222] text-white"
          : "border-[#cccccc] bg-white hover:border-[#222222]"
      }`}
    >
      {checked ? (
        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
      ) : indeterminate ? (
        <Minus className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
      ) : null}
    </button>
  );
}

/* ── SHEIN pillerformad antalsväljare ─────────────────────────────── */
function QuantitySelector({
  quantity,
  maxQuantity,
  onDecrease,
  onIncrease,
}: {
  quantity: number;
  maxQuantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <div className="inline-flex h-[28px] sm:h-[30px] items-center rounded-full border border-[#dcdcdc] bg-white overflow-hidden">
      <button
        type="button"
        onClick={onDecrease}
        disabled={quantity <= 1}
        className="flex h-full w-7 items-center justify-center text-[#222222] transition hover:bg-[#f5f5f5] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        aria-label="Minska antal"
      >
        <Minus className="h-3 w-3" strokeWidth={2.2} />
      </button>
      <span className="min-w-[26px] px-1 text-center text-[12px] font-bold text-[#222222] select-none">
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={quantity >= maxQuantity}
        className="flex h-full w-7 items-center justify-center text-[#222222] transition hover:bg-[#f5f5f5] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        aria-label="Öka antal"
      >
        <Plus className="h-3 w-3" strokeWidth={2.2} />
      </button>
    </div>
  );
}

export default function CartPage() {
  const { items, appliedCoupon, addItem, removeItem, updateQuantity, total } = useCartStore();
  const { formatPrice, t } = useLocale();
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recommendedProducts, setRecommendedProducts] = useState<Product[]>([]);
  const [cartProductData, setCartProductData] = useState<{
    key: string;
    data: CartProductData;
  }>({ key: "", data: { details: {}, colors: [] } });

  const productIdsKey = items
    .map((item) => item.product_id)
    .sort()
    .join(",");
  const productDetails =
    cartProductData.key === productIdsKey ? cartProductData.data.details : {};
  const availableColors =
    cartProductData.key === productIdsKey ? cartProductData.data.colors : [];

  // Hämta färg-, bild- och slug-information för produkter i kundvagnen
  useEffect(() => {
    let cancelled = false;

    const fetchProductData = async () => {
      try {
        const res = await fetch("/api/products?compact=1");
        if (!res.ok) throw new Error("Failed to fetch products");

        const products = (await res.json()) as Product[];
        const cartProductIds = new Set(
          productIdsKey ? productIdsKey.split(",") : []
        );
        const details: Record<string, ProductDetails> = {};
        const colorCounts: Record<string, number> = {};
        const seenVariantIds = new Set<string>();

        for (const product of products) {
          for (const variant of [product, ...(product.variants ?? [])]) {
            if (seenVariantIds.has(variant.id)) continue;
            seenVariantIds.add(variant.id);
            if (!cartProductIds.has(variant.id)) continue;

            const color = variant.color?.trim() || undefined;
            details[variant.id] = {
              color,
              size: variant.size,
              comparePrice: variant.compare_price,
              slug: variant.slug,
              image: variant.images?.[0]?.url ?? null,
            };

            if (color) {
              colorCounts[color] = (colorCounts[color] || 0) + 1;
            }
          }
        }

        if (cancelled) return;

        setRecommendedProducts(
          products
            .filter(
              (p) =>
                p.slug !== TEST_PRODUCT_SLUG &&
                p.stock > 0 &&
                !cartProductIds.has(p.id)
            )
            .slice(0, 6)
        );

        if (productIdsKey) {
          setCartProductData({
            key: productIdsKey,
            data: {
              details,
              colors: Object.entries(colorCounts).map(([name, count]) => ({
                name,
                count,
              })),
            },
          });
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to fetch product colors:", error);
        }
      }
    };

    fetchProductData();
    return () => {
      cancelled = true;
    };
  }, [productIdsKey]);

  const activeSelectedColors = selectedColors.filter((color) =>
    availableColors.some((available) => available.name === color)
  );

  // Filtrera produkter baserat på valda färger
  const filteredItems =
    activeSelectedColors.length > 0
      ? items.filter((item) => {
          const color = item.color || productDetails[item.product_id]?.color;
          return color && activeSelectedColors.includes(color);
        })
      : items;

  const handleColorToggle = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color)
        ? prev.filter((c) => c !== color)
        : [...prev, color]
    );
  };

  const handleClearFilters = () => {
    setSelectedColors([]);
  };

  /* ── Tom varukorg (SHEIN desktop & mobil-stil) ──────────────────── */
  if (items.length === 0) {
    return (
      <>
        <div className="md:hidden">
          <MobileSheinCart
            items={items}
            filteredItems={filteredItems}
            productDetails={productDetails}
            availableColors={availableColors}
            activeSelectedColors={activeSelectedColors}
            recommendedProducts={recommendedProducts}
            selectedIds={selectedIds}
            allVisibleSelected={false}
            someVisibleSelected={false}
            totalItems={0}
            subtotal={0}
            referenceTotal={0}
            totalSavings={0}
            shipping={0}
            orderTotal={0}
            shippingProgress={0}
            shippingRemaining={FREE_SHIPPING_THRESHOLD}
            onToggleSelect={() => {}}
            onToggleSelectAll={() => {}}
            onDeleteSelected={() => {}}
            onColorToggle={handleColorToggle}
            onClearFilters={handleClearFilters}
            onRemoveItem={removeItem}
            onUpdateQuantity={updateQuantity}
            onAddRecommended={(product) => addItem(product, 1)}
          />
        </div>
        <main className="hidden md:block min-h-[70vh] bg-[#f6f6f6]">
          <div className="mx-auto max-w-[1200px] px-3 py-5 sm:px-6 lg:py-7">
            <div className="hidden sm:block mb-6">
              <CheckoutSteps />
            </div>

            <div className="rounded-[2px] bg-white px-5 py-14 text-center sm:py-20">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center text-[#222222]">
                <ShoppingBasketFavoriteIcon className="h-12 w-12" />
              </div>
              <h1 className="text-[16px] sm:text-[18px] font-extrabold uppercase tracking-wide text-[#222222]">
                {t.emptyCartTitle}
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-[#767676]">
                {t.emptyCartSub}
              </p>
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-sm mx-auto">
                <Link
                  href="/products"
                  className="w-full sm:flex-1 h-11 inline-flex items-center justify-center border border-[#222222] bg-white text-xs font-bold uppercase tracking-wider text-[#222222] hover:bg-[#f6f6f6] transition-colors rounded-[2px]"
                >
                  {t.continueShopping}
                </Link>
                <Link
                  href="/auth/login"
                  className="w-full sm:flex-1 h-11 inline-flex items-center justify-center bg-[#222222] text-xs font-bold uppercase tracking-wider text-white hover:bg-black transition-colors rounded-[2px]"
                >
                  {t.signInOrRegister}
                </Link>
              </div>
            </div>
          </div>
        </main>
      </>
    );
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const selectedIdSet = new Set(selectedIds);
  const selectedVisibleCount = filteredItems.reduce(
    (count, item) => count + (selectedIdSet.has(item.id) ? 1 : 0),
    0
  );
  const selectedItemCount = items.reduce(
    (count, item) => count + (selectedIdSet.has(item.id) ? 1 : 0),
    0
  );
  const allVisibleSelected =
    filteredItems.length > 0 && selectedVisibleCount === filteredItems.length;
  const someVisibleSelected = selectedVisibleCount > 0;

  const handleToggleSelect = (itemId: string) => {
    setSelectedIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleToggleSelectAll = () => {
    const visibleIds = filteredItems.map((item) => item.id);
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleDeleteSelected = () => {
    const idsToDelete = selectedIds;
    if (idsToDelete.length === 0) return;

    idsToDelete.forEach((id) => removeItem(id));
    setSelectedIds([]);
  };

  const subtotal = total();
  const referenceTotal = items.reduce((sum, item) => {
    const compare = productDetails[item.product_id]?.comparePrice;
    const unitRef = compare && compare > item.price ? compare : item.price;
    return sum + unitRef * item.quantity;
  }, 0);
  const totalSavings = Math.max(0, referenceTotal - subtotal);

  // Testprodukten har fri frakt endast när varukorgen uteslutande innehåller den
  const onlyTestProduct =
    items.length > 0 &&
    items.every(
      (item) => productDetails[item.product_id]?.slug === TEST_PRODUCT_SLUG
    );
  const shipping =
    onlyTestProduct || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 49;
  const couponEligible =
    Boolean(appliedCoupon) &&
    (!appliedCoupon!.minOrderSek || subtotal >= appliedCoupon!.minOrderSek);
  const couponDeduction =
    couponEligible && appliedCoupon
      ? Math.min(appliedCoupon.deductedSek || appliedCoupon.maxDeductionSek, subtotal)
      : 0;
  const orderTotal = Math.max(0, subtotal - couponDeduction) + shipping;
  const shippingProgress = Math.min(
    100,
    (subtotal / FREE_SHIPPING_THRESHOLD) * 100
  );
  const shippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <>
      <div className="md:hidden">
        <MobileSheinCart
          items={items}
          filteredItems={filteredItems}
          productDetails={productDetails}
          availableColors={availableColors}
          activeSelectedColors={activeSelectedColors}
          recommendedProducts={recommendedProducts}
          selectedIds={selectedIds}
          allVisibleSelected={allVisibleSelected}
          someVisibleSelected={someVisibleSelected}
          totalItems={totalItems}
          subtotal={subtotal}
          referenceTotal={referenceTotal}
          totalSavings={totalSavings}
          shipping={shipping}
          orderTotal={orderTotal}
          shippingProgress={shippingProgress}
          shippingRemaining={shippingRemaining}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onDeleteSelected={handleDeleteSelected}
          onColorToggle={handleColorToggle}
          onClearFilters={handleClearFilters}
          onRemoveItem={removeItem}
          onUpdateQuantity={updateQuantity}
          onAddRecommended={(product) => addItem(product, 1)}
        />
      </div>

      <main className="hidden md:block min-h-screen bg-[#f6f6f6] pb-24 lg:pb-12">
      <div className="mx-auto max-w-[1200px] px-2.5 py-4 sm:px-6 lg:px-8 lg:py-6">
        {/* Centrerad SHEIN-stegindikator */}
        <div className="mb-4 sm:mb-6">
          <CheckoutSteps />
        </div>

        {/* Tvåkolumns SHEIN-layout: vänster artiklar, höger ordersammanfattning */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-5 items-start">
          {/* ═══════════════════════════════════════════════════════════
              VÄNSTER KOLUMN — Valhuvud, färgfilter & produktkort
              ═══════════════════════════════════════════════════════════ */}
          <section className="min-w-0">
            {/* Övre valkort: ALLA ARTIKLAR (N) + Fri frakt-pill */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-white px-3.5 sm:px-4 py-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <SheinCheckbox
                  checked={allVisibleSelected}
                  indeterminate={someVisibleSelected && !allVisibleSelected}
                  onChange={handleToggleSelectAll}
                  ariaLabel="Välj alla artiklar"
                />
                <h1 className="text-[14px] sm:text-[15px] font-extrabold uppercase tracking-tight text-[#222222]">
                  {t.cart} ({totalItems})
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#0096ad] px-2.5 py-0.5 text-[11px] font-semibold text-[#0096ad]">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                  {shipping === 0
                    ? t.freeShippingIncluded
                    : `${t.shipping}: ${formatPrice(FREE_SHIPPING_THRESHOLD)}`}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {activeSelectedColors.length > 0 && (
                  <span className="text-xs text-[#767676]">
                    {filteredItems.length} / {items.length}
                  </span>
                )}
                {selectedItemCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#fa6338] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.clear} ({selectedItemCount})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="text-xs font-medium text-[#222222] hover:underline cursor-pointer"
                  >
                    {allVisibleSelected ? t.clear : t.viewAll}
                  </button>
                )}
              </div>
            </div>

            {/* Färgfilter (behåller befintlig funktionalitet i SHEIN-stil) */}
            <CartColorFilter
              availableColors={availableColors}
              selectedColors={activeSelectedColors}
              onColorToggle={handleColorToggle}
              onClearFilters={handleClearFilters}
            />

            {/* Butikskort + fraktrand + produktlista */}
            <div className="overflow-hidden rounded-[2px] bg-white">
              {/* Butiksrubrik (SHEIN-stil) */}
              <div className="flex items-center justify-between border-b border-[#f0f0f0] px-3.5 sm:px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <SheinCheckbox
                    checked={allVisibleSelected}
                    indeterminate={someVisibleSelected && !allVisibleSelected}
                    onChange={handleToggleSelectAll}
                    ariaLabel="Välj alla Noweste-artiklar"
                  />
                  <Store
                    className="h-4 w-4 text-[#222222]"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="text-[14px] font-bold tracking-wide text-[#222222]">
                    Noweste
                  </span>
                </div>
                <span className="text-[11px] text-[#767676]">
                  {items.length} {items.length === 1 ? t.itemSingular : t.itemPlural}
                </span>
              </div>

              {/* Mint-turkos SHEIN fraktbanner */}
              <div className="bg-[#ebf8fa] px-3.5 sm:px-4 py-2.5">
                {shipping === 0 ? (
                  <div className="flex items-center gap-2 text-[12px] text-[#222222]">
                    <Check
                      className="h-3.5 w-3.5 text-[#0096ad] shrink-0"
                      strokeWidth={2.6}
                    />
                    <span className="font-semibold text-[#0096ad]">
                      {t.freeShippingQualified}
                    </span>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[#222222]">
                      <span className="flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-[#0096ad] shrink-0" />
                        <span>
                          +<strong className="font-bold text-[#fa6338]">{formatPrice(shippingRemaining)}</strong> →{" "}
                          <strong className="font-bold">{t.free} {t.shipping}</strong>
                        </span>
                      </span>
                      <Link
                        href="/products"
                        className="shrink-0 text-[11px] font-bold text-[#222222] underline hover:text-[#fa6338]"
                      >
                        {t.explore} →
                      </Link>
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/80">
                      <div
                        className="h-full rounded-full bg-[#0096ad] transition-all duration-300"
                        style={{ width: `${shippingProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Produktkort i varukorgen */}
              {filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                  <p className="text-sm text-[#666666]">
                    {t.noMatchingFilters}
                  </p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="mt-3 text-xs font-bold text-[#222222] underline hover:text-[#fa6338] cursor-pointer"
                  >
                    {t.clearFilters}
                  </button>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const detail = productDetails[item.product_id];
                  const color = item.color || detail?.color || null;
                  const size = item.size || detail?.size || null;
                  const image = item.image || detail?.image || null;
                  const slug = detail?.slug;
                  const isSelected = selectedIdSet.has(item.id);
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

                  const variantLabel = [color, size].filter(Boolean).join(" / ");

                  const imageBox = (
                    <div className="relative h-[108px] w-[86px] sm:h-[132px] sm:w-[106px] shrink-0 overflow-hidden rounded-[2px] bg-[#f6f6f6]">
                      {image ? (
                        <Image
                          src={image}
                          alt={item.name}
                          fill
                          sizes="(max-width: 640px) 86px, 106px"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ShoppingBag className="h-7 w-7 text-[#cccccc]" />
                        </div>
                      )}
                      {item.stock > 0 && item.stock <= 10 && (
                        <div className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center text-[10px] font-semibold text-white">
                          {item.stock} kvar
                        </div>
                      )}
                    </div>
                  );

                  return (
                    <article
                      key={item.id}
                      className={`flex items-start gap-2.5 sm:gap-3.5 border-b border-[#f2f2f2] px-3.5 sm:px-4 py-4 last:border-b-0 transition-colors ${
                        isSelected ? "bg-[#fafafa]" : "bg-white"
                      }`}
                    >
                      {/* Kryssruta vertikalt centrerad mot bilden */}
                      <div className="flex h-[108px] sm:h-[132px] items-center shrink-0">
                        <SheinCheckbox
                          checked={isSelected}
                          onChange={() => handleToggleSelect(item.id)}
                          ariaLabel={`Välj ${item.name}`}
                        />
                      </div>

                      {/* Produktbild */}
                      {slug ? (
                        <Link
                          href={`/products/${slug}`}
                          className="shrink-0 hover:opacity-95 transition-opacity"
                        >
                          {imageBox}
                        </Link>
                      ) : (
                        imageBox
                      )}

                      {/* Produktinformation + pris + antal + ta bort */}
                      <div className="flex min-h-[108px] sm:min-h-[132px] min-w-0 flex-1 flex-col justify-between">
                        <div>
                          {/* Produktnamn */}
                          {slug ? (
                            <Link
                              href={`/products/${slug}`}
                              className="block text-[13px] sm:text-[14px] font-normal leading-snug text-[#222222] line-clamp-2 sm:line-clamp-1 hover:underline"
                            >
                              {item.name}
                            </Link>
                          ) : (
                            <h3 className="text-[13px] sm:text-[14px] font-normal leading-snug text-[#222222] line-clamp-2 sm:line-clamp-1">
                              {item.name}
                            </h3>
                          )}

                          {/* Färg- & storlekspill (SHEIN-stil) */}
                          {variantLabel && (
                            <div className="mt-1.5">
                              {slug ? (
                                <Link
                                  href={`/products/${slug}`}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f5] hover:bg-[#ebebeb] px-2.5 py-1 text-[11px] sm:text-[12px] text-[#222222] transition-colors"
                                  title="Ändra färg eller storlek"
                                >
                                  <span className="truncate max-w-[180px]">
                                    {variantLabel}
                                  </span>
                                  <ChevronRight className="h-3 w-3 text-[#767676] shrink-0" />
                                </Link>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-[#f5f5f5] px-2.5 py-1 text-[11px] sm:text-[12px] text-[#222222]">
                                  {variantLabel}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Nedre rad: Pris till vänster, Antal + Ta bort till höger */}
                        <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
                            <span
                              className={`inline-flex items-baseline font-bold leading-none text-[16px] sm:text-[18px] tracking-tight ${
                                hasDiscount
                                  ? "text-[#fa6338]"
                                  : "text-[#222222]"
                              }`}
                            >
                              {formatPrice(item.price)}
                            </span>

                            {hasDiscount && (
                              <span className="text-[11px] sm:text-[12px] text-[#959595] line-through leading-none">
                                {formatPrice(detail!.comparePrice!)}
                              </span>
                            )}

                            {discountPct && (
                              <span className="rounded-[2px] bg-[#ffece9] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#fa6338]">
                                -{discountPct}%
                              </span>
                            )}

                            {item.quantity > 1 && (
                              <span className="w-full sm:w-auto text-[11px] text-[#767676]">
                                ({formatPrice(item.price * item.quantity)})
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
                            <QuantitySelector
                              quantity={item.quantity}
                              maxQuantity={item.stock}
                              onDecrease={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              onIncrease={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                            />
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#666666] transition hover:bg-[#f5f5f5] hover:text-[#222222] cursor-pointer"
                              aria-label={`Ta bort ${item.name}`}
                              title="Ta bort"
                            >
                              <Trash2 className="h-[17px] w-[17px]" strokeWidth={1.7} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════
              HÖGER KOLUMN — Ordersammanfattning + Vi accepterar (SHEIN)
              ═══════════════════════════════════════════════════════════ */}
          <aside className="lg:w-[360px] lg:shrink-0 lg:sticky lg:top-28 space-y-3">
            {/* Ordersammanfattning */}
            <div className="rounded-[2px] bg-white p-4 sm:p-5">
              <h2 className="text-[17px] sm:text-[18px] font-bold text-[#222222]">
                {t.orderDetails}
              </h2>

              {/* Miniatyrbilder av artiklar i varukorgen (SHEIN-stil) */}
              <div className="mt-3 flex items-center gap-2 overflow-x-auto scrollbar-none pb-3 border-b border-[#f0f0f0]">
                {items.map((item) => {
                  const thumb =
                    item.image || productDetails[item.product_id]?.image || null;
                  return (
                    <div
                      key={item.id}
                      className="relative h-[56px] w-[56px] shrink-0 overflow-hidden rounded-[2px] bg-[#f6f6f6]"
                    >
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ShoppingBag className="h-5 w-5 text-[#cccccc]" />
                        </div>
                      )}
                      <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-[2px] bg-[#222222]/85 text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      {item.quantity > 1 && (
                        <span className="absolute inset-x-0 bottom-0 bg-black/60 text-center text-[9px] font-bold text-white">
                          ×{item.quantity}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Rabattkupong */}
              <div className="mt-3">
                <CouponCodeBox subtotal={subtotal} />
              </div>

              {/* Prisuppdelning */}
              <div className="mt-3.5 space-y-2 text-[13px]">
                {totalSavings > 0 && (
                  <>
                    <div className="flex items-center justify-between text-[#555555]">
                      <span>{t.regularPrice}:</span>
                      <span className="font-medium text-[#222222]">
                        {formatPrice(referenceTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#555555]">
                      <span>{t.discount}:</span>
                      <span className="font-bold text-[#fa6338]">
                        -{formatPrice(totalSavings)}
                      </span>
                    </div>
                  </>
                )}

                {appliedCoupon && couponDeduction > 0 && (
                  <div className="flex items-center justify-between text-[#007d49]">
                    <span>
                      Rabattkupong ({appliedCoupon.code}):
                    </span>
                    <span className="inline-flex items-center rounded-[2px] bg-[#fff3ef] border border-[#ffd8cc] px-1.5 py-0.5 text-[11.5px] font-extrabold text-[#fa6338]">
                      &minus;{appliedCoupon.discountPercent} %
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[#555555]">
                  <span>{t.subtotal} ({totalItems}):</span>
                  <span className="font-semibold text-[#222222]">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[#555555]">
                  <span>{t.shipping}:</span>
                  <span className="font-semibold text-[#222222]">
                    {shipping === 0 ? (
                      <span className="text-[#0096ad]">{t.free}</span>
                    ) : (
                      formatPrice(shipping)
                    )}
                  </span>
                </div>
              </div>

              {/* Totalt — framträdande SHEIN-pris */}
              <div className="mt-4 border-t border-[#f0f0f0] pt-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[14px] font-bold text-[#222222]">
                    {t.total}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    {totalSavings > 0 && (
                      <span className="text-xs text-[#959595] line-through">
                        {formatPrice(referenceTotal + shipping)}
                      </span>
                    )}
                    <span className="inline-flex items-baseline font-extrabold text-[#fa6338] leading-none text-[22px] sm:text-[24px] tracking-tight">
                      {formatPrice(orderTotal)}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-right text-[11px] text-[#767676]">
                  ({t.inclVat})
                </p>
              </div>

              {/* SHEIN helsvart kassaknapp med turkos Fri Frakt-banderoll */}
              <div className="relative mt-5">
                {shipping === 0 && (
                  <span className="absolute -top-3 right-2 z-10 inline-flex items-center gap-1 rounded-[2px] bg-[#0096ad] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                    <Truck className="h-3 w-3" />
                    {t.free} {t.shipping}
                  </span>
                )}
                <Link
                  href="/checkout"
                  className="flex h-[48px] w-full items-center justify-center rounded-[2px] bg-[#222222] text-[15px] font-bold tracking-wide text-white transition-colors hover:bg-black"
                >
                  {t.proceedToCheckout} ({totalItems})
                </Link>
              </div>

              <Link
                href="/products"
                className="mt-4 block text-center text-xs font-semibold text-[#222222] underline underline-offset-2 hover:text-[#fa6338] transition-colors"
              >
                ← {t.continueShopping}
              </Link>
            </div>

            {/* Vi accepterar (SHEIN-betalningskort) */}
            <div className="rounded-[2px] bg-white p-4 sm:p-5">
              <h3 className="text-[14px] font-bold text-[#222222] mb-3">
                {t.weAccept}
              </h3>
              <div className="flex flex-wrap items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/visa-icon.png" alt="Visa" className="h-6 w-auto" />
                <svg
                  className="h-6 w-auto"
                  viewBox="0 0 1000 618"
                  role="img"
                  aria-label="Mastercard"
                >
                  <path fill="#EB001B" d="m308,0a309,309 0 1,0 2,0z" />
                  <path fill="#F79E1B" d="m690,0a309,309 0 1,0 2,0z" />
                  <path
                    fill="#FF5F00"
                    d="m500,66a309,309 0 0,0 0,486 309,309 0 0,0 0-486"
                  />
                </svg>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/swish-icon.png" alt="Swish" className="h-6 w-auto" />
              </div>
              <div className="mt-3.5 flex items-center gap-1.5 border-t border-[#f0f0f0] pt-3 text-[11px] text-[#666666]">
                <Lock className="h-3.5 w-3.5 text-[#0096ad] shrink-0" />
                <span>{t.dataProtected}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          MOBIL FAST KASSARAD (ovanför den fasta bottenmenyn)
          ═══════════════════════════════════════════════════════════ */}
      <div className="lg:hidden fixed bottom-[52px] inset-x-0 z-40 border-t border-[#e5e5e5] bg-white px-3 py-2.5 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] text-[#666666]">{t.total}:</span>
              <span className="inline-flex items-baseline font-extrabold text-[#fa6338] leading-none text-[18px] tracking-tight">
                {formatPrice(orderTotal)}
              </span>
            </div>
            <p className="text-[10px] text-[#767676] leading-tight mt-0.5">
              {shipping === 0 ? t.freeShippingIncluded : `+${formatPrice(shipping)} ${t.shipping}`}
            </p>
          </div>

          <Link
            href="/checkout"
            className="shrink-0 h-[40px] px-5 inline-flex items-center justify-center rounded-[2px] bg-[#222222] text-[13px] font-bold text-white active:bg-black"
          >
            {t.proceedToCheckout} ({totalItems})
          </Link>
        </div>
      </div>
    </main>
    </>
  );
}
