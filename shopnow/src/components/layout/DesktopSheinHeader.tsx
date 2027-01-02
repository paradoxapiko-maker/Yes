"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Heart,
  Package,
  ShoppingBag,
} from "lucide-react";
import { UserAccountIcon } from "@/components/ui/CustomIcons";
import HeaderCartIcon from "./HeaderCartIcon";
import NowesteLogo from "./NowesteLogo";
import { DesktopSheinLocalePopover } from "./SheinLocaleSelector";
import { SheinDesktopSearchBar } from "@/components/search/SheinSearchBar";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import {
  MOBILE_CATEGORY_TREE,
  findCategoryGroupForSlug,
  type CategoryThumbnailsPayload,
  type MobileCategoryNode,
} from "@/lib/mobileCategoryTree";
import CategoryCircleImage, {
  getCachedCategoryThumbnails,
  loadCategoryThumbnails,
} from "@/components/ui/CategoryCircleImage";
import type { Category } from "@/types";

interface DesktopSheinHeaderProps {
  pathname: string;
  menuCats: Category[];
  displayCount: number;
  authenticated: boolean;
  onAccountClick: () => void;
  scrolled: boolean;
  headerHidden: boolean;
}

const FREE_SHIPPING_THRESHOLD = 390;

export default function DesktopSheinHeader({
  pathname,
  menuCats,
  displayCount,
  authenticated,
  onAccountClick,
  scrolled,
  headerHidden,
}: DesktopSheinHeaderProps) {
  const items = useCartStore((s) => s.items);
  const cartSubtotal = useCartStore((s) => s.total());

  const catBarRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [cartPreviewOpen, setCartPreviewOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeMegaSlug, setActiveMegaSlug] = useState<string>(
    MOBILE_CATEGORY_TREE[0]?.slug ?? "kvinnor"
  );
  const [thumbnails, setThumbnails] =
    useState<CategoryThumbnailsPayload | null>(() =>
      getCachedCategoryThumbnails()
    );
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (megaOpen) setMegaOpen(false);
  }
  const [prevHeaderHidden, setPrevHeaderHidden] = useState(headerHidden);
  if (headerHidden !== prevHeaderHidden) {
    setPrevHeaderHidden(headerHidden);
    if (headerHidden && megaOpen) setMegaOpen(false);
  }

  // Hämta lättviktig server-beräknad miniatyrkarta först när användaren öppnar megamenyn
  useEffect(() => {
    if (!megaOpen) return;
    let active = true;
    loadCategoryThumbnails().then((data) => {
      if (active && data) setThumbnails(data);
    });
    return () => {
      active = false;
    };
  }, [megaOpen]);

  // Map slug -> MobileCategoryNode for instant lookup
  const treeBySlug = useMemo(() => {
    const map = new Map<string, MobileCategoryNode>();
    for (const node of MOBILE_CATEGORY_TREE) {
      map.set(node.slug, node);
    }
    return map;
  }, []);

  // Category image fallback map from menuCats
  const imageBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of menuCats) {
      if (c.image && !c.image.includes("picsum.photos")) {
        map.set(c.slug, c.image);
      }
    }
    return map;
  }, [menuCats]);

  const activeMegaNode =
    treeBySlug.get(activeMegaSlug) ?? MOBILE_CATEGORY_TREE[0];

  const promoThumbs = useMemo(
    () => ({
      newIn: thumbnails?.promo.newIn ?? [],
      featured: thumbnails?.promo.featured ?? [],
      sale: thumbnails?.promo.sale ?? [],
    }),
    [thumbnails]
  );

  const activeCategoryProducts = useMemo(
    () => (activeMegaNode ? thumbnails?.highlights[activeMegaNode.slug] ?? [] : []),
    [thumbnails, activeMegaNode]
  );

  // Clear pending hover-close timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Horizontal category bar scroll state
  useEffect(() => {
    const el = catBarRef.current;
    if (!el) return;
    const updateScroll = () => {
      setCanScrollLeft(el.scrollLeft > 1);
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 1);
    };
    updateScroll();
    el.addEventListener("scroll", updateScroll, { passive: true });
    const observer = new ResizeObserver(updateScroll);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScroll);
      observer.disconnect();
    };
  }, [menuCats.length]);

  const scrollCatBar = (dir: -1 | 1) => {
    catBarRef.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  const openMegaMenu = useCallback((slug?: string) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (slug) setActiveMegaSlug(slug);
    setMegaOpen(true);
  }, []);

  const scheduleCloseMegaMenu = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setMegaOpen(false);
    }, 140);
  }, []);

  const { formatPrice, t, translateCategory } = useLocale();
  const freeShippingRemaining = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - cartSubtotal
  );

  return (
    <div
      aria-hidden={headerHidden}
      className={`hidden md:block relative bg-white text-[#222222] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        headerHidden
          ? "-translate-y-full pointer-events-none"
          : scrolled
            ? "translate-y-0 pointer-events-auto shadow-[0_2px_12px_rgba(0,0,0,0.08)]"
            : "translate-y-0 pointer-events-auto"
      }`}
      onMouseLeave={scheduleCloseMegaMenu}
    >
      {/* ═══════════════════════════════════════════════════════════════
          ROW 1 — SHEIN.com Desktop Main Bar (60px, crisp white)
          [Noweste Logo]     [Centered Wide Search Bar]     [Utility Icons]
          ═══════════════════════════════════════════════════════════════ */}
      <div className="relative z-20 bg-white border-b border-[#f2f2f2]">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-[60px] flex items-center justify-between gap-6">
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className="flex items-center shrink-0 text-[#000000] hover:opacity-80 transition-opacity shein-tap"
          aria-label="Noweste"
        >
          <NowesteLogo className="h-[24px] lg:h-[26px] w-auto" />
        </Link>

        {/* Center: SHEIN Wide Search Bar */}
        <div className="flex-1 flex justify-center min-w-0">
          <SheinDesktopSearchBar categories={menuCats} />
        </div>

        {/* Right: SHEIN Utility Icons Toolbar */}
        <div className="flex items-center gap-4 lg:gap-5 shrink-0">
          {/* 1. Account (User icon + SHEIN hover dropdown) */}
          <div className="relative group/account">
            <button
              type="button"
              onClick={onAccountClick}
              className="flex h-9 w-9 items-center justify-center text-[#222222] hover:text-[#000000] transition-colors cursor-pointer shein-tap"
              aria-label="Konto"
              title="Konto"
            >
              <UserAccountIcon className="h-[21px] w-[21px]" />
            </button>

            <div className="invisible opacity-0 translate-y-1 group-hover/account:visible group-hover/account:opacity-100 group-hover/account:translate-y-0 transition-all duration-150 absolute right-0 top-full pt-1.5 z-50">
              <div className="w-[216px] bg-white border border-[#ebebeb] shadow-[0_8px_28px_rgba(0,0,0,0.12)] p-3.5 text-[#222222]">
                <button
                  type="button"
                  onClick={onAccountClick}
                  className="w-full h-[36px] bg-[#222222] hover:bg-[#000000] text-white text-[12px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {authenticated ? t.myAccount : t.signInOrRegister}
                </button>
                <ul className="mt-2.5 pt-2.5 border-t border-[#f2f2f2] space-y-1 text-[13px]">
                  <li>
                    <Link
                      href="/orders"
                      className="flex items-center justify-between py-1.5 px-1.5 hover:bg-[#f6f6f6] text-[#222222] transition-colors"
                    >
                      <span>{t.myOrders}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#999999]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/wishlist"
                      className="flex items-center justify-between py-1.5 px-1.5 hover:bg-[#f6f6f6] text-[#222222] transition-colors"
                    >
                      <span>{t.myWishlist}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#999999]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/contact"
                      className="flex items-center justify-between py-1.5 px-1.5 hover:bg-[#f6f6f6] text-[#222222] transition-colors"
                    >
                      <span>{t.customerService}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#999999]" />
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* 2. Cart (ShoppingCart + count + SHEIN hover mini-cart preview) */}
          <div
            className="relative group/cart"
            onMouseEnter={() => setCartPreviewOpen(true)}
            onFocus={() => setCartPreviewOpen(true)}
          >
            <Link
              href="/cart"
              className="flex h-9 items-center gap-1 px-1 text-[#222222] hover:text-[#000000] transition-colors shein-tap"
              aria-label="Varukorg"
              title="Varukorg"
            >
              <HeaderCartIcon className="h-[21px] w-[21px]" strokeWidth={1.65} />
              <span
                key={displayCount}
                className="text-[13px] font-bold leading-none text-[#222222] shein-badge-pop"
              >
                {displayCount}
              </span>
            </Link>

            {cartPreviewOpen && (
            <div className="invisible opacity-0 translate-y-1 group-hover/cart:visible group-hover/cart:opacity-100 group-hover/cart:translate-y-0 transition-all duration-150 absolute right-0 top-full pt-1.5 z-50">
              <div className="w-[330px] bg-white border border-[#ebebeb] shadow-[0_10px_30px_rgba(0,0,0,0.14)] text-[#222222]">
                {items.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <ShoppingBag
                      className="mx-auto h-9 w-9 text-[#cccccc]"
                      strokeWidth={1.4}
                    />
                    <p className="mt-2.5 text-[13px] font-semibold text-[#222222]">
                      {t.emptyCartTitle}
                    </p>
                    <p className="mt-1 text-[11px] text-[#767676]">
                      Utforska våra senaste produkter och erbjudanden.
                    </p>
                    <Link
                      href="/products"
                      className="mt-4 inline-flex h-[36px] px-6 items-center justify-center bg-[#222222] hover:bg-[#000000] text-[12px] font-bold uppercase tracking-wider text-white transition-colors"
                    >
                      {t.startShopping}
                    </Link>
                  </div>
                ) : (
                  <div>
                    <div className="bg-[#f5fcfb] border-b border-[#e5f3f1] px-4 py-2 text-[11px] text-[#007b8d] font-medium">
                      {freeShippingRemaining === 0 ? (
                        <span>✓ {t.freeShippingQualified}</span>
                      ) : (
                        <span>
                          Handla för{" "}
                          <strong className="text-[#fa6338]">
                            {formatPrice(freeShippingRemaining)}
                          </strong>{" "}
                          till för fri frakt
                        </span>
                      )}
                    </div>

                    <ul className="max-h-[250px] overflow-y-auto divide-y divide-[#f2f2f2] px-4">
                      {items.slice(0, 4).map((item) => (
                        <li key={item.id} className="flex gap-3 py-3">
                          <div className="relative h-[64px] w-[50px] shrink-0 overflow-hidden bg-[#f5f5f5]">
                            {item.image ? (
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                sizes="50px"
                                className="object-cover"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center">
                                <ShoppingBag className="h-4 w-4 text-[#cccccc]" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] text-[#222222]">
                              {item.name}
                            </p>
                            {(item.color || item.size) && (
                              <p className="mt-0.5 truncate text-[11px] text-[#767676]">
                                {[item.color, item.size]
                                  .filter(Boolean)
                                  .join(" / ")}
                              </p>
                            )}
                            <div className="mt-1.5 flex items-baseline justify-between">
                              <span className="text-[13px] font-bold text-[#222222]">
                                {formatPrice(item.price)}
                              </span>
                              <span className="text-[11px] text-[#767676]">
                                ×{item.quantity}
                              </span>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>

                    {items.length > 4 && (
                      <p className="px-4 pb-2 text-center text-[11px] text-[#767676]">
                        + {items.length - 4} fler produkter i varukorgen
                      </p>
                    )}

                    <div className="border-t border-[#efefef] bg-[#fafafa] px-4 py-3">
                      <div className="mb-2.5 flex items-baseline justify-between">
                        <span className="text-[12px] text-[#666666]">
                          {t.subtotal} ({displayCount})
                        </span>
                        <span className="text-[16px] font-extrabold text-[#fa6338]">
                          {formatPrice(cartSubtotal)}
                        </span>
                      </div>
                      <Link
                        href="/cart"
                        className="flex h-[38px] w-full items-center justify-center bg-[#222222] hover:bg-[#000000] text-[12px] font-bold uppercase tracking-wider text-white transition-colors"
                      >
                        {t.viewCart} ({displayCount})
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
            )}
          </div>

          {/* 3. Wishlist */}
          <Link
            href="/wishlist"
            className="flex h-9 w-9 items-center justify-center text-[#222222] hover:text-[#000000] transition-colors shein-tap"
            aria-label="Önskelista"
            title="Önskelista"
          >
            <Heart className="h-[21px] w-[21px]" strokeWidth={1.65} />
          </Link>

          {/* 4. Orders */}
          <Link
            href="/orders"
            className="flex h-9 w-9 items-center justify-center text-[#222222] hover:text-[#000000] transition-colors shein-tap"
            aria-label="Beställningar"
            title="Beställningar"
          >
            <Package className="h-[21px] w-[21px]" strokeWidth={1.65} />
          </Link>

          {/* 5. Customer Service (SHEIN headset icon + hover menu) */}
          <div className="relative group/support">
            <Link
              href="/contact"
              className="flex h-9 w-9 items-center justify-center text-[#222222] hover:text-[#000000] transition-colors shein-tap"
              aria-label="Kundservice"
              title="Kundservice"
            >
              <Headphones className="h-[20px] w-[20px]" strokeWidth={1.65} />
            </Link>

            <div className="invisible opacity-0 translate-y-1 group-hover/support:visible group-hover/support:opacity-100 group-hover/support:translate-y-0 transition-all duration-150 absolute right-0 top-full pt-1.5 z-50">
              <div className="w-[210px] bg-white border border-[#ebebeb] shadow-[0_8px_28px_rgba(0,0,0,0.12)] py-2 text-[13px] text-[#222222]">
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new Event("noweste:open-ai-support"))
                  }
                  className="flex w-full items-center justify-between px-4 py-2 text-left font-semibold text-[#111111] hover:bg-[#f6f6f6] cursor-pointer"
                >
                  <span>Chatt · AI Kundtjänst</span>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#10b981]"
                  />
                </button>
                <div className="my-1 border-t border-[#f0f0f0]" />
                <Link
                  href="/contact"
                  className="block px-4 py-2 hover:bg-[#f6f6f6] font-medium"
                >
                  {t.contactUs}
                </Link>
                <Link
                  href="/faq"
                  className="block px-4 py-2 hover:bg-[#f6f6f6]"
                >
                  {t.faq}
                </Link>
                <Link
                  href="/shipping"
                  className="block px-4 py-2 hover:bg-[#f6f6f6]"
                >
                  {t.shippingInfo}
                </Link>
                <Link
                  href="/returns"
                  className="block px-4 py-2 hover:bg-[#f6f6f6]"
                >
                  {t.returnsAndClaims}
                </Link>
              </div>
            </div>
          </div>

          {/* 6. Language & Currency Selector (SHEIN.com globe + country flag + currency popover) */}
          <DesktopSheinLocalePopover />
        </div>
      </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ROW 2 — SHEIN.com Desktop Category Navigation Bar (42px, white)
          Moves together with Row 1 as one unified desktop header on scroll
          [Kategorier v] | [Horizontal Scrollable Channel Tabs] | [< >]
          ═══════════════════════════════════════════════════════════════ */}
      <div className="relative z-10 border-b border-[#e8e8e8] bg-white">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-[42px] flex items-center">
          {/* Left: SHEIN `Categories v` Mega-Menu Trigger */}
          <div
            onMouseEnter={() => openMegaMenu()}
            className="h-full flex items-center shrink-0 pr-4 mr-2 border-r border-[#ebebeb]"
          >
            <Link
              href="/kategorier"
              onClick={() => setMegaOpen(false)}
              className={`inline-flex items-center gap-1 h-full text-[13px] font-bold whitespace-nowrap transition-colors ${
                megaOpen ||
                pathname === "/kategorier" ||
                pathname === "/categories"
                  ? "text-[#000000]"
                  : "text-[#222222] hover:text-[#000000]"
              }`}
            >
              <span>{t.categories}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  megaOpen ? "rotate-180" : ""
                }`}
                strokeWidth={2}
              />
            </Link>
          </div>

          {/* Center: Horizontal Scrollable Category Tabs */}
          <div
            ref={catBarRef}
            className="flex-1 flex items-center h-full gap-1 overflow-x-auto scrollbar-none min-w-0"
          >
            <Link
              href="/products?sort=new"
              onMouseEnter={() => setMegaOpen(false)}
              className={`relative flex items-center h-full px-3 text-[13px] whitespace-nowrap transition-colors hover:bg-[#f6f6f6] ${
                pathname === "/products"
                  ? "font-bold text-[#000000]"
                  : "font-medium text-[#222222] hover:text-[#000000]"
              }`}
            >
              {t.newIn}
            </Link>

            <Link
              href="/products?featured=true"
              onMouseEnter={() => setMegaOpen(false)}
              className="relative flex items-center h-full px-3 text-[13px] font-medium text-[#222222] hover:text-[#000000] hover:bg-[#f6f6f6] whitespace-nowrap transition-colors"
            >
              {t.bestSellers}
            </Link>

            <Link
              href="/products?sale=true"
              onMouseEnter={() => setMegaOpen(false)}
              className="relative flex items-center h-full px-3 text-[13px] font-bold text-[#fa6338] hover:bg-[#fff5f2] whitespace-nowrap transition-colors"
            >
              {t.deals}
            </Link>

            {menuCats.map((cat) => {
              const isActive = pathname === `/category/${cat.slug}`;
              const groupNode =
                treeBySlug.get(cat.slug) ?? findCategoryGroupForSlug(cat.slug);
              const isMegaHighlighted =
                megaOpen &&
                (activeMegaSlug === cat.slug ||
                  (groupNode?.slug === activeMegaSlug &&
                    cat.slug === groupNode.slug));
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  onMouseEnter={() => {
                    if (groupNode) {
                      openMegaMenu(groupNode.slug);
                    } else {
                      setMegaOpen(false);
                    }
                  }}
                  onClick={() => setMegaOpen(false)}
                  className={`relative flex items-center h-full px-3 text-[13px] whitespace-nowrap transition-colors ${
                    isActive || isMegaHighlighted
                      ? "bg-[#ececec] font-bold text-[#000000]"
                      : "font-normal text-[#222222] hover:bg-[#f2f2f2] hover:text-[#000000]"
                  }`}
                >
                  <span>{translateCategory(cat.name)}</span>
                </Link>
              );
            })}

            <Link
              href="/products"
              onMouseEnter={() => setMegaOpen(false)}
              className="relative flex items-center h-full px-3 text-[13px] font-medium text-[#222222] hover:text-[#000000] hover:bg-[#f6f6f6] whitespace-nowrap transition-colors"
            >
              {t.allProducts}
            </Link>
          </div>

          {/* Right: SHEIN Scroll Arrows `<` `>` */}
          <div className="flex items-center gap-0.5 pl-2 ml-1 border-l border-[#f0f0f0] shrink-0">
            <button
              type="button"
              onClick={() => scrollCatBar(-1)}
              disabled={!canScrollLeft}
              aria-label="Scrolla kategorier vänster"
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                canScrollLeft
                  ? "text-[#222222] hover:bg-[#f4f4f4] cursor-pointer"
                  : "text-[#cccccc] cursor-not-allowed"
              }`}
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => scrollCatBar(1)}
              disabled={!canScrollRight}
              aria-label="Scrolla kategorier höger"
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                canScrollRight
                  ? "text-[#222222] hover:bg-[#f4f4f4] cursor-pointer"
                  : "text-[#cccccc] cursor-not-allowed"
              }`}
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          SHEIN.com DESKTOP FULL-WIDTH HOVER MEGA-MENU
          Modeled on SHEIN.se: Left sidebar + "SHOPPA EFTER KATEGORIER"
          circular product thumbnails + "SPECIELLA ERBJUDANDEN" column
          ═══════════════════════════════════════════════════════════════ */}
      {megaOpen && !headerHidden && activeMegaNode && (
        <div
          onMouseEnter={() => openMegaMenu(activeMegaSlug)}
          onMouseLeave={scheduleCloseMegaMenu}
          className="absolute left-0 right-0 top-full z-50 bg-white border-b border-[#e5e5e5] shadow-[0_12px_32px_rgba(0,0,0,0.12)]"
        >
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
            <div className="flex min-h-[360px] max-h-[480px]">
              {/* Left Sidebar: SHEIN.se Main Category Rail */}
              <div className="w-[220px] shrink-0 border-r border-[#efefef] bg-[#f7f7f7] py-2 overflow-y-auto">
                {MOBILE_CATEGORY_TREE.map((node) => {
                  const selected = node.slug === activeMegaNode.slug;
                  return (
                    <Link
                      key={node.id}
                      href={node.href}
                      onMouseEnter={() => setActiveMegaSlug(node.slug)}
                      onClick={() => setMegaOpen(false)}
                      className={`relative flex items-center justify-between px-4 py-2.5 text-[13px] transition-colors ${
                        selected
                          ? "bg-[#e9e9e9] font-bold text-[#000000]"
                          : "font-normal text-[#444444] hover:bg-[#efefef] hover:text-[#000000]"
                      }`}
                    >
                      <span className="truncate">
                        {translateCategory(node.name)}
                      </span>
                      <ChevronRight
                        className={`h-3.5 w-3.5 shrink-0 ${
                          selected ? "text-[#222222]" : "text-[#bbbbbb]"
                        }`}
                      />
                    </Link>
                  );
                })}
              </div>

              {/* Center Column: SHEIN "SHOPPA EFTER KATEGORIER" Circular Grid */}
              <div className="flex-1 overflow-y-auto px-7 py-5">
                <div className="flex items-center justify-between pb-2.5 mb-5 border-b border-[#f2f2f2]">
                  <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-[#c44a01]">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="1" y="1" width="3.5" height="3.5" rx="0.5" />
                      <rect x="6.25" y="1" width="3.5" height="3.5" rx="0.5" />
                      <rect x="11.5" y="1" width="3.5" height="3.5" rx="0.5" />
                      <rect x="1" y="6.25" width="3.5" height="3.5" rx="0.5" />
                      <rect x="6.25" y="6.25" width="3.5" height="3.5" rx="0.5" />
                      <rect x="11.5" y="6.25" width="3.5" height="3.5" rx="0.5" />
                      <rect x="1" y="11.5" width="3.5" height="3.5" rx="0.5" />
                      <rect x="6.25" y="11.5" width="3.5" height="3.5" rx="0.5" />
                      <rect x="11.5" y="11.5" width="3.5" height="3.5" rx="0.5" />
                    </svg>
                    <span>{t.shopByCategory}</span>
                  </h3>
                  <Link
                    href={activeMegaNode.href}
                    onClick={() => setMegaOpen(false)}
                    className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#555555] hover:text-[#000000] transition-colors"
                  >
                    <span>
                      {t.viewAll} · {translateCategory(activeMegaNode.name)}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Circular Product Thumbnails Grid (SHEIN.se exact style) */}
                <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-5 gap-y-5">
                  {activeMegaNode.subcategories.map((sub) => {
                    const fallbackDb = imageBySlug.get(sub.matchSlug);
                    const urls = [
                      ...(thumbnails?.sub[sub.id] ??
                        thumbnails?.main[sub.matchSlug] ??
                        []),
                      ...(fallbackDb ? [fallbackDb] : []),
                    ];
                    return (
                      <Link
                        key={sub.id}
                        href={sub.href}
                        onClick={() => setMegaOpen(false)}
                        className="group flex flex-col items-center text-center"
                      >
                        <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full bg-[#f0eeec] border border-[#eceae6] group-hover:border-[#222222] transition-colors">
                          <CategoryCircleImage
                            urls={urls}
                            alt={translateCategory(sub.name)}
                            slug={sub.matchSlug}
                            sizes="72px"
                            className="group-hover:scale-105 transition-transform duration-300"
                            fallback={
                              <span className="absolute inset-0 flex items-center justify-center">
                                <ShoppingBag className="h-5 w-5 text-[#aaaaaa]" />
                              </span>
                            }
                          />
                        </div>
                        <span className="mt-2 text-[12px] text-[#333333] group-hover:text-[#000000] group-hover:underline leading-[1.3] line-clamp-2">
                          {translateCategory(sub.name)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: SHEIN "SPECIELLA ERBJUDANDEN" + Category Product Highlights */}
              <div className="hidden xl:flex w-[320px] shrink-0 border-l border-[#f0f0f0] px-6 py-5 flex-col justify-between overflow-y-auto">
                <div>
                  <h4 className="text-[13px] font-bold uppercase tracking-wide text-[#222222] mb-4">
                    {t.specialOffers}
                  </h4>
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    {[
                      {
                        label: t.newIn,
                        href: "/products?sort=new",
                        urls: promoThumbs.newIn,
                      },
                      {
                        label: t.bestSellers,
                        href: "/products?featured=true",
                        urls: promoThumbs.featured,
                      },
                      {
                        label: t.deals,
                        href: "/products?sale=true",
                        urls: promoThumbs.sale,
                      },
                    ].map((promo) => (
                      <Link
                        key={promo.label}
                        href={promo.href}
                        onClick={() => setMegaOpen(false)}
                        className="group flex flex-col items-center text-center"
                      >
                        <div className="relative h-[64px] w-[64px] rounded-full overflow-hidden bg-[#f0eeec] border border-[#eceae6] group-hover:border-[#222222] transition-colors">
                          <CategoryCircleImage
                            urls={promo.urls}
                            alt={promo.label}
                            slug="kvinnor"
                            sizes="64px"
                            className="group-hover:scale-105 transition-transform duration-300"
                            fallback={
                              <span className="absolute inset-0 flex items-center justify-center">
                                <ShoppingBag className="h-5 w-5 text-[#aaaaaa]" />
                              </span>
                            }
                          />
                        </div>
                        <span className="mt-1.5 text-[11.5px] text-[#333333] group-hover:text-[#000000] group-hover:underline leading-tight">
                          {promo.label}
                        </span>
                      </Link>
                    ))}
                  </div>

                  {/* Utvalda produkter i vald kategori */}
                  {activeCategoryProducts.length > 0 && (
                    <div className="pt-4 border-t border-[#f2f2f2]">
                      <h4 className="text-[12px] font-bold uppercase tracking-wide text-[#222222] mb-3">
                        {t.popular} {t.inCategoryPrefix}{" "}
                        {translateCategory(activeMegaNode.name)}
                      </h4>
                      <div className="grid grid-cols-3 gap-2.5">
                        {activeCategoryProducts.map((prod) => (
                          <Link
                            key={prod.id}
                            href={`/products/${prod.slug}`}
                            onClick={() => setMegaOpen(false)}
                            className="group block text-center"
                          >
                            <div className="relative aspect-[3/4] w-full rounded-[3px] overflow-hidden bg-[#f6f6f6]">
                              {prod.image && (
                                <Image
                                  src={prod.image}
                                  alt={prod.name}
                                  fill
                                  sizes="90px"
                                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              )}
                            </div>
                            <p className="mt-1 text-[11px] font-bold text-[#222222] truncate">
                              {formatPrice(prod.price)}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-[#f2f2f2] flex justify-end">
                  <Link
                    href="/kategorier"
                    onClick={() => setMegaOpen(false)}
                    className="text-[12px] font-medium text-[#666666] hover:text-[#000000] underline"
                  >
                    {t.allCategories}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
