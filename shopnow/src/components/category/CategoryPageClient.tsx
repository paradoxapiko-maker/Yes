"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChevronDown,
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
import { EXTRA_MAIN_CATEGORIES } from "@/lib/extraCategories";
import LoadMoreButton, { PRODUCT_PAGE_SIZE } from "@/components/product/LoadMoreButton";

interface CategoryPageClientProps {
  category: Category;
  categories: Category[];
  products: Product[];
}

type SortKey =
  | "recommend"
  | "popular"
  | "newest"
  | "price_asc"
  | "price_desc";

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "recommend", label: "Rekommenderat" },
  { value: "popular", label: "Populärast" },
  { value: "newest", label: "Nyheter" },
  { value: "price_asc", label: "Pris: lågt till högt" },
  { value: "price_desc", label: "Pris: högt till lågt" },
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

function SheinProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);
  const [hoveredVariant, setHoveredVariant] = useState<string | null>(null);

  const currentProduct = hoveredVariant
    ? product.variants?.find((v) => v.id === hoveredVariant) || product
    : product;

  const image =
    currentProduct.images && currentProduct.images.length > 0
      ? currentProduct.images[0].url
      : `https://picsum.photos/seed/${currentProduct.slug}/400/533`;

  const hasDiscount =
    product.compare_price !== null && product.compare_price > product.price;
  const discount = hasDiscount
    ? Math.round(
        ((product.compare_price! - product.price) / product.compare_price!) * 100
      )
    : null;

  const hasVariants = product.variants && product.variants.length > 1;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article className="group flex flex-col bg-white p-2">
      {/* 3:4 porträttbild med skarpa hörn (SHEIN-stil) */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block w-full aspect-[3/4] overflow-hidden bg-[#f6f6f6]"
      >
        <Image
          src={image}
          alt={currentProduct.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
          className="object-cover"
          unoptimized
          key={currentProduct.id}
        />

        {/* Vertikal färgvariant-pill nere till höger */}
        {hasVariants && (
          <div
            className="absolute right-2 bottom-2 flex flex-col items-center gap-1 rounded-full px-1 py-1.5"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.3)",
              border: "0.5px solid rgba(255, 255, 255, 0.3)",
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
                  className={`relative block w-3.5 h-3.5 rounded-full overflow-hidden border ${
                    hoveredVariant === variant.id
                      ? "border-white scale-110"
                      : "border-white/70"
                  }`}
                >
                  <Image
                    src={vImg}
                    alt={variant.color || variant.name}
                    fill
                    sizes="14px"
                    className="object-cover"
                    unoptimized
                  />
                </span>
              );
            })}
            <span className="text-[10px] leading-none text-white font-medium">
              {product.variants!.length}
            </span>
          </div>
        )}

        {product.stock === 0 && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#666]">
              Slutsåld
            </span>
          </div>
        )}
      </Link>

      {/* Produkttitel (14px, 6px toppavstånd, inline-taggar + rabattbadge före namnet som på SHEIN) */}
      <div className="pt-1.5">
        <Link
          href={`/products/${product.slug}`}
          className="flex items-center gap-1 text-sm leading-4 text-black hover:text-[#222] hover:underline truncate"
        >
          {product.is_featured === 1 && (
            <span className="shrink-0 bg-[#0096AD] text-white text-[11px] font-medium leading-4 px-1">
              Toppval
            </span>
          )}
          {discount && (
            <span className="shrink-0 bg-[#FFECE9] text-[#fa6338] text-[11px] font-bold leading-4 px-1 rounded-[2px]">
              -{discount}%
            </span>
          )}
          <span className="truncate">{product.name}</span>
        </Link>

        {/* Pris + kompakt pillformad varukorgsknapp (42×26px med cart+ ikon) */}
        <div className="mt-1 flex items-center justify-between gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="flex items-baseline flex-wrap gap-1.5 min-w-0"
          >
            <span
              className={`font-bold leading-5 ${
                hasDiscount ? "text-[#fa6338]" : "text-black"
              }`}
            >
              <span className="text-[17px]">
                {product.price.toLocaleString("sv-SE")}
              </span>
              <span className="text-xs font-bold">kr</span>
            </span>
            {hasDiscount && (
              <span className="text-xs font-normal text-[#999] line-through">
                {product.compare_price!.toLocaleString("sv-SE")}kr
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            aria-label={`Lägg ${product.name} i varukorg`}
            className={`shrink-0 w-[42px] h-[26px] rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              added
                ? "border-[#222] bg-[#222] text-white"
                : "border-[#222] bg-white text-[#222] hover:bg-[#f6f6f6]"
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
}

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
}: CategoryPageClientProps) {
  const [sortBy, setSortBy] = useState<SortKey>("recommend");
  const [sortOpen, setSortOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PRODUCT_PAGE_SIZE);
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
    const list = products.filter((p) => {
      if (appliedMin !== null && p.price < appliedMin) return false;
      if (appliedMax !== null && p.price > appliedMax) return false;
      if (onlySale && !(p.compare_price && p.compare_price > p.price)) return false;
      if (onlyInStock && p.stock <= 0) return false;
      if (onlyFeatured && p.is_featured !== 1) return false;

      if (selectedSizes.length > 0) {
        const productSizes = new Set<string>();
        if (p.size) productSizes.add(p.size);
        p.variants?.forEach((v) => {
          if (v.size) productSizes.add(v.size);
        });
        if (!selectedSizes.some((s) => productSizes.has(s))) return false;
      }

      if (selectedColors.length > 0) {
        const productColors = new Set<string>();
        if (p.color) productColors.add(p.color);
        p.variants?.forEach((v) => {
          if (v.color) productColors.add(v.color);
        });
        if (!selectedColors.some((c) => productColors.has(c))) return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "popular":
        sorted.sort((a, b) => b.is_featured - a.is_featured);
        break;
      case "newest":
        sorted.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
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

  useEffect(() => {
    setVisibleCount(PRODUCT_PAGE_SIZE);
  }, [category.slug, filteredProducts]);

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? "Rekommenderat";

  const renderFilterContent = (showTitleRow: boolean) => (
    <div>
      {/* Övre rubrikrad: Filter + Rensa alla (48px höjd som på SHEIN) */}
      {showTitleRow && (
        <div className="flex items-center justify-between pt-[10px] pb-[20px] min-h-[48px] border-b border-[#ebebeb]">
          <span className="text-sm font-bold leading-none text-[#222]">Filter</span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs text-[#2d68a8] hover:underline cursor-pointer"
            >
              Rensa alla
            </button>
          )}
        </div>
      )}

      {/* Kategori (12×12px radioknappar + '+' ikon till höger + '+ Visa fler' som på SHEIN) */}
      {categories.length > 0 && (() => {
        const categoryItems = [
          ...categories.map((cat) => ({
            id: cat.id,
            name: cat.name,
            href: `/category/${cat.slug}`,
            isCurrent: cat.slug === category.slug,
          })),
          ...EXTRA_MAIN_CATEGORIES.filter(
            (extra) => !categories.some((c) => c.slug === extra.slug)
          ).map((extra) => ({
            id: extra.id,
            name: extra.name,
            href: `/category/${extra.targetSlug}`,
            isCurrent: false,
          })),
        ];
        const visibleCategoryItems = showAllCategories
          ? categoryItems
          : categoryItems.slice(0, 6);

        return (
          <FilterAccordion title="Kategori" defaultOpen>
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
                {showAllCategories ? "− Visa färre" : "+ Visa fler"}
              </button>
            )}
          </FilterAccordion>
        );
      })()}

      {/* Storlek */}
      {availableSizes.length > 0 && (
        <FilterAccordion title="Storlek" defaultOpen>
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
        <FilterAccordion title="Färg" defaultOpen>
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

      {/* Prisintervall (SEK) */}
      <FilterAccordion title="Pris (SEK)" defaultOpen={false}>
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
            aria-label="Lägsta pris"
            className="w-full min-w-0 h-7 px-2 border border-[#e5e5e5] text-xs text-[#222] outline-none focus:border-[#222]"
          />
          <span className="text-xs text-[#999]">-</span>
          <input
            type="number"
            min={0}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder="Max"
            aria-label="Högsta pris"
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
      <FilterAccordion title="Erbjudande" defaultOpen>
        <ul className="space-y-2">
          <li>
            <SheinCheckbox
              label="På rea"
              checked={onlySale}
              onChange={() => setOnlySale((v) => !v)}
            />
          </li>
          <li>
            <SheinCheckbox
              label="I lager"
              checked={onlyInStock}
              onChange={() => setOnlyInStock((v) => !v)}
            />
          </li>
          <li>
            <SheinCheckbox
              label="Utvalda"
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
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-[50px] pt-5 lg:pt-[30px] pb-14">
        {/* Brödsmula (SHEIN: 14px, 30px toppavstånd, #767676 länkar, #222 aktiv) */}
        <nav
          aria-label="Brödsmula"
          className="flex items-center text-sm leading-4 text-[#767676] mb-5"
        >
          <Link
            href="/"
            className="border-b border-transparent hover:text-[#222] hover:border-[#222] transition-colors"
          >
            Hem
          </Link>
          <span className="mx-2 text-[#767676]" aria-hidden="true">
            /
          </span>
          <Link
            href="/categories"
            className="border-b border-transparent hover:text-[#222] hover:border-[#222] transition-colors"
          >
            Kategorier
          </Link>
          <span className="mx-2 text-[#767676]" aria-hidden="true">
            /
          </span>
          <span className="text-[#222] border-b border-transparent">
            {category.name}
          </span>
        </nav>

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
            {/* Sorterings- och snabbfilterrad (SHEIN: 24px efter Sortera, 12px mellan snabbfilter) */}
            <div className="flex flex-wrap items-center mb-3 lg:pl-2">
              {/* Mobil: öppna filterpanel */}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden h-9 px-3 mr-3 mb-2 sm:mb-0 border border-[#e5e5e5] bg-white text-xs text-[#222] flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Filter</span>
                {hasActiveFilters && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#fa6338]" />
                )}
              </button>

              {/* Sortera-dropdown (SHEIN: 36px hög, #999 etikett, 1px #e5e5e5 ram, 24px högermarginal) */}
              <div className="relative mr-3 sm:mr-6 mb-2 sm:mb-0">
                <button
                  type="button"
                  onClick={() => setSortOpen((o) => !o)}
                  aria-haspopup="listbox"
                  aria-expanded={sortOpen}
                  className="h-9 min-w-[168px] px-2.5 border border-[#e5e5e5] bg-white flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span className="flex items-center">
                    <span className="text-[#999] mr-2">Sortera</span>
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
                            {opt.label}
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
                  <span>Rea</span>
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
                  <span>I lager</span>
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
                    Utvalda
                  </span>
                </button>
              </div>
            </div>

            {/* Produktrutnät (8px intern kortpadding + 4px gap = 20px visuell bildspalt) */}
            {filteredProducts.length === 0 ? (
              <div className="py-20 text-center border border-[#ebebeb] bg-[#fafafa] lg:mx-2">
                <p className="text-sm text-[#666] mb-3">
                  Inga produkter matchar dina valda filter.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="h-9 px-5 bg-[#222] text-white text-xs font-bold hover:bg-[#444] cursor-pointer"
                  >
                    Rensa filter
                  </button>
                )}
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-1 gap-y-3">
                  {filteredProducts.slice(0, visibleCount).map((product) => (
                    <SheinProductCard key={product.id} product={product} />
                  ))}
                </div>
                <LoadMoreButton
                  shown={Math.min(visibleCount, filteredProducts.length)}
                  total={filteredProducts.length}
                  onClick={() => setVisibleCount((c) => c + PRODUCT_PAGE_SIZE)}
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
                <span className="text-sm font-bold text-[#222]">Filter</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs text-[#2d68a8] hover:underline cursor-pointer"
                  >
                    Rensa alla
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Stäng filter"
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
