"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  Headphones,
  Heart,
  Package,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  User,
} from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { useHydration } from "@/hooks/useHydration";
import type { Product } from "@/types";

const WISHLIST_PREFIX = "shopnow-wishlist-";

function readWishlistedIds(): string[] {
  if (typeof window === "undefined") return [];
  const ids: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(WISHLIST_PREFIX)) {
        if (window.localStorage.getItem(key) === "1") {
          ids.push(key.slice(WISHLIST_PREFIX.length));
        }
      }
    }
  } catch {
    // Ignorera lagringsfel
  }
  return ids;
}

function setWishlistFlag(productId: string, saved: boolean) {
  if (typeof window === "undefined") return;
  try {
    const key = `${WISHLIST_PREFIX}${productId}`;
    if (saved) {
      window.localStorage.setItem(key, "1");
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignorera lagringsfel
  }
}

function getDiscountPercent(product: Product): number {
  if (
    product.compare_price !== null &&
    product.compare_price > product.price
  ) {
    return Math.round(
      ((product.compare_price - product.price) / product.compare_price) * 100
    );
  }
  return 0;
}

function getVariantOptions(product: Product) {
  const all = [product, ...(product.variants ?? [])];
  const colors = Array.from(
    new Set(
      all
        .map((v) => v.color?.trim())
        .filter((c): c is string => Boolean(c && c.length > 0))
    )
  );
  const sizes = Array.from(
    new Set(
      all
        .map((v) => v.size?.trim())
        .filter((s): s is string => Boolean(s && s.length > 0))
    )
  );
  return { colors, sizes };
}

export default function WishlistPage() {
  const hydrated = useHydration();
  const addItem = useCartStore((s) => s.addItem);
  const cartCount = useCartStore((s) => s.itemCount());

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"items" | "sale">("items");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [manageMode, setManageMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  // Läs sparade favoriter från befintliga localStorage-nycklar och hämta produkter
  useEffect(() => {
    let cancelled = false;

    fetch("/api/products")
      .then((res) => (res.ok ? (res.json() as Promise<Product[]>) : []))
      .then((data) => {
        if (!cancelled) {
          setSavedIds(readWishlistedIds());
          setAllProducts(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSavedIds(readWishlistedIds());
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const savedProducts = useMemo(() => {
    const matched: Product[] = [];
    for (const product of allProducts) {
      if (savedSet.has(product.id)) {
        matched.push(product);
      } else if (product.variants?.some((v) => savedSet.has(v.id))) {
        const variant = product.variants.find((v) => savedSet.has(v.id));
        if (variant) matched.push(variant);
      }
    }
    return matched;
  }, [allProducts, savedSet]);

  const discountedSaved = useMemo(
    () =>
      savedProducts.filter(
        (p) => p.compare_price !== null && p.compare_price > p.price
      ),
    [savedProducts]
  );

  const displayedSaved = useMemo(() => {
    const base = activeTab === "sale" ? discountedSaved : savedProducts;
    if (onlyInStock) return base.filter((p) => p.stock > 0);
    return base;
  }, [activeTab, discountedSaved, savedProducts, onlyInStock]);

  const recommendations = useMemo(
    () => allProducts.filter((p) => !savedSet.has(p.id)).slice(0, 10),
    [allProducts, savedSet]
  );

  const toggleFavorite = useCallback((productId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(productId);
      setWishlistFlag(productId, !exists);
      if (exists) {
        setSelectedIds((sel) => sel.filter((id) => id !== productId));
        return prev.filter((id) => id !== productId);
      }
      return [productId, ...prev];
    });
  }, []);

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    selectedIds.forEach((id) => setWishlistFlag(id, false));
    setSavedIds((prev) => prev.filter((id) => !selectedIds.includes(id)));
    setSelectedIds([]);
    setManageMode(false);
  };

  const toggleSelect = (productId: string) => {
    setSelectedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleMoveToCart = (product: Product) => {
    if (product.stock <= 0) return;
    addItem(product, 1, product.color ?? null, product.size ?? null);
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1500);
  };

  const displayCartCount = hydrated ? cartCount : 0;

  return (
    <main className="min-h-screen bg-white pb-24 lg:pb-16 text-[#222222]">
      {/* ═══════════════════════════════════════════════════════════════
          MOBIL TOPPRAD (< lg) — SHEIN m.shein.se/wishlist
          ═══════════════════════════════════════════════════════════════ */}
      <div className="lg:hidden sticky top-0 z-30 flex h-[44px] items-center justify-between border-b border-[#f0f0f0] bg-white px-3">
        <Link
          href="/konto"
          aria-label="Tillbaka"
          className="flex h-8 w-8 items-center justify-center text-[#000000]"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.8} />
        </Link>

        <h1 className="text-[16px] font-bold text-[#000000]">Önskelista</h1>

        <Link
          href="/cart"
          aria-label="Varukorg"
          className="relative flex h-8 w-8 items-center justify-center text-[#000000]"
        >
          <ShoppingCart className="h-5 w-5" strokeWidth={1.7} />
          {displayCartCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#fa6338] px-1 text-[9px] font-bold text-white">
              {displayCartCount > 99 ? "99+" : displayCartCount}
            </span>
          )}
        </Link>
      </div>

      <div className="mx-auto max-w-[1350px] px-0 sm:px-6 pt-0 lg:pt-4">
        {/* Brödsmula (desktop — SHEIN "Hem / Önskelista") */}
        <nav
          aria-label="Brödsmula"
          className="hidden lg:flex items-center gap-2 text-[12px] text-[#767676] mb-5"
        >
          <Link href="/" className="hover:text-[#222222] transition-colors">
            Hem
          </Link>
          <span>/</span>
          <Link
            href="/konto"
            className="hover:text-[#222222] transition-colors"
          >
            Egen sida
          </Link>
          <span>/</span>
          <span className="text-[#222222]">Önskelista</span>
        </nav>

        <div className="flex items-start gap-8">
          {/* Vänster kontomeny (desktop — SHEIN 220px Egen sida) */}
          <aside className="hidden lg:block w-[220px] shrink-0 pt-1">
            <h2 className="mb-5 text-[18px] font-bold text-[#222222]">
              Egen sida
            </h2>
            <div className="space-y-5 text-[13px]">
              <div>
                <p className="mb-2.5 text-[14px] font-bold text-[#222222]">
                  Mitt Konto
                </p>
                <ul className="space-y-2 text-[#666666]">
                  <li>
                    <Link
                      href="/konto"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <User className="h-4 w-4" strokeWidth={1.6} />
                      <span>Översikt</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/account"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <User className="h-4 w-4" strokeWidth={1.6} />
                      <span>Min Profil</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/orders"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <Package className="h-4 w-4" strokeWidth={1.6} />
                      <span>Mina Beställningar</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-[#f0f0f0] pt-4">
                <p className="mb-2.5 text-[14px] font-bold text-[#222222]">
                  Min Oro
                </p>
                <ul className="space-y-2">
                  <li>
                    <Link
                      href="/wishlist"
                      className="flex items-center gap-2 font-bold text-[#000000]"
                    >
                      <Heart
                        className="h-4 w-4 fill-[#000000] text-[#000000]"
                        strokeWidth={1.6}
                      />
                      <span>Önskelista</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-[#f0f0f0] pt-4">
                <Link
                  href="/contact"
                  className="flex items-center gap-2 text-[#666666] hover:text-[#000000] transition-colors"
                >
                  <Headphones className="h-4 w-4" strokeWidth={1.6} />
                  <span>Kundservice</span>
                </Link>
              </div>
            </div>
          </aside>

          {/* Huvudkolumn — SHEIN MIN ÖNSKELISTA */}
          <div className="min-w-0 flex-1">
            {/* Desktop centrerad rubrik */}
            <h1 className="hidden lg:block text-center text-[24px] font-bold uppercase tracking-wide text-[#222222] mb-4">
              Min önskelista
            </h1>

            {/* SHEIN 50/50 primärflikar (ARTIKLAR / PRISSÄNKT) */}
            <div
              role="tablist"
              aria-label="Önskelista flikar"
              className="grid grid-cols-2 border-b border-[#ebebeb] bg-white"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "items"}
                onClick={() => setActiveTab("items")}
                className={`relative h-[44px] lg:h-[54px] text-[14px] lg:text-[17px] uppercase tracking-wide transition-colors cursor-pointer ${
                  activeTab === "items"
                    ? "font-bold text-[#222222]"
                    : "font-normal text-[#767676] hover:text-[#222222]"
                }`}
              >
                Artiklar({savedProducts.length})
                {activeTab === "items" && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 lg:w-28 h-[3px] bg-[#222222]" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "sale"}
                onClick={() => setActiveTab("sale")}
                className={`relative h-[44px] lg:h-[54px] text-[14px] lg:text-[17px] uppercase tracking-wide transition-colors cursor-pointer ${
                  activeTab === "sale"
                    ? "font-bold text-[#222222]"
                    : "font-normal text-[#767676] hover:text-[#222222]"
                }`}
              >
                Prissänkt({discountedSaved.length})
                {activeTab === "sale" && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 lg:w-28 h-[3px] bg-[#222222]" />
                )}
              </button>
            </div>

            {/* ── SPARADE PRODUKTER ELLER TOMT LÄGE ──────────────────── */}
            {loading ? (
              <div className="px-3 sm:px-0 py-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="space-y-2 animate-pulse">
                    <div className="aspect-[3/4] bg-[#f4f4f4]" />
                    <div className="h-3.5 w-3/4 bg-[#f4f4f4]" />
                    <div className="h-4 w-1/3 bg-[#f4f4f4]" />
                  </div>
                ))}
              </div>
            ) : displayedSaved.length === 0 ? (
              <div className="px-4 sm:px-0">
                {/* Tom önskelista — SHEIN Desktop & Mobil */}
                <div className="py-12 lg:py-14 text-center">
                  <div className="mx-auto mb-4 flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#fafafa] lg:hidden">
                    <Heart
                      className="h-10 w-10 text-[#cccccc]"
                      strokeWidth={1.3}
                    />
                  </div>
                  <p className="text-[13px] sm:text-[14px] text-[#666666]">
                    {activeTab === "sale" && savedProducts.length > 0
                      ? "Inga av dina sparade favoriter är prissänkta just nu."
                      : "Du har inga sparade artiklar på din Önskelista."}
                  </p>
                  <p className="mt-1 hidden lg:block text-[13px] text-[#767676]">
                    Anpassa din shoppingupplevelse med vår Önskelista
                  </p>

                  {activeTab === "sale" && savedProducts.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab("items")}
                      className="mt-5 inline-flex h-[42px] min-w-[200px] items-center justify-center border border-[#222222] bg-white px-6 text-[13px] font-bold uppercase tracking-wider text-[#222222] hover:bg-[#222222] hover:text-white transition-colors cursor-pointer"
                    >
                      Visa alla sparade
                    </button>
                  ) : (
                    <Link
                      href="/products"
                      className="mt-5 inline-flex h-[42px] min-w-[160px] lg:min-w-[240px] items-center justify-center bg-[#000000] lg:bg-white lg:border lg:border-[#222222] px-7 text-[13px] font-bold uppercase tracking-wider text-white lg:text-[#222222] lg:hover:bg-[#222222] lg:hover:text-white transition-colors"
                    >
                      Shoppa nu
                    </Link>
                  )}
                </div>

                {/* SHEIN "Gilla det"-sektion (identisk med desktop & mobil) */}
                <div className="border-t border-[#e5e5e5] py-8 lg:py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
                  <div>
                    <h2 className="text-[18px] lg:text-[20px] font-bold text-[#222222]">
                      Gilla det
                    </h2>
                    <p className="mt-1 text-[13px] text-[#767676]">
                      Spara allt du gillar på en sida
                    </p>
                    <ul className="mt-4 space-y-2 text-[13px] text-[#222222]">
                      <li className="flex items-center gap-2">
                        <Heart className="h-3.5 w-3.5 fill-[#222222] text-[#222222] shrink-0" />
                        <span>Tänk igenom innan du köper</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Heart className="h-3.5 w-3.5 fill-[#222222] text-[#222222] shrink-0" />
                        <span>Flytta enkelt favoriter direkt till varukorgen</span>
                      </li>
                    </ul>
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-center border border-[#e5e5e5] bg-[#fafafa] px-5 py-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#e5e5e5]">
                      <Heart
                        className="h-5 w-5 fill-[#fa6338] text-[#fa6338]"
                        strokeWidth={1.8}
                      />
                    </span>
                    <div className="text-[12px]">
                      <p className="font-bold text-[#222222]">
                        Klicka på hjärtat
                      </p>
                      <p className="text-[#767676]">
                        Spara produkter nedan eller på produktsidan
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ── POPULERAD ÖNSKELISTA (SHEIN `.wish-nav` + 3:4-kort) ── */
              <div className="px-3 sm:px-0 py-4">
                {/* Verktygsrad: antal, lagerfilter och Hantera (bulk-ta bort) */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[12px] text-[#767676]">
                      {displayedSaved.length}{" "}
                      {displayedSaved.length === 1 ? "artikel" : "artiklar"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOnlyInStock((v) => !v)}
                      className={`h-[28px] rounded-full px-3 text-[11px] transition-colors cursor-pointer ${
                        onlyInStock
                          ? "border border-[#222222] bg-white font-bold text-[#222222]"
                          : "bg-[#f5f5f5] text-[#666666] hover:bg-[#ebebeb]"
                      }`}
                    >
                      I lager
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[12px]">
                    {manageMode ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedIds(
                              selectedIds.length === displayedSaved.length
                                ? []
                                : displayedSaved.map((p) => p.id)
                            )
                          }
                          className="text-[#222222] hover:underline cursor-pointer"
                        >
                          {selectedIds.length === displayedSaved.length
                            ? "Avmarkera alla"
                            : "Välj alla"}
                        </button>
                        <button
                          type="button"
                          onClick={handleBulkDelete}
                          disabled={selectedIds.length === 0}
                          className="font-bold text-[#fa6338] disabled:text-[#aaaaaa] cursor-pointer disabled:cursor-not-allowed"
                        >
                          Ta bort ({selectedIds.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setManageMode(false);
                            setSelectedIds([]);
                          }}
                          className="text-[#666666] hover:text-[#000000] cursor-pointer"
                        >
                          Avbryt
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setManageMode(true)}
                        className="font-semibold text-[#222222] hover:underline cursor-pointer"
                      >
                        Hantera
                      </button>
                    )}
                  </div>
                </div>

                {/* SHEIN 3:4-produktgrid för sparade favoriter */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-2.5 gap-y-5 sm:gap-x-4 sm:gap-y-6">
                  {displayedSaved.map((product) => {
                    const image = product.images?.[0]?.url ?? null;
                    const discountPct = getDiscountPercent(product);
                    const hasDiscount = discountPct > 0;
                    const { colors, sizes } = getVariantOptions(product);
                    const isSelected = selectedIds.includes(product.id);
                    const isAdded = justAddedId === product.id;
                    const outOfStock = product.stock <= 0;

                    return (
                      <article
                        key={product.id}
                        className="group flex flex-col bg-white"
                      >
                        {/* 3:4 porträttbild */}
                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#f5f5f5]">
                          <Link
                            href={`/products/${product.slug}`}
                            className="block h-full w-full"
                          >
                            {image ? (
                              <Image
                                src={image}
                                alt={product.name}
                                fill
                                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                unoptimized
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center">
                                <ShoppingBag className="h-8 w-8 text-[#cccccc]" />
                              </span>
                            )}
                          </Link>

                          {/* Rabattetikett uppe till vänster */}
                          {hasDiscount && (
                            <span className="absolute top-0 left-0 bg-[#fa6338] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                              -{discountPct}%
                            </span>
                          )}

                          {/* Ta bort eller kryssruta (Hantera-läge) uppe till höger */}
                          {manageMode ? (
                            <button
                              type="button"
                              onClick={() => toggleSelect(product.id)}
                              aria-label={`Välj ${product.name}`}
                              className={`absolute top-2 right-2 flex h-5 w-5 items-center justify-center border transition-colors cursor-pointer ${
                                isSelected
                                  ? "border-[#000000] bg-[#000000] text-white"
                                  : "border-[#222222] bg-white/95"
                              }`}
                            >
                              {isSelected && (
                                <Check className="h-3.5 w-3.5" strokeWidth={3} />
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleFavorite(product.id)}
                              aria-label="Ta bort från önskelista"
                              title="Ta bort från önskelista"
                              className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#222222] shadow-sm hover:bg-white hover:text-[#fa6338] transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                            </button>
                          )}

                          {/* Slutsåld-remsa */}
                          {outOfStock && (
                            <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-white">
                              Slutsåld
                            </span>
                          )}
                        </div>

                        {/* Produktinfo */}
                        <div className="pt-2 flex flex-1 flex-col justify-between">
                          <div>
                            <Link
                              href={`/products/${product.slug}`}
                              className="line-clamp-1 text-[12px] sm:text-[13px] font-normal text-[#222222] hover:underline"
                            >
                              {product.name}
                            </Link>

                            {/* Färg- & storleksalternativ */}
                            {(colors.length > 0 || sizes.length > 0) && (
                              <p className="mt-0.5 truncate text-[11px] text-[#767676]">
                                {colors.length > 0 &&
                                  `${colors.slice(0, 2).join(", ")}${colors.length > 2 ? ` +${colors.length - 2}` : ""}`}
                                {colors.length > 0 && sizes.length > 0 && " · "}
                                {sizes.length > 0 &&
                                  `Stl ${sizes.slice(0, 3).join("/")}`}
                              </p>
                            )}
                          </div>

                          {/* Prisrad + SHEIN pill-formad varukorgsknapp */}
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="flex items-baseline gap-1.5 min-w-0">
                              <span
                                className={`text-[15px] font-bold leading-none ${
                                  hasDiscount
                                    ? "text-[#fa6338]"
                                    : "text-[#222222]"
                                }`}
                              >
                                {product.price.toLocaleString("sv-SE")}
                                <span className="text-[11px] ml-0.5">kr</span>
                              </span>
                              {hasDiscount && (
                                <span className="text-[11px] text-[#959595] line-through">
                                  {product.compare_price!.toLocaleString(
                                    "sv-SE"
                                  )}
                                  kr
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleMoveToCart(product)}
                              disabled={outOfStock}
                              aria-label="Lägg i varukorg"
                              title="Flytta till varukorgen"
                              className={`flex h-[26px] min-w-[40px] shrink-0 items-center justify-center rounded-full border px-2.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                isAdded
                                  ? "border-[#007d49] bg-[#007d49] text-white"
                                  : "border-[#222222] bg-white text-[#222222] hover:bg-[#222222] hover:text-white"
                              }`}
                            >
                              {isAdded ? (
                                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                              ) : (
                                <ShoppingCart
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.8}
                                />
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── "Du Kanske Också Gillar" (SHEIN produktrekommendationer) ── */}
            {recommendations.length > 0 && (
              <section className="mt-8 border-t border-[#f0f0f0] pt-6 px-3 sm:px-0">
                <h2 className="mb-5 text-center text-[15px] lg:text-[20px] font-bold text-[#222222] flex items-center justify-center gap-2">
                  <span className="text-[10px] text-[#cccccc] lg:hidden">◆</span>
                  <span>Du Kanske Också Gillar</span>
                  <span className="text-[10px] text-[#cccccc] lg:hidden">◆</span>
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-2.5 gap-y-5 sm:gap-x-3.5 sm:gap-y-6">
                  {recommendations.map((product) => {
                    const image = product.images?.[0]?.url ?? null;
                    const discountPct = getDiscountPercent(product);
                    const hasDiscount = discountPct > 0;
                    const isAdded = justAddedId === product.id;

                    return (
                      <article
                        key={product.id}
                        className="group flex flex-col bg-white"
                      >
                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#f5f5f5]">
                          <Link
                            href={`/products/${product.slug}`}
                            className="block h-full w-full"
                          >
                            {image ? (
                              <Image
                                src={image}
                                alt={product.name}
                                fill
                                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                unoptimized
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center">
                                <ShoppingBag className="h-7 w-7 text-[#cccccc]" />
                              </span>
                            )}
                          </Link>

                          {hasDiscount && (
                            <span className="absolute top-0 left-0 bg-[#fa6338] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                              -{discountPct}%
                            </span>
                          )}

                          {/* Hjärta för att spara direkt i önskelistan */}
                          <button
                            type="button"
                            onClick={() => toggleFavorite(product.id)}
                            aria-label="Spara i önskelista"
                            title="Spara i önskelista"
                            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#222222] shadow-sm hover:bg-white hover:text-[#fa6338] transition-colors cursor-pointer"
                          >
                            <Heart className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </button>
                        </div>

                        <div className="pt-2 flex flex-1 flex-col justify-between">
                          <Link
                            href={`/products/${product.slug}`}
                            className="line-clamp-1 text-[12px] text-[#222222] hover:underline"
                          >
                            {product.name}
                          </Link>

                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span
                              className={`text-[14px] font-bold leading-none ${
                                hasDiscount
                                  ? "text-[#fa6338]"
                                  : "text-[#222222]"
                              }`}
                            >
                              {product.price.toLocaleString("sv-SE")}
                              <span className="text-[11px] ml-0.5">kr</span>
                            </span>

                            <button
                              type="button"
                              onClick={() => handleMoveToCart(product)}
                              disabled={product.stock <= 0}
                              aria-label="Lägg i varukorg"
                              className={`flex h-[25px] min-w-[38px] shrink-0 items-center justify-center rounded-full border px-2 transition-colors cursor-pointer disabled:opacity-40 ${
                                isAdded
                                  ? "border-[#007d49] bg-[#007d49] text-white"
                                  : "border-[#222222] bg-white text-[#222222] hover:bg-[#222222] hover:text-white"
                              }`}
                            >
                              {isAdded ? (
                                <Check className="h-3 w-3" strokeWidth={2.5} />
                              ) : (
                                <ShoppingCart
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.8}
                                />
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
