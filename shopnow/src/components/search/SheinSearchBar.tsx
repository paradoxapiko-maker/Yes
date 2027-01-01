"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import type { Category, Product } from "@/types";
import SheinEmptyProductsState from "@/components/product/SheinEmptyProductsState";
import { useLocale } from "@/store/localeStore";

export const RECENT_SEARCHES_KEY = "nu75_recent_searches";
const MAX_RECENT = 10;

export const HOT_SEARCH_TERMS: Array<{ term: string; hot?: boolean }> = [
  { term: "Hörlurar", hot: true },
  { term: "Smartklocka", hot: true },
  { term: "Klänning", hot: true },
  { term: "Sneakers" },
  { term: "Hoodie", hot: true },
  { term: "Väska" },
  { term: "Kaffe" },
  { term: "Träning" },
  { term: "Jacka" },
  { term: "Kök" },
];

export function getRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  } catch {
    return [];
  }
}

export function saveRecentSearch(term: string): string[] {
  const cleaned = term.trim();
  if (!cleaned || typeof window === "undefined") return getRecentSearches();
  const current = getRecentSearches().filter(
    (item) => item.toLowerCase() !== cleaned.toLowerCase()
  );
  const next = [cleaned, ...current].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignorera lagringsfel (t.ex. privat läge)
  }
  return next;
}

export function clearRecentSearches(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignorera lagringsfel
  }
}

/**
 * Lättviktig klientcache per sökfråga mot GET /api/products?q=...&limit=12&compact=1
 * så att sökfältet aldrig laddar ner hela produktkatalogen (~1,5 MB) vid fokus.
 */
const MAX_QUERY_CACHE_ENTRIES = 40;
const queryResultCache = new Map<string, Product[]>();

async function searchProductsRemote(
  rawQuery: string,
  signal?: AbortSignal
): Promise<Product[]> {
  const key = rawQuery.trim().toLowerCase();
  if (!key) return [];
  const cached = queryResultCache.get(key);
  if (cached) return cached;

  const res = await fetch(
    `/api/products?q=${encodeURIComponent(rawQuery.trim())}&limit=12&compact=1`,
    { signal }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as Product[];
  const list = Array.isArray(data) ? data : [];
  if (queryResultCache.size >= MAX_QUERY_CACHE_ENTRIES) {
    const oldest = queryResultCache.keys().next().value;
    if (oldest) queryResultCache.delete(oldest);
  }
  queryResultCache.set(key, list);
  return list;
}

/**
 * SHEIN-exakt inverterad markering i sökförslag:
 * Matchad del i grå normal vikt (`#767676`), föreslagen fortsättning i fet svart (`#000000`).
 */
function HighlightedSuggestion({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  const trimmed = query.trim();
  if (!trimmed) return <span className="font-bold text-[#000000]">{text}</span>;

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);

  if (idx === -1) {
    return <span className="font-bold text-[#000000]">{text}</span>;
  }

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + trimmed.length);
  const after = text.slice(idx + trimmed.length);

  return (
    <span className="truncate">
      {before && <span className="font-bold text-[#000000]">{before}</span>}
      <span className="font-normal text-[#767676]">{match}</span>
      {after && <span className="font-bold text-[#000000]">{after}</span>}
    </span>
  );
}

function useSheinSearchData(
  categories: Category[],
  enabled: boolean,
  query: string
) {
  const [fetchedState, setFetchedState] = useState<{
    key: string;
    products: Product[];
  }>({ key: "", products: [] });
  const [recent, setRecent] = useState<string[]>([]);

  const trimmed = query.trim();
  const normalizedKey = trimmed.toLowerCase();
  const cachedForKey =
    enabled && normalizedKey ? queryResultCache.get(normalizedKey) : undefined;

  useEffect(() => {
    if (!enabled || !normalizedKey || cachedForKey) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchProductsRemote(trimmed, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) {
            setFetchedState({ key: normalizedKey, products: data });
          }
        })
        .catch(() => {
          // Ignorera avbrutna förfrågningar
        });
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, trimmed, normalizedKey, cachedForKey]);

  const matchedProducts = useMemo(() => {
    if (!enabled || !normalizedKey) return [];
    if (cachedForKey) return cachedForKey;
    return fetchedState.key === normalizedKey ? fetchedState.products : [];
  }, [enabled, normalizedKey, cachedForKey, fetchedState]);

  const loaded =
    Boolean(normalizedKey) &&
    (Boolean(cachedForKey) || fetchedState.key === normalizedKey);

  const refreshRecent = useCallback(() => {
    setRecent(getRecentSearches());
  }, []);

  const recordSearch = useCallback((term: string) => {
    setRecent(saveRecentSearch(term));
  }, []);

  const removeHistory = useCallback(() => {
    clearRecentSearches();
    setRecent([]);
  }, []);

  const computeSuggestions = useCallback(
    (rawQuery: string) => {
      const q = rawQuery.trim().toLowerCase();
      if (!q) {
        return { textSuggestions: [] as string[], productMatches: [] as Product[] };
      }

      const productMatches = matchedProducts.slice(0, 4);

      // Bygg dedupade textförslag från kategorier, trendande sökord och matchande produktnamn
      const seen = new Set<string>();
      const textSuggestions: string[] = [];

      const addIfMatch = (candidate: string) => {
        const clean = candidate.trim();
        const key = clean.toLowerCase();
        if (!clean || seen.has(key)) return;
        if (key.includes(q)) {
          seen.add(key);
          textSuggestions.push(clean);
        }
      };

      for (const h of HOT_SEARCH_TERMS) addIfMatch(h.term);
      for (const c of categories) addIfMatch(c.name);
      for (const p of matchedProducts) {
        if (textSuggestions.length >= 8) break;
        addIfMatch(p.name);
      }

      return {
        textSuggestions: textSuggestions.slice(0, 8),
        productMatches,
      };
    },
    [matchedProducts, categories]
  );

  return {
    loaded,
    recent,
    refreshRecent,
    recordSearch,
    removeHistory,
    computeSuggestions,
  };
}

function ProductSuggestionList({
  products,
  onSelect,
}: {
  products: Product[];
  onSelect: () => void;
}) {
  const { formatPrice, t } = useLocale();
  if (products.length === 0) return null;

  return (
    <div className="border-t border-[#f0f0f0] px-3.5 py-3">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#767676]">
        {t.relevantProducts}
      </p>
      <ul className="space-y-1.5">
        {products.map((product) => {
          const image = product.images?.[0]?.url ?? null;
          const hasDiscount =
            product.compare_price !== null &&
            product.compare_price > product.price;

          return (
            <li key={product.id}>
              <Link
                href={`/products/${product.slug}`}
                onClick={onSelect}
                className="flex items-center gap-3 p-1.5 rounded-[2px] hover:bg-[#edeef0] transition-colors"
              >
                <div className="relative h-[54px] w-[42px] shrink-0 overflow-hidden bg-[#f5f5f5]">
                  {image ? (
                    <Image
                      src={image}
                      alt={product.name}
                      fill
                      sizes="42px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <ShoppingBag className="h-4 w-4 text-[#cccccc]" />
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-normal text-[#222222]">
                    {product.name}
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span
                      className={`text-[13px] font-bold ${
                        hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
                      }`}
                    >
                      {formatPrice(product.price)}
                    </span>
                    {hasDiscount && (
                      <span className="text-[11px] text-[#959595] line-through">
                        {formatPrice(product.compare_price!)}
                      </span>
                    )}
                  </div>
                </div>

                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[#999999]"
                  strokeWidth={1.75}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   DESKTOP SEARCH BAR — SHEIN `.bsc-search-box` + Dropdown
   ═══════════════════════════════════════════════════════════════════════ */
export function SheinDesktopSearchBar({
  categories,
}: {
  categories: Category[];
}) {
  const router = useRouter();
  const { t } = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const {
    loaded,
    recent,
    refreshRecent,
    recordSearch,
    removeHistory,
    computeSuggestions,
  } = useSheinSearchData(categories, open, q);

  const { textSuggestions, productMatches } = useMemo(
    () => computeSuggestions(q),
    [computeSuggestions, q]
  );

  // Stäng dropdown vid klick utanför
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const executeSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    recordSearch(trimmed);
    setQ(trimmed);
    setOpen(false);
    setActiveIndex(-1);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && textSuggestions[activeIndex]) {
      executeSearch(textSuggestions[activeIndex]);
      return;
    }
    executeSearch(q);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    } else if (e.key === "ArrowDown" && textSuggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % textSuggestions.length);
    } else if (e.key === "ArrowUp" && textSuggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? textSuggestions.length - 1 : prev - 1
      );
    }
  };

  const handleClear = () => {
    setQ("");
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const hasQuery = q.trim().length > 0;

  return (
    <div ref={containerRef} className="relative w-full max-w-[600px]">
      <form onSubmit={handleSubmit}>
        <div className="flex items-center h-[38px] bg-white rounded-none border border-[#222222] focus-within:border-[#000000] pr-[3px] transition-colors">
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActiveIndex(-1);
              if (!open) {
                refreshRecent();
                setOpen(true);
              }
            }}
            onFocus={() => {
              refreshRecent();
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t.searchPlaceholder}
            aria-label="Sök produkter"
            autoComplete="off"
            className="flex-1 h-full pl-3 pr-2 text-[13px] text-[#222222] placeholder-[#767676] outline-none bg-transparent min-w-0"
          />

          {/* SHEIN rund grå rensa-knapp (×) */}
          {q.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Rensa sökfält"
              className="mr-2 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#959595] text-white hover:bg-[#666666] transition-colors cursor-pointer"
            >
              <X className="h-2.5 w-2.5" strokeWidth={2.75} />
            </button>
          )}

          {/* SHEIN infälld svart sökknapp (54×32px) */}
          <button
            type="submit"
            className="flex items-center justify-center bg-[#222222] hover:bg-black text-white w-[54px] h-[32px] rounded-none shrink-0 transition-colors cursor-pointer"
            aria-label="Sök"
          >
            <Search className="h-[19px] w-[19px]" strokeWidth={2} />
          </button>
        </div>
      </form>

      {/* Dropdown-panel i SHEIN-stil */}
      {open && (
        <div className="absolute top-full left-0 right-0 bg-white border border-t-0 border-[#e5e5e5] shadow-[0_8px_24px_rgba(0,0,0,0.14)] z-50 max-h-[540px] overflow-y-auto text-[#222222]">
          {!hasQuery ? (
            <div className="px-3.5 py-3.5 space-y-4">
              {/* Senaste sökning (Tidigare sökningar) */}
              {recent.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-[16px] font-normal text-[#222222]">
                      {t.recentSearches}
                    </h3>
                    <button
                      type="button"
                      onClick={removeHistory}
                      aria-label={t.clear}
                      title={t.clear}
                      className="flex h-6 w-6 items-center justify-center text-[#666666] hover:text-[#000000] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => executeSearch(term)}
                        className="inline-flex h-[30px] items-center rounded-[4px] bg-[#f6f6f6] px-2.5 text-[12px] text-[#222222] hover:bg-[#ebebeb] transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sök och hitta (Populära & trendande sökningar) */}
              <div>
                <h3 className="mb-2.5 text-[16px] font-normal text-[#222222]">
                  {t.searchAndDiscover}
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {HOT_SEARCH_TERMS.map(({ term, hot }) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="inline-flex h-[30px] items-center gap-1 rounded-[4px] bg-[#f6f6f6] px-2.5 text-[12px] text-[#222222] hover:bg-[#ebebeb] transition-colors cursor-pointer"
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
              </div>
            </div>
          ) : (
            <div>
              {/* Automatiska sökförslag */}
              {textSuggestions.length > 0 && (
                <ul className="py-1.5">
                  {textSuggestions.map((suggestion, idx) => (
                    <li key={suggestion}>
                      <button
                        type="button"
                        onClick={() => executeSearch(suggestion)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex h-[32px] w-full items-center gap-2 px-3 text-left text-[13px] transition-colors cursor-pointer ${
                          activeIndex === idx
                            ? "bg-[#edeef0]"
                            : "hover:bg-[#edeef0]"
                        }`}
                      >
                        <Search
                          className="h-3.5 w-3.5 shrink-0 text-[#666666]"
                          strokeWidth={1.8}
                        />
                        <HighlightedSuggestion text={suggestion} query={q} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* Relevanta produktförslag med bild & pris */}
              <ProductSuggestionList
                products={productMatches}
                onSelect={() => {
                  recordSearch(q.trim());
                  setOpen(false);
                }}
              />

              {/* Tomt läge i dropdown när inga förslag eller produkter matchar */}
              {loaded &&
                textSuggestions.length === 0 &&
                productMatches.length === 0 && (
                  <SheinEmptyProductsState
                    compact
                    title={t.noProductsFound}
                    subtitle={`"${q.trim()}"`}
                  />
                )}

              {/* Visa alla sökresultat */}
              <button
                type="button"
                onClick={() => executeSearch(q)}
                className="flex w-full items-center justify-between border-t border-[#f0f0f0] px-3.5 py-2.5 text-[12px] font-semibold text-[#222222] hover:bg-[#f6f6f6] transition-colors cursor-pointer"
              >
                <span className="truncate">
                  {t.showAllSearchResultsFor} &quot;{q.trim()}&quot;
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#666666]" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MOBILE SEARCH BAR + SHEIN FULL-SCREEN OVERLAY (`m.shein.se/presearch`)
   ═══════════════════════════════════════════════════════════════════════ */
export function SheinMobileSearchBar({
  categories,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
}: {
  categories: Category[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const overlayInputRef = useRef<HTMLInputElement>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const overlayOpen = controlledOpen ?? internalOpen;
  const setOverlayOpen = useCallback(
    (next: boolean) => {
      if (onOpenChange) {
        onOpenChange(next);
      } else {
        setInternalOpen(next);
      }
    },
    [onOpenChange]
  );
  const [q, setQ] = useState("");
  const [hotIdx, setHotIdx] = useState(0);

  const {
    loaded,
    recent,
    refreshRecent,
    recordSearch,
    removeHistory,
    computeSuggestions,
  } = useSheinSearchData(categories, overlayOpen, q);

  useEffect(() => {
    const timer = setInterval(() => {
      setHotIdx((prev) => (prev + 1) % HOT_SEARCH_TERMS.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  const { textSuggestions, productMatches } = useMemo(
    () => computeSuggestions(q),
    [computeSuggestions, q]
  );

  useEffect(() => {
    if (overlayOpen) {
      refreshRecent();
      document.body.style.overflow = "hidden";
      const timer = setTimeout(() => overlayInputRef.current?.focus(), 40);
      return () => {
        clearTimeout(timer);
        document.body.style.overflow = "";
      };
    }
  }, [overlayOpen, refreshRecent]);

  const openOverlay = () => {
    refreshRecent();
    setOverlayOpen(true);
  };

  const executeSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    recordSearch(trimmed);
    setQ(trimmed);
    setOverlayOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(q);
  };

  const hasQuery = q.trim().length > 0;
  const rotatingPlaceholder = HOT_SEARCH_TERMS[hotIdx]?.term ?? t.searchPlaceholder;

  return (
    <>
      {/* Kompakt SHEIN inline-sökfält i mobilheadern (6px radius, 1.5px #222 ram, roterande sökord) */}
      {!hideTrigger && (
        <button
          type="button"
          onClick={openOverlay}
          aria-label="Öppna sök"
          className="flex flex-1 min-w-0 items-center h-[34px] bg-white border-[1.5px] border-[#222222] rounded-[6px] overflow-hidden pr-[2px] text-left cursor-pointer"
        >
          <span className="flex-1 pl-3 pr-2 text-[13px] text-[#222222] truncate">
            {q || rotatingPlaceholder}
          </span>
          <span className="flex items-center justify-center bg-[#222222] text-white w-[40px] h-[28px] rounded-[4px] shrink-0">
            <Search className="h-4 w-4" strokeWidth={2.1} />
          </span>
        </button>
      )}

      {/* SHEIN helskärms-sökvy på mobil */}
      {overlayOpen && (
        <div
          className="fixed inset-0 z-[70] flex flex-col bg-white text-[#222222]"
          role="dialog"
          aria-modal="true"
          aria-label="Sök produkter"
        >
          {/* Topprad: Tillbaka-pil + rundat sökfält med rensa-knapp och svart sökknapp */}
          <div className="flex items-center gap-1.5 h-[52px] px-2.5 border-b border-[#f0f0f0] shrink-0">
            <button
              type="button"
              onClick={() => setOverlayOpen(false)}
              aria-label="Stäng sök"
              className="flex h-9 w-8 shrink-0 items-center justify-center text-[#000000] cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" strokeWidth={1.8} />
            </button>

            <form onSubmit={handleSubmit} className="flex-1 min-w-0">
              <div className="flex items-center h-[36px] bg-white border-[1.5px] border-[#000000] rounded-full overflow-hidden pr-[2.5px]">
                <input
                  ref={overlayInputRef}
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  autoComplete="off"
                  className="flex-1 h-full pl-3.5 pr-1.5 text-[14px] text-[#222222] placeholder-[#767676] outline-none bg-transparent min-w-0 [&::-webkit-search-cancel-button]:hidden"
                />

                {q.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      overlayInputRef.current?.focus();
                    }}
                    aria-label="Rensa sökfält"
                    className="mr-1.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#959595] text-white cursor-pointer"
                  >
                    <X className="h-2.5 w-2.5" strokeWidth={2.75} />
                  </button>
                )}

                <button
                  type="submit"
                  aria-label="Sök"
                  className="flex items-center justify-center bg-[#222222] text-white w-[44px] h-[29px] rounded-full shrink-0 cursor-pointer"
                >
                  <Search className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </form>
          </div>

          {/* Innehåll: Tidigare + Populära sökningar ELLER Live-sökförslag + Produkter */}
          <div className="flex-1 overflow-y-auto">
            {!hasQuery ? (
              <div className="px-3.5 py-4 space-y-6">
                {recent.length > 0 && (
                  <section>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-[15px] font-bold text-[#000000]">
                        {t.recentSearches}
                      </h2>
                      <button
                        type="button"
                        onClick={removeHistory}
                        aria-label={t.clear}
                        className="flex h-7 w-7 items-center justify-center text-[#222222] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recent.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => executeSearch(term)}
                          className="inline-flex h-[30px] items-center rounded-[4px] bg-[#f6f6f6] px-3 text-[12px] text-[#222222] active:bg-[#e5e5e5] cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section>
                  <h2 className="mb-3 text-[15px] font-bold text-[#000000]">
                    {t.searchAndDiscover}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {HOT_SEARCH_TERMS.map(({ term, hot }) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => executeSearch(term)}
                        className="inline-flex h-[30px] items-center gap-1 rounded-[4px] bg-[#f6f6f6] px-3 text-[12px] text-[#222222] active:bg-[#e5e5e5] cursor-pointer"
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
              <div>
                {textSuggestions.length > 0 && (
                  <ul className="divide-y divide-[#f2f2f2]">
                    {textSuggestions.map((suggestion) => (
                      <li key={suggestion}>
                        <button
                          type="button"
                          onClick={() => executeSearch(suggestion)}
                          className="flex h-[44px] w-full items-center gap-2.5 px-4 text-left text-[14px] active:bg-[#f6f6f6] cursor-pointer"
                        >
                          <Search
                            className="h-4 w-4 shrink-0 text-[#666666]"
                            strokeWidth={1.75}
                          />
                          <HighlightedSuggestion text={suggestion} query={q} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <ProductSuggestionList
                  products={productMatches}
                  onSelect={() => {
                    recordSearch(q.trim());
                    setOverlayOpen(false);
                  }}
                />

                {loaded &&
                  textSuggestions.length === 0 &&
                  productMatches.length === 0 && (
                    <SheinEmptyProductsState
                      compact
                      title={t.noProductsFound}
                      subtitle={`"${q.trim()}"`}
                    />
                  )}

                <button
                  type="button"
                  onClick={() => executeSearch(q)}
                  className="flex w-full items-center justify-between border-t border-[#f0f0f0] px-4 py-3.5 text-[13px] font-bold text-[#222222] active:bg-[#f6f6f6] cursor-pointer"
                >
                  <span className="truncate">
                    {t.showAllSearchResultsFor} &quot;{q.trim()}&quot;
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#666666]" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
