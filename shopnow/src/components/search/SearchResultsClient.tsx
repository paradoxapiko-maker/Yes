"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Flame,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import ProductGrid from "@/components/product/ProductGrid";
import SheinEmptyProductsState from "@/components/product/SheinEmptyProductsState";
import {
  HOT_SEARCH_TERMS,
  clearRecentSearches,
  getRecentSearches,
  saveRecentSearch,
} from "@/components/search/SheinSearchBar";
import type { Category, Product } from "@/types";
import { useLocale } from "@/store/localeStore";
import type { UIStrings } from "@/lib/i18n";

type SortKey = "recommended" | "newest" | "price_asc" | "price_desc";
type PriceRangeKey = "under200" | "200to500" | "500to1000" | "over1000";

const SORT_OPTIONS: Array<{ key: SortKey; labelKey: keyof UIStrings }> = [
  { key: "recommended", labelKey: "recommended" },
  { key: "newest", labelKey: "newest" },
  { key: "price_asc", labelKey: "priceLowToHigh" },
  { key: "price_desc", labelKey: "priceHighToLow" },
];

const PRICE_RANGES: Array<{
  key: PriceRangeKey;
  label: string;
  match: (price: number) => boolean;
}> = [
  { key: "under200", label: "Under 200 kr", match: (p) => p < 200 },
  { key: "200to500", label: "200 – 500 kr", match: (p) => p >= 200 && p <= 500 },
  { key: "500to1000", label: "500 – 1 000 kr", match: (p) => p > 500 && p <= 1000 },
  { key: "over1000", label: "Över 1 000 kr", match: (p) => p > 1000 },
];

interface SearchResultsClientProps {
  initialQuery: string;
  allProducts: Product[];
  categories: Category[];
}

export default function SearchResultsClient({
  initialQuery,
  allProducts,
  categories,
}: SearchResultsClientProps) {
  const router = useRouter();
  const { t, translateCategory } = useLocale();
  const [query, setQuery] = useState(initialQuery);
  const [fetchedProducts, setFetchedProducts] = useState<Product[]>(allProducts);
  const [fetchedForQuery, setFetchedForQuery] = useState<string>(
    initialQuery.trim().toLowerCase()
  );
  const [isSearching, setIsSearching] = useState(false);
  const [sort, setSort] = useState<SortKey>("recommended");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<PriceRangeKey[]>([]);
  const [onlySale, setOnlySale] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    category: true,
    deals: true,
    price: true,
  });
  const [recent, setRecent] = useState<string[]>(() => getRecentSearches());

  // Synka lokal söksträng och server-filtrerade produkter när URL:en (?q=...) ändras utifrån
  const [prevInitial, setPrevInitial] = useState(initialQuery);
  const [prevAllProducts, setPrevAllProducts] = useState(allProducts);
  if (initialQuery !== prevInitial || allProducts !== prevAllProducts) {
    setPrevInitial(initialQuery);
    setPrevAllProducts(allProducts);
    setQuery(initialQuery);
    setFetchedProducts(allProducts);
    setFetchedForQuery(initialQuery.trim().toLowerCase());
  }

  // Spara aktuell sökning i tidigare sökningar
  useEffect(() => {
    const trimmed = initialQuery.trim();
    if (!trimmed) return;
    saveRecentSearch(trimmed);
  }, [initialQuery]);

  // Hämta server-filtrerade produkter när användaren ändrar söktexten direkt på sidan
  useEffect(() => {
    const trimmed = query.trim();
    const lower = trimmed.toLowerCase();
    if (!lower || lower === fetchedForQuery) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/products?q=${encodeURIComponent(trimmed)}&limit=240&compact=1`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as Product[];
        if (!controller.signal.aborted) {
          setFetchedProducts(Array.isArray(data) ? data : []);
          setFetchedForQuery(lower);
        }
      } catch {
        // Ignorera avbrutna förfrågningar
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, fetchedForQuery]);

  const queryPendingFetch =
    query.trim().length > 0 &&
    query.trim().toLowerCase() !== fetchedForQuery;

  // Basmatchning (samma befintliga söklogik: namn + beskrivning + kategori)
  const baseMatches = useMemo(() => {
    const lower = query.trim().toLowerCase();
    if (!lower) return [];
    return fetchedProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(lower) ||
        (p.description?.toLowerCase().includes(lower) ?? false) ||
        (p.category?.name.toLowerCase().includes(lower) ?? false)
    );
  }, [fetchedProducts, query]);

  // Kategorier som förekommer bland sökresultaten
  const availableCategories = useMemo(() => {
    const ids = new Set(baseMatches.map((p) => p.category_id));
    return categories.filter((c) => ids.has(c.id));
  }, [baseMatches, categories]);

  // Filtrerade & sorterade resultat
  const filteredProducts = useMemo(() => {
    let list = baseMatches;

    if (selectedCategories.length > 0) {
      const set = new Set(selectedCategories);
      list = list.filter((p) => set.has(p.category_id));
    }
    if (onlySale) {
      const discounted = list.filter(
        (p) => p.compare_price !== null && p.compare_price > p.price
      );
      if (discounted.length > 0) {
        list = discounted;
      } else {
        const sortedPrices = list
          .map((p) => p.price)
          .filter((price) => price > 0)
          .sort((a, b) => a - b);
        const medianPrice =
          sortedPrices[Math.floor(sortedPrices.length * 0.5)] ?? Infinity;
        list = list.filter((p) => p.price > 0 && p.price <= medianPrice);
      }
    }
    if (onlyInStock) {
      list = list.filter((p) => p.stock > 0);
    }
    if (selectedPrices.length > 0) {
      const matchers = PRICE_RANGES.filter((r) =>
        selectedPrices.includes(r.key)
      ).map((r) => r.match);
      list = list.filter((p) => matchers.some((fn) => fn(p.price)));
    }

    const sorted = [...list];
    if (sort === "price_asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sort === "price_desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sort === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    return sorted;
  }, [
    baseMatches,
    selectedCategories,
    onlySale,
    onlyInStock,
    selectedPrices,
    sort,
  ]);

  const activeFilterCount =
    selectedCategories.length +
    selectedPrices.length +
    (onlySale ? 1 : 0) +
    (onlyInStock ? 1 : 0);

  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedPrices([]);
    setOnlySale(false);
    setOnlyInStock(false);
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const togglePrice = (key: PriceRangeKey) => {
    setSelectedPrices((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      setRecent(saveRecentSearch(trimmed));
      router.replace(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.replace("/search");
    }
  };

  const handlePickTerm = (term: string) => {
    setQuery(term);
    setRecent(saveRecentSearch(term));
    router.replace(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleClear = () => {
    setQuery("");
    resetFilters();
    router.replace("/search");
  };

  const currentSortLabel =
    t[SORT_OPTIONS.find((o) => o.key === sort)?.labelKey ?? "recommended"];

  const filterContent = (
    <div className="space-y-4 text-[13px] text-[#222222]">
      {/* Kategori */}
      {availableCategories.length > 0 && (
        <div className="border-b border-[#f0f0f0] pb-3.5">
          <button
            type="button"
            onClick={() => toggleSection("category")}
            className="flex w-full items-center justify-between py-1 text-[13px] font-bold text-[#222222] cursor-pointer"
          >
            <span>{t.category}</span>
            {openSections.category ? (
              <Minus className="h-3.5 w-3.5 text-[#666666]" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-[#666666]" />
            )}
          </button>
          {openSections.category && (
            <ul className="mt-2 space-y-2">
              {availableCategories.map((cat) => {
                const checked = selectedCategories.includes(cat.id);
                return (
                  <li key={cat.id}>
                    <label className="flex items-center gap-2 text-[12px] text-[#444444] hover:text-[#000000] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat.id)}
                        className="h-3.5 w-3.5 accent-[#222222] rounded-none cursor-pointer"
                      />
                      <span className="truncate">{translateCategory(cat.name)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Erbjudanden & lager */}
      <div className="border-b border-[#f0f0f0] pb-3.5">
        <button
          type="button"
          onClick={() => toggleSection("deals")}
          className="flex w-full items-center justify-between py-1 text-[13px] font-bold text-[#222222] cursor-pointer"
        >
          <span>{t.deals}</span>
          {openSections.deals ? (
            <Minus className="h-3.5 w-3.5 text-[#666666]" />
          ) : (
            <Plus className="h-3.5 w-3.5 text-[#666666]" />
          )}
        </button>
        {openSections.deals && (
          <ul className="mt-2 space-y-2">
            <li>
              <label className="flex items-center gap-2 text-[12px] text-[#444444] hover:text-[#000000] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlySale}
                  onChange={(e) => setOnlySale(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#222222] rounded-none cursor-pointer"
                />
                <span>{t.saleAndDeals}</span>
              </label>
            </li>
            <li>
              <label className="flex items-center gap-2 text-[12px] text-[#444444] hover:text-[#000000] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#222222] rounded-none cursor-pointer"
                />
                <span>{t.inStock}</span>
              </label>
            </li>
          </ul>
        )}
      </div>

      {/* Prisintervall */}
      <div className="pb-2">
        <button
          type="button"
          onClick={() => toggleSection("price")}
          className="flex w-full items-center justify-between py-1 text-[13px] font-bold text-[#222222] cursor-pointer"
        >
          <span>{t.price}</span>
          {openSections.price ? (
            <Minus className="h-3.5 w-3.5 text-[#666666]" />
          ) : (
            <Plus className="h-3.5 w-3.5 text-[#666666]" />
          )}
        </button>
        {openSections.price && (
          <ul className="mt-2 space-y-2">
            {PRICE_RANGES.map((range) => {
              const checked = selectedPrices.includes(range.key);
              return (
                <li key={range.key}>
                  <label className="flex items-center gap-2 text-[12px] text-[#444444] hover:text-[#000000] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePrice(range.key)}
                      className="h-3.5 w-3.5 accent-[#222222] rounded-none cursor-pointer"
                    />
                    <span>{range.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full h-9 border border-[#222222] text-[12px] font-bold uppercase tracking-wider text-[#222222] hover:bg-[#f6f6f6] transition-colors cursor-pointer"
        >
          {t.clearFilters} ({activeFilterCount})
        </button>
      )}
    </div>
  );

  const hasQuery = query.trim().length > 0;

  return (
    <main className="bg-white min-h-screen pb-20 md:pb-12">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 pt-3 sm:pt-5">
        {/* Direkt sökfält på söksidan med rensa-knapp (×) och live-uppdatering */}
        <div className="mb-4 pb-3.5 border-b border-[#f0f0f0]">
          <form
            onSubmit={handleSubmit}
            className="flex items-center h-[38px] max-w-[530px] border border-[#222222] bg-white rounded-full sm:rounded-none pr-[3px]"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="flex-1 h-full pl-3.5 sm:pl-3 pr-2 text-[13px] text-[#222222] placeholder-[#767676] outline-none bg-transparent min-w-0"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Rensa sökfält"
                className="mr-2 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#959595] text-white hover:bg-[#666666] transition-colors cursor-pointer"
              >
                <X className="h-2.5 w-2.5" strokeWidth={2.75} />
              </button>
            )}
            <button
              type="submit"
              aria-label="Sök"
              className="flex items-center justify-center bg-[#222222] hover:bg-black text-white w-[48px] sm:w-[54px] h-[32px] rounded-full sm:rounded-none shrink-0 transition-colors cursor-pointer"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
          </form>
        </div>

        {!hasQuery ? (
          /* Tom sökvy: visar SHEIN Senaste sökning + Sök och hitta */
          <div className="max-w-2xl py-4 space-y-6">
            {recent.length > 0 && (
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-[16px] font-bold text-[#222222]">
                    {t.recentSearches}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      clearRecentSearches();
                      setRecent([]);
                    }}
                    aria-label={t.clear}
                    className="inline-flex items-center gap-1 text-[12px] text-[#666666] hover:text-[#000000] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.clear}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recent.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => handlePickTerm(term)}
                      className="inline-flex h-[32px] items-center rounded-[4px] bg-[#f6f6f6] px-3 text-[12px] text-[#222222] hover:bg-[#ebebeb] transition-colors cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="mb-3 text-[16px] font-bold text-[#222222]">
                {t.searchAndDiscover}
              </h2>
              <div className="flex flex-wrap gap-2">
                {HOT_SEARCH_TERMS.map(({ term, hot }) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handlePickTerm(term)}
                    className="inline-flex h-[32px] items-center gap-1 rounded-[4px] bg-[#f6f6f6] px-3 text-[12px] text-[#222222] hover:bg-[#ebebeb] transition-colors cursor-pointer"
                  >
                    {hot && (
                      <Flame
                        className="h-3.5 w-3.5 shrink-0 fill-[#fa6338] text-[#fa6338]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <>
            {/* SHEIN sökresultat-rubrik: "Sökresultat för" grå + "term" fet kursiv */}
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h1 className="text-[14px] sm:text-[15px] text-[#767676] truncate">
                {t.searchResultsFor}{" "}
                <span className="font-bold italic text-[#222222]">
                  &quot;{query.trim()}&quot;
                </span>
              </h1>
              <span className="text-[12px] text-[#767676] shrink-0">
                {filteredProducts.length} {t.resultsWord}
              </span>
            </div>

            {(isSearching || queryPendingFetch) && baseMatches.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#767676]">
                {t.searchPlaceholder}...
              </div>
            ) : baseMatches.length === 0 ? (
              /* SHEIN.com tomt sökresultat (Desktop & Mobil) */
              <SheinEmptyProductsState
                title={t.noProductsFound}
                subtitle={`"${query.trim()}"`}
                actionLabel={t.goBack}
              />
            ) : (
            <>
            {/* Mobil: SHEIN horisontell sorterings- & filterrad */}
            <div className="lg:hidden -mx-3 mb-3 border-y border-[#ebebeb] bg-white px-3">
              <div className="flex items-center justify-between h-[38px] text-[12px]">
                <button
                  type="button"
                  onClick={() => setSort("recommended")}
                  className={`cursor-pointer ${
                    sort === "recommended"
                      ? "font-bold text-[#000000]"
                      : "text-[#666666]"
                  }`}
                >
                  {t.recommended}
                </button>
                <button
                  type="button"
                  onClick={() => setSort("newest")}
                  className={`cursor-pointer ${
                    sort === "newest"
                      ? "font-bold text-[#000000]"
                      : "text-[#666666]"
                  }`}
                >
                  {t.newest}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSort((prev) =>
                      prev === "price_asc" ? "price_desc" : "price_asc"
                    )
                  }
                  className={`inline-flex items-center gap-0.5 cursor-pointer ${
                    sort === "price_asc" || sort === "price_desc"
                      ? "font-bold text-[#000000]"
                      : "text-[#666666]"
                  }`}
                >
                  <span>{t.price}</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
                <span className="h-3.5 w-[1px] bg-[#e5e5e5]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className={`inline-flex items-center gap-1 cursor-pointer ${
                    activeFilterCount > 0
                      ? "font-bold text-[#000000]"
                      : "text-[#222222]"
                  }`}
                >
                  <span>
                    {t.filter}
                    {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                  </span>
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Desktop 2-kolumnslayout: Vänster Filtrera + Höger Sortera & Produktgrid */}
            <div className="flex items-start gap-7">
              {/* Vänster filterkolumn (desktop) */}
              <aside
                aria-label={t.filter}
                className="hidden lg:block w-[190px] shrink-0 sticky top-20"
              >
                <h2 className="mb-3 pb-2 border-b border-[#ebebeb] text-[15px] font-bold text-[#222222]">
                  {t.filter}
                </h2>
                {filterContent}
              </aside>

              {/* Höger resultatkolumn */}
              <div className="min-w-0 flex-1">
                {/* Desktop: SHEIN sorteringsmeny + snabbfilter-piller */}
                <div className="hidden lg:flex items-center justify-between gap-3 mb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Sortera efter-dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setSortMenuOpen((v) => !v)}
                        className="flex h-[36px] items-center gap-2 border border-[#e5e5e5] bg-white px-3 text-[12px] hover:border-[#222222] transition-colors cursor-pointer"
                      >
                        <span className="text-[#767676]">{t.sortBy}</span>
                        <span className="font-bold text-[#222222]">
                          {currentSortLabel}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#666666]" />
                      </button>

                      {sortMenuOpen && (
                        <div
                          role="menu"
                          className="absolute left-0 top-full z-30 mt-1 min-w-[210px] border border-[#e5e5e5] bg-white py-1 shadow-[0_4px_16px_rgba(0,0,0,0.1)]"
                        >
                          {SORT_OPTIONS.map((option) => (
                            <button
                              key={option.key}
                              type="button"
                              role="menuitemradio"
                              aria-checked={sort === option.key}
                              onClick={() => {
                                setSort(option.key);
                                setSortMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[12px] hover:bg-[#f6f6f6] cursor-pointer ${
                                sort === option.key
                                  ? "font-bold text-[#000000]"
                                  : "text-[#444444]"
                              }`}
                            >
                              <span>{t[option.labelKey]}</span>
                              {sort === option.key && (
                                <Check className="h-3.5 w-3.5 text-[#000000]" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Snabbfilter-piller i SHEIN-stil */}
                    <button
                      type="button"
                      onClick={() => setOnlySale((v) => !v)}
                      className={`h-[36px] px-3 text-[12px] transition-colors cursor-pointer ${
                        onlySale
                          ? "bg-[#222222] text-white font-semibold"
                          : "bg-[#f6f6f6] text-[#222222] hover:bg-[#ebebeb]"
                      }`}
                    >
                      {t.saleAndDeals}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlyInStock((v) => !v)}
                      className={`h-[36px] px-3 text-[12px] transition-colors cursor-pointer ${
                        onlyInStock
                          ? "bg-[#222222] text-white font-semibold"
                          : "bg-[#f6f6f6] text-[#222222] hover:bg-[#ebebeb]"
                      }`}
                    >
                      {t.inStock}
                    </button>

                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-[12px] text-[#666666] underline hover:text-[#222222] cursor-pointer"
                      >
                        {t.clearFilters}
                      </button>
                    )}
                  </div>
                </div>

                {/* Mobil: snabbfilter-chips */}
                <div className="lg:hidden flex items-center gap-2 overflow-x-auto scrollbar-none pb-3">
                  <button
                    type="button"
                    onClick={() => setOnlySale((v) => !v)}
                    className={`shrink-0 h-[30px] px-3 rounded-[2px] text-[12px] cursor-pointer ${
                      onlySale
                        ? "bg-[#222222] text-white font-semibold"
                        : "bg-[#f6f6f6] text-[#222222]"
                    }`}
                  >
                    {t.saleShort}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyInStock((v) => !v)}
                    className={`shrink-0 h-[30px] px-3 rounded-[2px] text-[12px] cursor-pointer ${
                      onlyInStock
                        ? "bg-[#222222] text-white font-semibold"
                        : "bg-[#f6f6f6] text-[#222222]"
                    }`}
                  >
                    {t.inStock}
                  </button>
                  {availableCategories.map((cat) => {
                    const active = selectedCategories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`shrink-0 h-[30px] px-3 rounded-[2px] text-[12px] cursor-pointer ${
                          active
                            ? "bg-[#222222] text-white font-semibold"
                            : "bg-[#f6f6f6] text-[#222222]"
                        }`}
                      >
                        {translateCategory(cat.name)}
                      </button>
                    );
                  })}
                </div>

                {/* Befintlig ProductGrid */}
                <ProductGrid
                  products={filteredProducts}
                  emptyMessage={t.noProductsFound}
                  emptySubtitle={
                    activeFilterCount > 0
                      ? t.noMatchingFilters
                      : `"${query.trim()}"`
                  }
                  emptyActionLabel={
                    activeFilterCount > 0 ? t.clearFilters : t.goBack
                  }
                  onEmptyAction={activeFilterCount > 0 ? resetFilters : undefined}
                />
              </div>
            </div>
            </>
            )}
          </>
        )}
      </div>

      {/* Mobil filter-drawer */}
      {mobileFilterOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[70] flex justify-end bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-label={t.filter}
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="flex h-full w-[82%] max-w-[320px] flex-col bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ebebeb] px-4 py-3.5">
              <h2 className="text-[15px] font-bold text-[#222222]">
                {t.filter}
              </h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label={t.close}
                className="text-[#222222] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {filterContent}
            </div>
            <div className="flex gap-2 border-t border-[#ebebeb] p-3">
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 flex-1 border border-[#222222] text-[12px] font-bold uppercase text-[#222222] cursor-pointer"
              >
                {t.clear}
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="h-10 flex-1 bg-[#000000] text-[12px] font-bold uppercase text-white cursor-pointer"
              >
                {t.view} ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
