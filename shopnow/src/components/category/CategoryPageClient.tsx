"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Heart,
  LayoutGrid,
  Minus,
  Plus,
  SlidersHorizontal,
  Tag,
  Truck,
  Sparkles,
  X,
} from "lucide-react";
import type { Category, Product } from "@/types";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import { prefetchRouteOnce } from "@/lib/productPrefetch";
import type { UIStrings } from "@/lib/i18n";
import { EXTRA_MAIN_CATEGORIES } from "@/lib/extraCategories";
import {
  findCategoryGroupForSlug,
  pickThumbnailCandidatesForCategorySlug,
} from "@/lib/mobileCategoryTree";
import CategoryCircleImage from "@/components/ui/CategoryCircleImage";
import InfiniteScrollSentinel, {
  INFINITE_PAGE_SIZE,
} from "@/components/ui/animations/InfiniteScrollSentinel";
import MobileSheinTrendsPill from "@/components/product/MobileSheinTrendsPill";
import SheinEmptyProductsState from "@/components/product/SheinEmptyProductsState";
import {
  getDesktopBadgeClassName,
  getDesktopProductBadge,
  getProductPricing,
  type ProductCardSection,
} from "@/lib/productCardBadge";

interface CategoryPageClientProps {
  category: Category;
  categories: Category[];
  products: Product[];
  activeSubSlug?: string | null;
  activeSubName?: string | null;
  section?: ProductCardSection;
  initialStripThumbnails?: Record<string, string[]>;
}

type SortKey =
  | "recommend"
  | "popular"
  | "newest"
  | "price_asc"
  | "price_desc";

const SORT_OPTIONS: Array<{ value: SortKey; labelKey: keyof UIStrings }> = [
  { value: "recommend", labelKey: "recommended" },
  { value: "popular", labelKey: "popular" },
  { value: "newest", labelKey: "newIn" },
  { value: "price_asc", labelKey: "priceLowToHigh" },
  { value: "price_desc", labelKey: "priceHighToLow" },
];

const PRICE_PRESETS: Array<{
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}> = [
  { id: "u200", label: "Under 200 kr", min: null, max: 200 },
  { id: "200-500", label: "200 kr - 500 kr", min: 200, max: 500 },
  { id: "500-1000", label: "500 kr - 1 000 kr", min: 500, max: 1000 },
  { id: "o1000", label: "Över 1 000 kr", min: 1000, max: null },
];

/* SHEIN-liknande 12×12px kryssruta */
function SheinCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none group">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={onChange}
        className={`w-3 h-3 shrink-0 border flex items-center justify-center transition-colors cursor-pointer ${
          checked
            ? "bg-[#222] border-[#222] text-white"
            : "bg-white border-[#ccc] group-hover:border-[#222]"
        }`}
      >
        {checked && <Check className="w-2.5 h-2.5" strokeWidth={3} aria-hidden="true" />}
      </button>
      <span className="text-xs leading-4 text-[#222] truncate">{label}</span>
    </label>
  );
}

/* SHEIN-liknande varukorgsikon med plus (+) */
function CartPlusIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 4h2.2l1.8 9.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.45-1.15L20.5 7H6.2" />
      <circle cx="9.5" cy="19.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="17" cy="19.5" r="1.3" fill="currentColor" stroke="none" />
      <path d="M13 8.5v4" strokeWidth="1.6" />
      <path d="M11 10.5h4" strokeWidth="1.6" />
    </svg>
  );
}

function FilterAccordion({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="pt-5 pb-4 border-b border-[#f0f0f0]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full min-h-[18px] flex items-center justify-between text-left cursor-pointer"
      >
        <h3 className="text-sm font-bold leading-[1.125] text-[#222]">
          {title}
        </h3>
        {open ? (
          <Minus className="w-4 h-4 text-[#222]" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Plus className="w-4 h-4 text-[#222]" strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
      {open && <div className="mt-2.5">{children}</div>}
    </div>
  );
}

const SheinProductCard = memo(function SheinProductCard({
  product,
  fallbackCategoryName,
  fallbackCategorySlug,
  section = "default",
}: {
  product: Product;
  fallbackCategoryName?: string | null;
  fallbackCategorySlug?: string | null;
  section?: ProductCardSection;
}) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const { formatPrice, formatPriceParts, t } = useLocale();
  const [added, setAdded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [hoveredVariant, setHoveredVariant] = useState<string | null>(null);
  const productHref = `/products/${product.slug}`;

  const currentProduct = hoveredVariant
    ? product.variants?.find((v) => v.id === hoveredVariant) || product
    : product;

  const image =
    currentProduct.images && currentProduct.images.length > 0
      ? currentProduct.images[0].url
      : `https://picsum.photos/seed/${currentProduct.slug}/400/533`;

  const hoverImage =
    !hoveredVariant && product.images && product.images.length > 1
      ? product.images[1].url
      : null;

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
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
  };

  const { hasDiscount, discountPercent: discount } =
    getProductPricing(currentProduct);
  const desktopBadge = getDesktopProductBadge(product, section);
  const priceParts = formatPriceParts(currentProduct.price);

  const hasVariants = product.variants && product.variants.length > 1;
  const trendsMode: "store" | "hashtag" =
    product.id.charCodeAt(product.id.length - 1) % 3 === 0
      ? "hashtag"
      : "store";

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article
      className="product-card-cv shein-card-hover group flex flex-col bg-white lg:bg-transparent p-0 rounded-[6px] lg:rounded-none overflow-hidden lg:overflow-visible"
      onMouseEnter={() => {
        setIsHovered(true);
        prefetchRouteOnce(router, productHref);
      }}
      onTouchStart={() => prefetchRouteOnce(router, productHref)}
      onMouseLeave={() => {
        setIsHovered(false);
        setHoveredVariant(null);
      }}
    >
      {/* 3:4 porträttbild (SHEIN mobil avrundad upptill via kortet + desktop skarpa hörn) */}
      <Link
        href={productHref}
        prefetch={false}
        className="relative block w-full aspect-[3/4] overflow-hidden bg-[#f6f6f6] rounded-none"
      >
        <Image
          src={image}
          alt={currentProduct.name}
          fill
          loading="lazy"
          decoding="async"
          sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
          className={`object-cover shein-img-zoom transition-opacity duration-300 ${
            isHovered && hoverImage && hoverImage !== image
              ? "lg:opacity-0"
              : "opacity-100"
          }`}
        />

        {/* Desktop hover secondary image swap */}
        {isHovered && hoverImage && hoverImage !== image && (
          <Image
            src={hoverImage}
            alt={`${currentProduct.name} - alternativ vy`}
            fill
            decoding="async"
            sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="hidden lg:block object-cover shein-img-zoom opacity-100 transition-opacity duration-300"
          />
        )}

        {/* Desktop-only SHEIN hover Wishlist Heart (top-right) */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? t.removeFromWishlist : t.saveToWishlist}
          className={`hidden lg:flex absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-white/90 items-center justify-center transition-opacity cursor-pointer ${
            wishlisted
              ? "opacity-100 text-[#e21882]"
              : "opacity-0 group-hover:opacity-100 text-[#222222] hover:text-[#e21882]"
          }`}
        >
          <Heart
            className={`w-4 h-4 ${wishlisted ? "fill-[#e21882]" : ""}`}
            strokeWidth={1.75}
          />
        </button>

        {/* Vertikal färgvariant-pill nere till höger */}
        {hasVariants && (
          <div
            className="absolute right-1.5 bottom-1.5 lg:right-2 lg:bottom-2 flex flex-col items-center gap-[3px] lg:gap-1 rounded-full px-[3px] py-[4px] lg:px-1 lg:py-1.5"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.34)",
              border: "0.5px solid rgba(255, 255, 255, 0.35)",
            }}
            onClick={(e) => e.preventDefault()}
          >
            {product.variants!.slice(0, 3).map((variant) => {
              const vImg =
                variant.images && variant.images.length > 0
                  ? variant.images[0].url
                  : `https://picsum.photos/seed/${variant.slug}/40/40`;
              return (
                <span
                  key={variant.id}
                  onMouseEnter={() => setHoveredVariant(variant.id)}
                  onMouseLeave={() => setHoveredVariant(null)}
                  className={`relative block w-[13px] h-[13px] lg:w-3.5 lg:h-3.5 rounded-full overflow-hidden border ${
                    hoveredVariant === variant.id
                      ? "border-white scale-110"
                      : "border-white/80 lg:border-white/70"
                  }`}
                >
                  <Image
                    src={vImg}
                    alt={variant.color || variant.name}
                    fill
                    loading="lazy"
                    decoding="async"
                    sizes="14px"
                    className="object-cover"
                  />
                </span>
              );
            })}
            <span
              className={`${
                product.variants!.length <= 3 ? "hidden lg:inline" : ""
              } text-[9px] lg:text-[10px] leading-none text-white font-medium`}
            >
              {product.variants!.length}
            </span>
          </div>
        )}

        {product.stock === 0 && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#666]">
              {t.soldOut}
            </span>
          </div>
        )}
      </Link>

      {/* Produktinfo (SHEIN mobil & desktop fot med sektionsstyrda etiketter) */}
      <div className="px-2 pt-1.5 pb-2.5 lg:px-0 lg:pt-2 lg:pb-1">
        {/* Mobil-only SHEIN "Trender | Kategori ›"-rad — visas endast i Trender-sektion/filter */}
        {desktopBadge?.variant === "trends" && (
          <MobileSheinTrendsPill
            categoryName={product.category?.name ?? fallbackCategoryName}
            categorySlug={product.category?.slug ?? fallbackCategorySlug}
            productSlug={product.slug}
            mode={trendsMode}
            hideClassName="lg:hidden"
          />
        )}

        <Link
          href={productHref}
          prefetch={false}
          className="flex items-center gap-1 text-[12.5px] lg:text-[13px] leading-[17px] lg:leading-[18px] text-[#222222] group-hover:text-[#000000] hover:underline truncate"
        >
          {desktopBadge && (
            <span
              className={`${
                desktopBadge.variant === "trends"
                  ? "hidden lg:inline-flex"
                  : "inline-flex"
              } shrink-0 items-center text-[10px] leading-[15px] px-[5px] py-[0.5px] rounded-[2px] ${getDesktopBadgeClassName(
                desktopBadge.variant
              )}`}
            >
              {desktopBadge.variant === "trends"
                ? t.trends
                : desktopBadge.variant === "new-arrivals"
                  ? t.newBadge
                  : t.topPick}
            </span>
          )}
          <span className="truncate">{currentProduct.name}</span>
        </Link>

        {/* Mobil: ren SHEIN-prisrad | Desktop: SHEIN pris + original + -%-ram + varukorgspiller */}
        <div className="mt-[5px] lg:mt-1.5 flex items-center justify-between gap-1 lg:gap-2">
          <Link
            href={productHref}
            prefetch={false}
            className="flex items-baseline flex-wrap gap-1.5 min-w-0"
          >
            <span
              className={`inline-flex items-baseline font-extrabold lg:font-bold leading-none lg:leading-5 ${
                hasDiscount ? "text-[#fa6338]" : "text-black lg:text-[#222222]"
              }`}
            >
              {priceParts.prefix && (
                <span className="text-[11px] lg:text-[12px] font-bold mr-[1px]">
                  {priceParts.prefix}
                </span>
              )}
              <span className="text-[17px] lg:text-[16px] tracking-[-0.02em] lg:tracking-tight">
                {priceParts.number}
              </span>
              {priceParts.suffix && (
                <span className="text-[11px] lg:text-[12px] font-bold ml-[1px]">
                  {priceParts.suffix}
                </span>
              )}
            </span>
            {hasDiscount && (
              <>
                <span className="text-[11.5px] lg:text-[12px] font-normal text-[#999] line-through leading-none">
                  {formatPrice(currentProduct.compare_price!)}
                </span>
                {discount !== null && (
                  <span className="hidden lg:inline-flex items-center text-[10.5px] font-semibold text-[#fa6338] border border-[#fa6338] rounded-[2px] px-[4px] leading-[15px]">
                    -{discount}%
                  </span>
                )}
              </>
            )}
          </Link>

          {/* Endast desktop: SHEIN kompakt varukorgspiller */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            aria-label={`Lägg ${product.name} i varukorg`}
            className={`shein-tap hidden lg:flex shrink-0 lg:w-[40px] lg:h-[25px] rounded-full border items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              added
                ? "shein-micro-pop border-[#222222] bg-[#222222] text-white"
                : "border-[#d6d6d6] bg-white text-[#222222] hover:border-[#222222] hover:bg-[#222222] hover:text-white"
            }`}
          >
            {added ? (
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <CartPlusIcon />
            )}
          </button>
        </div>
      </div>
    </article>
  );
});

/*
 * Kategorisida (produktlistning) i exakt SHEIN-stil (uppmätt från shein.se):
 * - 30px toppavstånd från header till brödsmula, 20px till filter/sortering
 * - Vänster fast filterpanel (210px) med 48px Filter-huvud, 12×12px radios/checkboxar
 *   och '+' expanderingsikoner på kategoriraderna
 * - Övre rad: Sortera-ruta (36px, #999 etikett, 24px gap till snabbfilter) +
 *   snabbfilterknappar med 16×16px färgade ikoner (12px gap emellan)
 * - 4-kolumns 3:4 produktrutnät med 8px intern kortpadding (20px visuell bildspalt)
 */
export default function CategoryPageClient({
  category,
  categories,
  products,
  activeSubSlug = null,
  activeSubName = null,
  section = "default",
  initialStripThumbnails,
}: CategoryPageClientProps) {
  const { t, translateCategory } = useLocale();
  const [sortBy, setSortBy] = useState<SortKey>("recommend");
  const [sortOpen, setSortOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INFINITE_PAGE_SIZE);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [pricePreset, setPricePreset] = useState<string | null>(null);
  const [minInput, setMinInput] = useState("");
  const [maxInput, setMaxInput] = useState("");
  const [appliedMin, setAppliedMin] = useState<number | null>(null);
  const [appliedMax, setAppliedMax] = useState<number | null>(null);

  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [onlySale, setOnlySale] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);

  useEffect(() => {
    if (!sortOpen && !mobileFilterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSortOpen(false);
        setMobileFilterOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sortOpen, mobileFilterOpen]);

  /* Extrahera tillgängliga storlekar och färger ur kategorins produkter */
  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.size) set.add(p.size);
      p.variants?.forEach((v) => {
        if (v.size) set.add(v.size);
      });
    });
    return Array.from(set);
  }, [products]);

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.color) set.add(p.color);
      p.variants?.forEach((v) => {
        if (v.color) set.add(v.color);
      });
    });
    return Array.from(set);
  }, [products]);

  const hasActiveFilters =
    pricePreset !== null ||
    appliedMin !== null ||
    appliedMax !== null ||
    selectedSizes.length > 0 ||
    selectedColors.length > 0 ||
    onlySale ||
    onlyInStock ||
    onlyFeatured;

  const clearAllFilters = () => {
    setPricePreset(null);
    setMinInput("");
    setMaxInput("");
    setAppliedMin(null);
    setAppliedMax(null);
    setSelectedSizes([]);
    setSelectedColors([]);
    setOnlySale(false);
    setOnlyInStock(false);
    setOnlyFeatured(false);
  };

  const toggleItem = (list: string[], value: string) =>
    list.includes(value) ? list.filter((i) => i !== value) : [...list, value];

  const handleSelectPreset = (presetId: string) => {
    if (pricePreset === presetId) {
      setPricePreset(null);
      setAppliedMin(null);
      setAppliedMax(null);
      return;
    }
    const preset = PRICE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPricePreset(presetId);
    setMinInput("");
    setMaxInput("");
    setAppliedMin(preset.min);
    setAppliedMax(preset.max);
  };

  const handleApplyCustomPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const minVal = minInput.trim() === "" ? null : Number(minInput);
    const maxVal = maxInput.trim() === "" ? null : Number(maxInput);
    setPricePreset(null);
    setAppliedMin(minVal !== null && !Number.isNaN(minVal) ? minVal : null);
    setAppliedMax(maxVal !== null && !Number.isNaN(maxVal) ? maxVal : null);
  };

  const filteredProducts = useMemo(() => {
    const hasRealDiscountProducts = products.some(
      (p) => p.compare_price !== null && p.compare_price > p.price
    );
    const dealPriceThreshold = (() => {
      if (hasRealDiscountProducts || products.length === 0) return Infinity;
      const sortedPrices = products
        .map((p) => p.price)
        .filter((price) => price > 0)
        .sort((a, b) => a - b);
      if (sortedPrices.length === 0) return Infinity;
      return sortedPrices[Math.floor(sortedPrices.length * 0.5)] ?? Infinity;
    })();

    const list = products.filter((p) => {
      if (appliedMin !== null && p.price < appliedMin) return false;
      if (appliedMax !== null && p.price > appliedMax) return false;
      if (onlySale) {
        if (hasRealDiscountProducts) {
          if (!(p.compare_price && p.compare_price > p.price)) return false;
        } else if (p.price <= 0 || p.price > dealPriceThreshold) {
          return false;
        }
      }
      if (onlyInStock && p.stock <= 0) return false;
      if (onlyFeatured && p.is_featured !== 1) return false;

      if (selectedSizes.length > 0) {
        const sizeMatch =
          (p.size !== null && selectedSizes.includes(p.size)) ||
          Boolean(
            p.variants?.some((v) => v.size !== null && selectedSizes.includes(v.size))
          );
        if (!sizeMatch) return false;
      }

      if (selectedColors.length > 0) {
        const colorMatch =
          (p.color !== null && selectedColors.includes(p.color)) ||
          Boolean(
            p.variants?.some(
              (v) => v.color !== null && selectedColors.includes(v.color)
            )
          );
        if (!colorMatch) return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "popular":
        sorted.sort((a, b) => b.is_featured - a.is_featured);
        break;
      case "newest":
        sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
        break;
      case "price_asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      default:
        break;
    }
    return sorted;
  }, [
    products,
    appliedMin,
    appliedMax,
    onlySale,
    onlyInStock,
    onlyFeatured,
    selectedSizes,
    selectedColors,
    sortBy,
  ]);

  const [prevFilterKey, setPrevFilterKey] = useState(
    `${category.slug}|${activeSubSlug ?? ""}|${filteredProducts.length}|${sortBy}`
  );
  const currentFilterKey = `${category.slug}|${activeSubSlug ?? ""}|${filteredProducts.length}|${sortBy}`;
  if (currentFilterKey !== prevFilterKey) {
    setPrevFilterKey(currentFilterKey);
    setVisibleCount(INFINITE_PAGE_SIZE);
  }

  const handleLoadMore = useCallback(() => {
    setVisibleCount((c) => Math.min(c + INFINITE_PAGE_SIZE, filteredProducts.length));
  }, [filteredProducts.length]);

  const currentSortLabel =
    t[SORT_OPTIONS.find((o) => o.value === sortBy)?.labelKey ?? "recommended"];
  const mobileCategoryGroup = useMemo(
    () => findCategoryGroupForSlug(category.slug),
    [category.slug]
  );

  const mobileStripThumbs = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!mobileCategoryGroup || mobileCategoryGroup.subcategories.length <= 1) {
      return map;
    }
    if (
      initialStripThumbnails &&
      Object.keys(initialStripThumbnails).length > 0
    ) {
      map.set("__all__", initialStripThumbnails.__all__ ?? []);
      for (const sub of mobileCategoryGroup.subcategories) {
        map.set(sub.id, initialStripThumbnails[sub.id] ?? []);
      }
      return map;
    }
    const usedUrls = new Set<string>();
    const usedProductIds = new Set<string>();
    map.set(
      "__all__",
      pickThumbnailCandidatesForCategorySlug(
        products,
        mobileCategoryGroup.slug,
        undefined,
        usedUrls,
        usedProductIds,
        4
      )
    );
    for (const sub of mobileCategoryGroup.subcategories) {
      map.set(
        sub.id,
        pickThumbnailCandidatesForCategorySlug(
          products,
          sub.matchSlug,
          sub.parentSlug,
          usedUrls,
          usedProductIds,
          4
        )
      );
    }
    return map;
  }, [mobileCategoryGroup, initialStripThumbnails, products]);

  const renderFilterContent = (showTitleRow: boolean) => (
    <div>
      {/* Övre rubrikrad: Filter + Rensa alla (48px höjd som på SHEIN) */}
      {showTitleRow && (
        <div className="flex items-center justify-between pt-[10px] pb-[20px] min-h-[48px] border-b border-[#ebebeb]">
          <span className="text-sm font-bold leading-none text-[#222]">
            {t.filter}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs text-[#2d68a8] hover:underline cursor-pointer"
            >
              {t.clearFilters}
            </button>
          )}
        </div>
      )}

      {/* Kategori (12×12px radioknappar + '+' ikon till höger + '+ Visa fler' som på SHEIN) */}
      {categories.length > 0 && (() => {
        const categoryItems = [
          ...categories.map((cat) => ({
            id: cat.id,
            name: translateCategory(cat.name),
            href: `/category/${cat.slug}`,
            isCurrent: cat.slug === category.slug,
          })),
          ...EXTRA_MAIN_CATEGORIES.filter(
            (extra) => !categories.some((c) => c.slug === extra.slug)
          ).map((extra) => ({
            id: extra.id,
            name: translateCategory(extra.name),
            href: `/category/${extra.targetSlug}`,
            isCurrent: false,
          })),
        ];
        const visibleCategoryItems = showAllCategories
          ? categoryItems
          : categoryItems.slice(0, 6);

        return (
          <FilterAccordion title={t.category} defaultOpen>
            <ul className="space-y-2 text-xs text-[#222]">
              {visibleCategoryItems.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={cat.href}
                    className={`flex items-center justify-between gap-2 py-0.5 hover:text-black ${
                      cat.isCurrent ? "font-bold text-black" : "text-[#444]"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-3 h-3 rounded-full border flex items-center justify-center shrink-0 ${
                          cat.isCurrent ? "border-[#222]" : "border-[#ccc]"
                        }`}
                      >
                        {cat.isCurrent && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#222]" />
                        )}
                      </span>
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <Plus
                      className="w-3.5 h-3.5 shrink-0 text-[#aeaeae]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            {categoryItems.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllCategories((v) => !v)}
                className="mt-2 ml-[20px] text-xs font-bold text-[#222] hover:underline cursor-pointer"
              >
                {showAllCategories ? "−" : `+ ${t.viewMore}`}
              </button>
            )}
          </FilterAccordion>
        );
      })()}

      {/* Storlek */}
      {availableSizes.length > 0 && (
        <FilterAccordion title={t.size} defaultOpen>
          <div className="grid grid-cols-2 gap-x-2 gap-y-2">
            {availableSizes.map((size) => (
              <SheinCheckbox
                key={size}
                label={size}
                checked={selectedSizes.includes(size)}
                onChange={() =>
                  setSelectedSizes((prev) => toggleItem(prev, size))
                }
              />
            ))}
          </div>
        </FilterAccordion>
      )}

      {/* Färg */}
      {availableColors.length > 0 && (
        <FilterAccordion title={t.color} defaultOpen>
          <ul className="space-y-2">
            {availableColors.map((color) => (
              <li key={color}>
                <SheinCheckbox
                  label={color}
                  checked={selectedColors.includes(color)}
                  onChange={() =>
                    setSelectedColors((prev) => toggleItem(prev, color))
                  }
                />
              </li>
            ))}
          </ul>
        </FilterAccordion>
      )}

      {/* Prisintervall */}
      <FilterAccordion title={t.price} defaultOpen={false}>
        <ul className="space-y-2 text-xs text-black">
          {PRICE_PRESETS.map((preset) => {
            const active = pricePreset === preset.id;
            return (
              <li key={preset.id}>
                <button
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  <span
                    className={`w-3 h-3 rounded-full border flex items-center justify-center shrink-0 ${
                      active ? "border-[#222]" : "border-[#ccc]"
                    }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-[#222]" />}
                  </span>
                  <span>{preset.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <form onSubmit={handleApplyCustomPrice} className="mt-3 flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder="Min"
            aria-label="Min"
            className="w-full min-w-0 h-7 px-2 border border-[#e5e5e5] text-xs text-[#222] outline-none focus:border-[#222]"
          />
          <span className="text-xs text-[#999]">-</span>
          <input
            type="number"
            min={0}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder="Max"
            aria-label="Max"
            className="w-full min-w-0 h-7 px-2 border border-[#e5e5e5] text-xs text-[#222] outline-none focus:border-[#222]"
          />
          <button
            type="submit"
            className="h-7 px-2.5 bg-[#222] text-white text-xs font-bold hover:bg-[#444] cursor-pointer shrink-0"
          >
            OK
          </button>
        </form>
      </FilterAccordion>

      {/* Erbjudande & lager */}
      <FilterAccordion title={t.deals} defaultOpen>
        <ul className="space-y-2">
          <li>
            <SheinCheckbox
              label={t.saleShort}
              checked={onlySale}
              onChange={() => setOnlySale((v) => !v)}
            />
          </li>
          <li>
            <SheinCheckbox
              label={t.inStock}
              checked={onlyInStock}
              onChange={() => setOnlyInStock((v) => !v)}
            />
          </li>
          <li>
            <SheinCheckbox
              label={t.topPick}
              checked={onlyFeatured}
              onChange={() => setOnlyFeatured((v) => !v)}
            />
          </li>
        </ul>
      </FilterAccordion>
    </div>
  );

  return (
    <div
      className="bg-white min-h-screen text-[#222]"
      style={{ fontFamily: "Muli, Arial, Helvetica, sans-serif" }}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-[50px] pt-2 lg:pt-[30px] pb-14">
        {/* Brödsmula (SHEIN: 14px, 30px toppavstånd, #767676 länkar, #222 aktiv) */}
        <nav
          aria-label="Brödsmula"
          className="hidden lg:flex items-center text-sm leading-4 text-[#767676] mb-5"
        >
          <Link
            href="/"
            className="border-b border-transparent hover:text-[#222] hover:border-[#222] transition-colors"
          >
            {t.home}
          </Link>
          <span className="mx-2 text-[#767676]" aria-hidden="true">
            /
          </span>
          <Link
            href="/categories"
            className="border-b border-transparent hover:text-[#222] hover:border-[#222] transition-colors"
          >
            {t.categories}
          </Link>
          <span className="mx-2 text-[#767676]" aria-hidden="true">
            /
          </span>
          {activeSubName ? (
            <>
              <Link
                href={`/category/${category.slug}`}
                className="border-b border-transparent hover:text-[#222] hover:border-[#222] transition-colors"
              >
                {translateCategory(category.name)}
              </Link>
              <span className="mx-2 text-[#767676]" aria-hidden="true">
                /
              </span>
              <span className="text-[#222] border-b border-transparent">
                {translateCategory(activeSubName)}
              </span>
            </>
          ) : (
            <span className="text-[#222] border-b border-transparent">
              {translateCategory(category.name)}
            </span>
          )}
        </nav>

        {/* ═══════════════════════════════════════════════════════════
            MOBILE-ONLY SHEIN SUBCATEGORY CIRCULAR STRIP (< lg)
            Modeled directly on m.shein.se subcategory navigation strip
            ═══════════════════════════════════════════════════════════ */}
        {mobileCategoryGroup && mobileCategoryGroup.subcategories.length > 1 && (
          <div
            role="navigation"
            aria-label="Underkategorier"
            className="lg:hidden -mx-4 px-3 pt-1 pb-2.5 flex items-start gap-3 overflow-x-auto scrollbar-none bg-white"
          >
            {/* "Alla" chip for the parent category */}
            {(() => {
              const allActive =
                category.slug === mobileCategoryGroup.slug && !activeSubSlug;
              const allUrls = mobileStripThumbs.get("__all__") ?? [];
              return (
                <Link
                  href={mobileCategoryGroup.href}
                  className="shrink-0 w-[62px] flex flex-col items-center text-center shein-tap"
                >
                  <div
                    className={`relative w-[52px] h-[52px] rounded-full overflow-hidden bg-[#f5f4f2] flex items-center justify-center transition-all ${
                      allActive
                        ? "ring-2 ring-[#000000] ring-offset-1"
                        : "border border-[#eceae6]"
                    }`}
                  >
                    <CategoryCircleImage
                      urls={allUrls}
                      alt={translateCategory(mobileCategoryGroup.name)}
                      slug={mobileCategoryGroup.slug}
                      sizes="52px"
                      fallback={
                        <LayoutGrid className="w-5 h-5 text-[#666666]" />
                      }
                    />
                  </div>
                  <span
                    className={`mt-1 text-[10.5px] leading-[1.2] line-clamp-2 ${
                      allActive
                        ? "font-bold text-[#000000]"
                        : "font-normal text-[#444444]"
                    }`}
                  >
                    {t.viewAll.split(" ")[0]}
                  </span>
                </Link>
              );
            })()}

            {mobileCategoryGroup.subcategories.map((sub) => {
              const isSubActive =
                (sub.parentSlug
                  ? category.slug === sub.parentSlug &&
                    activeSubSlug === sub.matchSlug
                  : category.slug === sub.matchSlug && !activeSubSlug);
              const subUrls = mobileStripThumbs.get(sub.id) ?? [];

              return (
                <Link
                  key={sub.id}
                  href={sub.href}
                  className="shrink-0 w-[62px] flex flex-col items-center text-center shein-tap"
                >
                  <div
                    className={`relative w-[52px] h-[52px] rounded-full overflow-hidden bg-[#f5f4f2] flex items-center justify-center transition-all ${
                      isSubActive
                        ? "ring-2 ring-[#000000] ring-offset-1"
                        : "border border-[#eceae6]"
                    }`}
                  >
                    <CategoryCircleImage
                      urls={subUrls}
                      alt={translateCategory(sub.name)}
                      slug={sub.matchSlug}
                      sizes="52px"
                      fallback={
                        <LayoutGrid className="w-5 h-5 text-[#999999]" />
                      }
                    />
                  </div>
                  <span
                    className={`mt-1 text-[10.5px] leading-[1.2] line-clamp-2 ${
                      isSubActive
                        ? "font-bold text-[#000000]"
                        : "font-normal text-[#444444]"
                    }`}
                  >
                    {translateCategory(sub.name)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Huvudlayout: vänster filterpanel + höger produktrutnät */}
        <div className="flex items-start">
          {/* Desktop vänster filterpanel (210px bred + tunn höger avdelare) */}
          <aside
            aria-label="Produktfilter"
            className="hidden lg:block w-[210px] shrink-0 pr-[25px] sticky top-4 max-h-[calc(100vh-32px)] overflow-y-auto border-r border-[#f2f2f2]"
          >
            {renderFilterContent(true)}
          </aside>

          {/* Höger innehåll */}
          <div className="flex-1 min-w-0 lg:pl-5">
            {/* ═══════════════════════════════════════════════════════════
                MOBILE-ONLY SHEIN 4-COLUMN SORT BAR + FILTER PILLS (< lg)
                ═══════════════════════════════════════════════════════════ */}
            <div className="lg:hidden -mx-4 mb-2.5 bg-white">
              <div className="relative h-[38px] px-2 border-y border-[#f0f0f0] grid grid-cols-4 items-center text-[12px]">
                <button
                  type="button"
                  onClick={() => setSortOpen((o) => !o)}
                  aria-haspopup="listbox"
                  aria-expanded={sortOpen}
                  className={`flex items-center justify-center gap-0.5 truncate px-1 cursor-pointer ${
                    sortBy === "recommend" || sortBy === "newest"
                      ? "font-bold text-[#000000]"
                      : "text-[#444444]"
                  }`}
                >
                  <span className="truncate">
                    {sortBy === "newest" ? t.newIn : t.recommended}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                      sortOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSortBy("popular");
                    setSortOpen(false);
                  }}
                  className={`flex items-center justify-center px-1 cursor-pointer ${
                    sortBy === "popular"
                      ? "font-bold text-[#000000]"
                      : "text-[#444444]"
                  }`}
                >
                  {t.popular}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSortBy((prev) =>
                      prev === "price_asc" ? "price_desc" : "price_asc"
                    );
                    setSortOpen(false);
                  }}
                  className={`flex items-center justify-center gap-0.5 px-1 cursor-pointer ${
                    sortBy === "price_asc" || sortBy === "price_desc"
                      ? "font-bold text-[#000000]"
                      : "text-[#444444]"
                  }`}
                >
                  <span>{t.price}</span>
                  <ArrowUpDown className="w-3 h-3 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="flex items-center justify-center gap-1 px-1 border-l border-[#ececec] text-[#222222] font-medium cursor-pointer"
                >
                  <span>{t.filter}</span>
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {hasActiveFilters && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fa6338]" />
                  )}
                </button>

                {sortOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setSortOpen(false)}
                    />
                    <ul
                      role="listbox"
                      className="absolute left-0 right-0 top-full bg-white border-b border-[#e5e5e5] shadow-[0_8px_20px_rgba(0,0,0,0.12)] z-20"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <li key={opt.value}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={sortBy === opt.value}
                            onClick={() => {
                              setSortBy(opt.value);
                              setSortOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-4 py-3 text-left text-[12.5px] border-t border-[#f6f6f6] cursor-pointer ${
                              sortBy === opt.value
                                ? "font-bold text-[#000000] bg-[#fafafa]"
                                : "text-[#444444]"
                            }`}
                          >
                            <span>{t[opt.labelKey]}</span>
                            {sortBy === opt.value && (
                              <Check className="w-4 h-4 text-[#000000]" />
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              {/* Horizontal Quick-Filter Pills (SHEIN m.shein.se style) */}
              <div className="px-3 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
                <button
                  type="button"
                  onClick={() => setOnlySale((v) => !v)}
                  className={`shrink-0 h-7 px-2.5 rounded-[4px] text-[11.5px] flex items-center gap-1 transition-colors cursor-pointer ${
                    onlySale
                      ? "bg-[#222222] text-white font-bold"
                      : "bg-[#f6f6f6] text-[#222222]"
                  }`}
                >
                  <Tag
                    className={`w-3 h-3 ${
                      onlySale ? "text-white" : "text-[#e8485a]"
                    }`}
                  />
                  <span>{t.saleShort}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyInStock((v) => !v)}
                  className={`shrink-0 h-7 px-2.5 rounded-[4px] text-[11.5px] flex items-center gap-1 transition-colors cursor-pointer ${
                    onlyInStock
                      ? "bg-[#222222] text-white font-bold"
                      : "bg-[#f6f6f6] text-[#222222]"
                  }`}
                >
                  <Truck
                    className={`w-3 h-3 ${
                      onlyInStock ? "text-white" : "text-[#0096AD]"
                    }`}
                  />
                  <span>{t.inStock}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyFeatured((v) => !v)}
                  className={`shrink-0 h-7 px-2.5 rounded-[4px] text-[11.5px] flex items-center gap-1 transition-colors cursor-pointer ${
                    onlyFeatured
                      ? "bg-[#222222] text-white font-bold"
                      : "bg-[#f6f6f6] text-[#222222]"
                  }`}
                >
                  <Sparkles
                    className={`w-3 h-3 ${
                      onlyFeatured ? "text-white" : "text-[#7c3aed]"
                    }`}
                  />
                  <span
                    className={
                      onlyFeatured
                        ? "font-bold"
                        : "italic font-bold text-[#7c3aed]"
                    }
                  >
                    {t.trends}
                  </span>
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="shrink-0 h-7 px-2.5 rounded-[4px] text-[11.5px] bg-[#fff3ef] text-[#fa6338] font-semibold cursor-pointer"
                  >
                    {t.clearFilters}
                  </button>
                )}
              </div>
            </div>

            {/* DESKTOP Sorterings- och snabbfilterrad */}
            <div className="hidden lg:flex flex-wrap items-center mb-3 lg:pl-2">
              {/* Mobil: öppna filterpanel */}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden h-9 px-3 mr-3 mb-2 sm:mb-0 border border-[#e5e5e5] bg-white text-xs text-[#222] flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.filter}</span>
                {hasActiveFilters && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#fa6338]" />
                )}
              </button>

              {/* Sortera-dropdown */}
              <div className="relative mr-3 sm:mr-6 mb-2 sm:mb-0">
                <button
                  type="button"
                  onClick={() => setSortOpen((o) => !o)}
                  aria-haspopup="listbox"
                  aria-expanded={sortOpen}
                  className="h-9 min-w-[168px] px-2.5 border border-[#e5e5e5] bg-white flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span className="flex items-center">
                    <span className="text-[#999] mr-2">{t.sortBy}</span>
                    <span className="font-bold text-[#222]">
                      {currentSortLabel}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#666] transition-transform ${
                      sortOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {sortOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setSortOpen(false)}
                    />
                    <ul
                      role="listbox"
                      className="absolute left-0 top-full mt-1 w-full min-w-[190px] bg-white border border-[#e5e5e5] shadow-[0_4px_12px_rgba(0,0,0,0.08)] z-20"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <li key={opt.value}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={sortBy === opt.value}
                            onClick={() => {
                              setSortBy(opt.value);
                              setSortOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 text-xs hover:bg-[#f6f6f6] transition-colors cursor-pointer ${
                              sortBy === opt.value
                                ? "font-bold text-[#222]"
                                : "text-[#444]"
                            }`}
                          >
                            {t[opt.labelKey]}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              {/* Snabbfilter-knappar med färgade 16×16px ikoner som på SHEIN */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setOnlySale((v) => !v)}
                  className={`h-9 pl-2.5 pr-3 text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                    onlySale
                      ? "bg-[#222] text-white font-bold"
                      : "bg-[#f6f6f6] text-[#666] hover:bg-[#ebebeb]"
                  }`}
                >
                  <Tag
                    className={`w-3.5 h-3.5 ${
                      onlySale ? "text-white" : "text-[#e8485a]"
                    }`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{t.saleShort}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyInStock((v) => !v)}
                  className={`h-9 pl-2.5 pr-3 text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                    onlyInStock
                      ? "bg-[#222] text-white font-bold"
                      : "bg-[#f6f6f6] text-[#666] hover:bg-[#ebebeb]"
                  }`}
                >
                  <Truck
                    className={`w-3.5 h-3.5 ${
                      onlyInStock ? "text-white" : "text-[#0096AD]"
                    }`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{t.inStock}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyFeatured((v) => !v)}
                  className={`h-9 pl-2.5 pr-3 text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                    onlyFeatured
                      ? "bg-[#222] text-white font-bold"
                      : "bg-[#f6f6f6] text-[#666] hover:bg-[#ebebeb]"
                  }`}
                >
                  <Sparkles
                    className={`w-3.5 h-3.5 ${
                      onlyFeatured ? "text-white" : "text-[#7c3aed]"
                    }`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span
                    className={
                      onlyFeatured
                        ? "font-bold"
                        : "italic font-bold text-[#7c3aed]"
                    }
                  >
                    {t.topPick}
                  </span>
                </button>
              </div>
            </div>

            {/* Produktrutnät */}
            {filteredProducts.length === 0 ? (
              <SheinEmptyProductsState
                title={t.noProductsFound}
                subtitle={hasActiveFilters ? t.noMatchingFilters : undefined}
                actionLabel={hasActiveFilters ? t.clearFilters : t.goBack}
                onAction={hasActiveFilters ? clearAllFilters : undefined}
              />
            ) : (
              <div className="-mx-4 sm:-mx-6 lg:mx-0 bg-[#f6f6f6] lg:bg-transparent px-1.5 py-2 lg:p-0">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-1.5 lg:gap-x-4 gap-y-2 lg:gap-y-6">
                  {filteredProducts.slice(0, visibleCount).map((product) => {
                    const effectiveSection: ProductCardSection = onlyFeatured
                      ? "trends"
                      : sortBy === "newest"
                        ? "new-arrivals"
                        : onlySale
                          ? "sale"
                          : section;
                    return (
                      <SheinProductCard
                        key={product.id}
                        product={product}
                        fallbackCategoryName={activeSubName || category.name}
                        fallbackCategorySlug={category.slug}
                        section={effectiveSection}
                      />
                    );
                  })}
                </div>
                <InfiniteScrollSentinel
                  shown={Math.min(visibleCount, filteredProducts.length)}
                  total={filteredProducts.length}
                  onLoadMore={handleLoadMore}
                  maxAutoLoads={5}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobil filter-drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] bg-white h-full overflow-y-auto px-4 pb-8 pt-4">
            <div className="flex items-center justify-between pb-4 border-b border-[#ebebeb]">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-[#222]">{t.filter}</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs text-[#2d68a8] hover:underline cursor-pointer"
                  >
                    {t.clearFilters}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label={t.close}
                className="p-1 text-[#222] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFilterContent(false)}
          </div>
        </div>
      )}
    </div>
  );
}
