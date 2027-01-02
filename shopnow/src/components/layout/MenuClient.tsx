"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronRight,
  Sparkles,
  Tag,
  Clock,
  X,
  Flame,
  ArrowRight,
  Laptop,
  Shirt,
  Home as HomeIcon,
  Dumbbell,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import { groupCategoriesByPattern } from "@/lib/categoryHierarchy";
import { matchesCircleCategoryProduct } from "@/lib/circleCategories";
import {
  pickProductImageForTile,
  SHEIN_CIRCLE_COUNTER_ROTATE,
  SHEIN_CIRCLE_SHAPE_STYLE,
} from "@/lib/categoryTiles";
import LoadMoreButton, { PRODUCT_PAGE_SIZE } from "@/components/product/LoadMoreButton";
import type { Category, Product } from "@/types";
import { useLocale } from "@/store/localeStore";

interface MenuClientProps {
  categories: Category[];
  products: Product[];
}

type SortFilter = "all" | "new" | "sale" | "price-asc" | "price-desc";

export default function MenuClient({ categories, products }: MenuClientProps) {
  const router = useRouter();
  const { t, formatPrice, translateCategory } = useLocale();
  const [activeTab, setActiveTab] = useState<string>("featured");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortFilter, setSortFilter] = useState<SortFilter>("all");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  // Gruppera kategorier hierarkiskt
  const categoryGroups = useMemo(
    () => groupCategoriesByPattern(categories),
    [categories]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    setSortFilter("all");
    setSelectedCategory(null);
  };

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setActiveTab(categoryId);
  };

  const toggleGroupExpanded = (groupName: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupName)) {
      newExpanded.delete(groupName);
    } else {
      newExpanded.add(groupName);
    }
    setExpandedGroups(newExpanded);
  };

  const currentCategory = useMemo(
    () => categories.find((c) => c.id === activeTab) || null,
    [categories, activeTab]
  );

  const featuredProducts = useMemo(
    () => products.filter((p) => p.is_featured === 1).slice(0, 12),
    [products]
  );

  const newProducts = useMemo(() => products.slice(0, 16), [products]);

  const saleProducts = useMemo(() => {
    const discounted = products.filter(
      (p) => p.compare_price !== null && p.compare_price > p.price
    );
    if (discounted.length > 0) return discounted.slice(0, 16);
    const affordable = products.filter((p) => p.price > 0);
    affordable.sort((a, b) => a.price - b.price);
    return affordable.slice(0, 16);
  }, [products]);

  const categoryProducts = useMemo(() => {
    if (!currentCategory) return [];
    let list = products.filter(
      (p) =>
        p.category_id === currentCategory.id ||
        p.category?.slug === currentCategory.slug ||
        matchesCircleCategoryProduct(currentCategory.slug, p)
    );

    if (sortFilter === "sale") {
      const discounted = list.filter(
        (p) => p.compare_price !== null && p.compare_price > p.price
      );
      list =
        discounted.length > 0
          ? discounted
          : [...list].filter((p) => p.price > 0).sort((a, b) => a.price - b.price);
    } else if (sortFilter === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortFilter === "price-desc") {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, currentCategory, sortFilter]);

  return (
    <div className="bg-white h-[calc(100vh-112px)] min-h-[520px] flex flex-col">
      {/* Top Search Bar (SHEIN-style) */}
      <div className="border-b border-[#ececec] bg-white px-3 sm:px-4 py-2.5 shrink-0">
        <form onSubmit={handleSearch} className="max-w-[1400px] mx-auto">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#888] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-[#f5f5f5] text-xs sm:text-sm text-[#111] placeholder-[#999] pl-10 pr-24 py-2 rounded-full border border-transparent focus:border-[#111] focus:bg-white focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t.clear}
                className="absolute right-16 p-1 text-[#999] hover:text-[#111]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1 bg-[#111] text-white text-xs font-semibold px-4 py-1.5 rounded-full hover:bg-[#333] transition-colors"
            >
              {t.view}
            </button>
          </div>
        </form>
      </div>

      {/* Main Two-Column SHEIN Menu Layout */}
      <div className="flex-1 max-w-[1400px] w-full mx-auto flex overflow-hidden border-x border-[#f0f0f0]">
        {/* Left Sidebar - Independent Scrollable Category Tabs */}
        <aside
          aria-label={t.categories}
          className="w-[96px] sm:w-[150px] md:w-[200px] shrink-0 bg-[#f6f6f6] border-r border-[#ececec] overflow-y-auto"
        >
          <SidebarTab
            active={activeTab === "featured"}
            onClick={() => handleTabChange("featured")}
            label={t.topPick}
            icon={<Sparkles className="w-3.5 h-3.5 shrink-0 text-[#111]" />}
          />
          <SidebarTab
            active={activeTab === "new"}
            onClick={() => handleTabChange("new")}
            label={t.newIn}
            icon={<Clock className="w-3.5 h-3.5 shrink-0 text-[#111]" />}
          />
          <SidebarTab
            active={activeTab === "sale"}
            onClick={() => handleTabChange("sale")}
            label={t.saleShort}
            accent
            icon={<Flame className="w-3.5 h-3.5 shrink-0 text-[#e8485a]" />}
          />

          <div className="h-px bg-[#e5e5e5] my-1 mx-2" />

          {categories.map((category) => (
            <SidebarTab
              key={category.id}
              active={activeTab === category.id}
              onClick={() => handleCategorySelect(category.id)}
              label={translateCategory(category.name)}
            />
          ))}
        </aside>

        {/* Right Content Panel - Independent Scrollable */}
        <section className="flex-1 bg-white overflow-y-auto">
          {activeTab === "featured" ? (
            <FeaturedView
              categories={categories}
              allProducts={products}
              featuredProducts={featuredProducts}
              saleProducts={saleProducts}
              formatPrice={formatPrice}
            />
          ) : activeTab === "new" ? (
            <NewProductsView
              newProducts={newProducts}
              formatPrice={formatPrice}
            />
          ) : activeTab === "sale" ? (
            <SaleView saleProducts={saleProducts} formatPrice={formatPrice} />
          ) : currentCategory ? (
            <CategoryView
              category={currentCategory}
              categoryProducts={categoryProducts}
              sortFilter={sortFilter}
              onSortChange={setSortFilter}
              formatPrice={formatPrice}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}

function FeaturedView({
  categories,
  allProducts,
  featuredProducts,
  saleProducts,
  formatPrice,
}: {
  categories: Category[];
  allProducts: Product[];
  featuredProducts: Product[];
  saleProducts: Product[];
  formatPrice: (price: number) => string;
}) {
  return (
    <div className="p-3.5 sm:p-6 space-y-7">
      {/* SHEIN-style Promo Banner with real product preview cards */}
      <div className="rounded-[8px] bg-gradient-to-r from-[#111111] via-[#2b2b2b] to-[#111111] text-white p-4 sm:p-5 relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link href="/products?featured=true" className="group block">
            <span className="inline-block text-[10px] font-bold uppercase tracking-widest bg-[#e8485a] text-white px-2 py-0.5 rounded-[2px] mb-1.5">
              Utvalt för dig
            </span>
            <h1 className="text-base sm:text-xl font-bold tracking-tight">
              Säsongens favoriter & trender
            </h1>
            <p className="text-xs text-white/75 mt-0.5 mb-2.5">
              Upptäck nya stilar och utvalda erbjudanden
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white text-[#111] px-3.5 py-1.5 rounded-[2px] group-hover:bg-[#f0f0f0] transition-colors">
              Shoppa nu <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          {featuredProducts.length > 0 && (
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {featuredProducts.slice(0, 3).map((prod) => {
                const imgUrl = prod.images?.[0]?.url;
                return (
                  <Link
                    key={prod.id}
                    href={`/products/${prod.slug}`}
                    className="group/card relative w-[74px] sm:w-[88px] aspect-[3/4] rounded-[3px] p-[3px] bg-white/85 overflow-hidden hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="relative w-full h-full rounded-[2px] overflow-hidden bg-[#f6f6f6]">
                      {imgUrl && (
                        <Image
                          src={imgUrl}
                          alt={prod.name}
                          fill
                          sizes="88px"
                          className="object-cover"
                        />
                      )}
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 bg-white/90 text-[#222] text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap leading-none">
                        {prod.price}kr
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Access Pills */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <Link
          href="/products?sort=new"
          className="flex items-center justify-center sm:justify-start gap-2 p-2.5 sm:p-3 rounded-lg bg-[#f6f6f6] hover:bg-[#eeeeee] transition-colors text-left"
        >
          <Clock className="w-4 h-4 text-[#111] shrink-0" />
          <div className="min-w-0 hidden sm:block">
            <div className="text-xs sm:text-sm font-semibold text-[#111] truncate">
              Nyheter
            </div>
            <div className="text-[11px] text-[#777]">Senast inkommet</div>
          </div>
        </Link>
        <Link
          href="/products?sale=true"
          className="flex items-center justify-center sm:justify-start gap-2 p-2.5 sm:p-3 rounded-lg bg-[#fef3f4] hover:bg-[#fde6e8] transition-colors text-left"
        >
          <Tag className="w-4 h-4 text-[#e8485a] shrink-0" />
          <div className="min-w-0 hidden sm:block">
            <div className="text-xs sm:text-sm font-semibold text-[#e8485a] truncate">
              Rea
            </div>
            <div className="text-[11px] text-[#777]">Erbjudanden</div>
          </div>
        </Link>
        <Link
          href="/products?featured=true"
          className="flex items-center justify-center sm:justify-start gap-2 p-2.5 sm:p-3 rounded-lg bg-[#f6f6f6] hover:bg-[#eeeeee] transition-colors text-left"
        >
          <Sparkles className="w-4 h-4 text-[#111] shrink-0" />
          <div className="min-w-0 hidden sm:block">
            <div className="text-xs sm:text-sm font-semibold text-[#111] truncate">
              Populärt
            </div>
            <div className="text-[11px] text-[#777]">Mest omtyckta</div>
          </div>
        </Link>
      </div>

      {/* Kategorier — huvudkategorierna med rätta namn i ett enhetligt rutnät */}
      <div>
        <div className="flex items-center justify-between mb-4 sm:mb-5">
          <h2 className="text-xs sm:text-sm font-bold text-[#111] uppercase tracking-wider">
            Kategorier
          </h2>
          <Link
            href="/categories"
            className="text-xs font-medium text-[#666] hover:text-[#111] flex items-center gap-0.5"
          >
            Alla kategorier <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4">
          {categories.map((cat, idx) => (
            <CategoryCircleCard
              key={cat.id}
              category={cat}
              imageUrl={pickProductImageForTile(
                allProducts,
                [cat.name, cat.slug],
                idx,
                cat.image
              )}
              isSubcategory={false}
            />
          ))}
        </div>
      </div>

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h2 className="text-xs sm:text-sm font-bold text-[#111] uppercase tracking-wider">
              ⭐ Utvalda produkter
            </h2>
            <Link
              href="/products?featured=true"
              className="text-xs font-medium text-[#666] hover:text-[#111] flex items-center gap-0.5"
            >
              Visa alla <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <PaginatedProductTileGrid
            products={featuredProducts}
            formatPrice={formatPrice}
          />
        </div>
      )}
    </div>
  );
}

function NewProductsView({
  newProducts,
  formatPrice,
}: {
  newProducts: Product[];
  formatPrice: (price: number) => string;
}) {
  return (
    <div className="p-3.5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between border-b border-[#ececec] pb-3 sm:pb-4">
        <div>
          <h1 className="text-base sm:text-xl font-bold text-[#111]">
            🆕 Nyheter
          </h1>
          <p className="text-xs text-[#777] mt-0.5">
            Senast inkomna produkter i sortimentet
          </p>
        </div>
        <Link
          href="/products?sort=new"
          className="shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-[#111] hover:text-[#e8485a]"
        >
          Visa alla <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
      <PaginatedProductTileGrid
        products={newProducts}
        formatPrice={formatPrice}
      />
    </div>
  );
}

function SaleView({
  saleProducts,
  formatPrice,
}: {
  saleProducts: Product[];
  formatPrice: (price: number) => string;
}) {
  return (
    <div className="p-3.5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between border-b border-[#ececec] pb-3 sm:pb-4">
        <div>
          <h1 className="text-base sm:text-xl font-bold text-[#e8485a]">
            🔥 Rea & Erbjudanden
          </h1>
          <p className="text-xs text-[#777] mt-0.5">
            {saleProducts.length} nedsatta produkter just nu
          </p>
        </div>
        <Link
          href="/products?sale=true"
          className="shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-[#111] hover:text-[#e8485a]"
        >
          Visa alla <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
      {saleProducts.length > 0 ? (
        <PaginatedProductTileGrid
          products={saleProducts}
          formatPrice={formatPrice}
        />
      ) : (
        <div className="py-12 text-center bg-[#f9f9f9] rounded-lg">
          <p className="text-sm text-[#666]">Inga nedsatta produkter just nu.</p>
        </div>
      )}
    </div>
  );
}

function CategoryView({
  category,
  categoryProducts,
  sortFilter,
  onSortChange,
  formatPrice,
}: {
  category: Category;
  categoryProducts: Product[];
  sortFilter: SortFilter;
  onSortChange: (filter: SortFilter) => void;
  formatPrice: (price: number) => string;
}) {
  return (
    <div className="p-3.5 sm:p-6 space-y-5">
      {/* Category Header */}
      <div className="flex items-center justify-between border-b border-[#ececec] pb-3 sm:pb-4">
        <div className="flex-1">
          <h1 className="text-base sm:text-xl font-bold text-[#111]">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-xs text-[#666] mt-0.5 line-clamp-2">
              {category.description}
            </p>
          )}
        </div>
        <Link
          href={`/category/${category.slug}`}
          className="shrink-0 ml-3 inline-flex items-center gap-0.5 text-xs sm:text-sm font-semibold text-[#111] hover:text-[#e8485a] transition-colors whitespace-nowrap"
        >
          Visa alla <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Category Banner Image */}
      {category.image && (
        <Link
          href={`/category/${category.slug}`}
          className="block relative w-full h-28 sm:h-40 rounded-lg overflow-hidden bg-[#f6f6f6] group"
        >
          <Image
            src={category.image}
            alt={category.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors" />
        </Link>
      )}

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {(
          [
            { id: "all", label: "Alla" },
            { id: "sale", label: "🔥 Rea" },
            { id: "price-asc", label: "💰 Lägsta pris" },
            { id: "price-desc", label: "👑 Högsta pris" },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => onSortChange(chip.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              sortFilter === chip.id
                ? "bg-[#111] text-white shadow-md"
                : "bg-[#f5f5f5] text-[#444] hover:bg-[#e8e8e8]"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Category Products */}
      {categoryProducts.length > 0 ? (
        <div>
          <h2 className="text-[11px] font-bold text-[#888] uppercase tracking-wider mb-3 sm:mb-4">
            {categoryProducts.length} produkter
          </h2>
          <PaginatedProductTileGrid
            products={categoryProducts}
            formatPrice={formatPrice}
          />
        </div>
      ) : (
        <div className="py-12 text-center bg-[#f9f9f9] rounded-lg">
          <p className="text-sm text-[#666] mb-3">
            Inga produkter matchar filtret i denna kategori.
          </p>
          <button
            type="button"
            onClick={() => onSortChange("all")}
            className="text-xs font-semibold text-[#111] underline hover:text-[#e8485a]"
          >
            Visa alla i {category.name}
          </button>
        </div>
      )}
    </div>
  );
}

function SidebarTab({
  active,
  onClick,
  label,
  icon,
  accent = false,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left px-2.5 sm:px-4 py-3 text-[11px] sm:text-xs md:text-sm transition-colors relative flex items-center gap-1.5 sm:gap-2 ${
        active
          ? "bg-white font-bold text-[#111]"
          : accent
          ? "text-[#e8485a] font-medium hover:bg-[#efefef]"
          : "text-[#555] hover:text-[#111] hover:bg-[#efefef]"
      }`}
    >
      {active && (
        <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#111] rounded-r" />
      )}
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

/* Ikonnamn från databasens kategori-fält mappas till lucide-ikoner */
const ICON_MAP: Record<string, LucideIcon> = {
  Laptop,
  Shirt,
  Home: HomeIcon,
  Dumbbell,
};

function CategoryCircleCard({
  category,
  imageUrl,
  isSubcategory = false,
}: {
  category: Category;
  imageUrl?: string | null;
  isSubcategory?: boolean;
}) {
  const { translateCategory } = useLocale();
  const FallbackIcon = (category.icon && ICON_MAP[category.icon]) || ShoppingBag;
  const resolvedImage = imageUrl ?? category.image;
  return (
    <Link
      href={`/category/${category.slug}`}
      className="group flex flex-col items-center text-center outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black rounded-sm"
    >
      <span
        className="relative block w-16 h-16 sm:w-[84px] sm:h-[84px] overflow-hidden mb-2"
        style={SHEIN_CIRCLE_SHAPE_STYLE}
      >
        <span
          className="absolute inset-0 block"
          style={SHEIN_CIRCLE_COUNTER_ROTATE}
        >
          {resolvedImage ? (
            <Image
              src={resolvedImage}
              alt={translateCategory(category.name)}
              fill
              sizes="(max-width: 640px) 64px, 84px"
              className="object-cover"
            />
          ) : (
            <span className="w-full h-full flex items-center justify-center">
              <FallbackIcon
                className="w-7 h-7 text-[#999]"
                strokeWidth={1.4}
                aria-hidden="true"
              />
            </span>
          )}
        </span>
      </span>
      <span
        className={`${
          isSubcategory ? "text-[11px]" : "text-xs sm:text-[13px]"
        } font-normal text-black line-clamp-2 leading-[1.4]`}
      >
        {translateCategory(category.name)}
      </span>
    </Link>
  );
}

function ProductTile({
  product,
  formatPrice,
}: {
  product: Product;
  formatPrice: (price: number) => string;
}) {
  const imageUrl = product.images?.[0]?.url || null;
  const hasDiscount =
    product.compare_price !== null && product.compare_price > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.compare_price! - product.price) / product.compare_price!) *
          100
      )
    : 0;

  return (
    <article className="group flex flex-col bg-white rounded-[6px] md:rounded-none overflow-hidden md:overflow-visible">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[3/4] bg-[#f6f6f6] md:rounded-lg overflow-hidden md:mb-2.5 md:shadow-sm md:group-hover:shadow-md transition-shadow"
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl text-[#ddd]">
            🛍️
          </div>
        )}
        {hasDiscount && (
          <span className="hidden md:inline-block absolute top-2 left-2 bg-[#e8485a] text-white text-[10px] font-bold px-2 py-1 rounded-md shadow-md">
            -{discountPercent}%
          </span>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="text-xs font-bold text-white bg-black/60 px-3 py-1 rounded">
              Slut i lager
            </span>
          </div>
        )}
      </Link>
      <div className="px-2 pt-1.5 pb-2.5 md:p-0">
        <Link
          href={`/products/${product.slug}`}
          className="block"
        >
          <h3 className="text-[12.5px] md:text-xs text-[#222222] md:text-[#333] group-hover:text-[#111] truncate md:whitespace-normal md:line-clamp-2 font-normal md:font-medium leading-[17px] md:leading-normal md:min-h-[1.5em]">
            {product.name}
          </h3>
        </Link>
        <Link
          href={`/products/${product.slug}`}
          className="flex items-baseline gap-1.5 mt-[5px] md:mt-1.5"
        >
          <span
            className={`inline-flex items-baseline font-extrabold md:font-bold leading-none ${
              hasDiscount ? "text-[#fa6338] md:text-[#e8485a]" : "text-[#000000] md:text-[#111]"
            }`}
          >
            <span className="text-[17px] md:text-sm tracking-[-0.02em] md:tracking-normal md:hidden">
              {product.price.toLocaleString("sv-SE")}
            </span>
            <span className="text-[11px] font-bold ml-[1px] md:hidden">kr</span>
            <span className="hidden md:inline text-sm">
              {formatPrice(product.price)}
            </span>
          </span>
          {hasDiscount && (
            <span className="text-[11.5px] md:text-[11px] text-[#999999] line-through leading-none">
              <span className="md:hidden">
                {product.compare_price!.toLocaleString("sv-SE")}kr
              </span>
              <span className="hidden md:inline">
                {formatPrice(product.compare_price!)}
              </span>
            </span>
          )}
        </Link>
      </div>
    </article>
  );
}

function PaginatedProductTileGrid({
  products,
  formatPrice,
}: {
  products: Product[];
  formatPrice: (price: number) => string;
}) {
  const [visibleCount, setVisibleCount] = useState(PRODUCT_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PRODUCT_PAGE_SIZE);
  }, [products]);

  const visibleProducts = products.slice(0, visibleCount);

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-4">
        {visibleProducts.map((product) => (
          <ProductTile
            key={product.id}
            product={product}
            formatPrice={formatPrice}
          />
        ))}
      </div>
      <LoadMoreButton
        shown={visibleProducts.length}
        total={products.length}
        onClick={() => setVisibleCount((c) => c + PRODUCT_PAGE_SIZE)}
      />
    </div>
  );
}
