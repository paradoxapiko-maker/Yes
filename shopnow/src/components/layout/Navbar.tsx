"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  useSyncExternalStore,
} from "react";
import {
  Heart,
  Menu,
  ChevronLeft,
  Package,
  Search,
} from "lucide-react";
import HeaderCartIcon from "./HeaderCartIcon";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import NowesteLogo from "./NowesteLogo";
import DesktopSheinHeader from "./DesktopSheinHeader";
import MobileCategoryDrawer from "./MobileCategoryDrawer";
import MobileSheinBottomNav from "./MobileSheinBottomNav";
import { SheinMobileSearchBar } from "@/components/search/SheinSearchBar";
import {
  CIRCLE_CATEGORIES,
  circleDefToCategory,
} from "@/lib/circleCategories";
import {
  MOBILE_CATEGORY_TREE,
  findCategoryGroupForSlug,
} from "@/lib/mobileCategoryTree";
import type { Category } from "@/types";

const FALLBACK_CATS: Category[] = [
  {
    id: "1",
    name: "Elektronik",
    slug: "elektronik",
    description: "Senaste elektronik",
    image: "https://picsum.photos/seed/elektronik/400/300",
    icon: "🖥️",
    is_active: 1,
    sort_order: 1,
    created_at: "",
  },
  {
    id: "2",
    name: "Kläder",
    slug: "klader",
    description: "Mode och stil",
    image: "https://picsum.photos/seed/klader/400/300",
    icon: "👕",
    is_active: 1,
    sort_order: 2,
    created_at: "",
  },
  {
    id: "3",
    name: "Hem & Kök",
    slug: "hem-kok",
    description: "Allt för hemmet",
    image: "https://picsum.photos/seed/hem-kok/400/300",
    icon: "🏠",
    is_active: 1,
    sort_order: 3,
    created_at: "",
  },
  {
    id: "4",
    name: "Sport",
    slug: "sport",
    description: "Sportutrustning",
    image: "https://picsum.photos/seed/sport/400/300",
    icon: "⚽",
    is_active: 1,
    sort_order: 4,
    created_at: "",
  },
];

/* ── Cached auth & categories so navigating never stalls on duplicate fetches ── */
let cachedAuth: { value: boolean; fetchedAt: number } | null = null;
const AUTH_CACHE_TTL_MS = 60_000;
let cachedNavCategories: { data: Category[]; fetchedAt: number } | null = null;
const NAV_CATEGORIES_CACHE_TTL_MS = 5 * 60_000;

function useAccountNavigation() {
  const [authenticated, setAuthenticated] = useState<boolean>(
    () => cachedAuth?.value ?? false
  );
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const isAuthRoute =
      pathname.startsWith("/auth") || pathname.startsWith("/konto");
    if (
      !isAuthRoute &&
      cachedAuth &&
      Date.now() - cachedAuth.fetchedAt < AUTH_CACHE_TTL_MS
    ) {
      return;
    }

    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((data) => {
        const val = Boolean(data?.authenticated);
        cachedAuth = { value: val, fetchedAt: Date.now() };
        if (active) setAuthenticated(val);
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      });

    return () => {
      active = false;
    };
  }, [pathname]);

  const handleAccountClick = useCallback(() => {
    if (authenticated) {
      router.push("/konto");
      return;
    }
    router.push("/auth/login");
  }, [authenticated, router]);

  return { authenticated, handleAccountClick };
}

/* ── Main header + SHEIN.com mobile header, category menu & bottom bar ── */
export default function Navbar() {
  const pathname = usePathname();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [categoryBarHidden, setCategoryBarHidden] = useState(false);
  const [desktopHeaderHidden, setDesktopHeaderHidden] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const lastScrollYRef = useRef(0);
  const [categories, setCategories] = useState<Category[]>(
    () => cachedNavCategories?.data ?? []
  );
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileDrawerOpen(false);
    setMobileSearchOpen(false);
    setCategoryBarHidden(false);
    setDesktopHeaderHidden(false);
  }

  const [tabIndicator, setTabIndicator] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });

  const mobileCatBarRef = useRef<HTMLDivElement>(null);
  const itemCount = useCartStore((s) => s.itemCount());
  const { t, translateCategory } = useLocale();
  const { authenticated, handleAccountClick } = useAccountNavigation();
  const router = useRouter();

  const isHome = pathname === "/";
  const isCategoryRoute = pathname.startsWith("/category/");
  const isMobileCartOrCheckout =
    pathname === "/cart" || pathname === "/checkout";
  const currentCategorySlug = isCategoryRoute
    ? pathname.slice("/category/".length).split("/")[0]
    : null;
  const activeMobileMainSlug = useMemo(() => {
    if (!currentCategorySlug) return null;
    const group = findCategoryGroupForSlug(currentCategorySlug);
    return group?.slug ?? currentCategorySlug;
  }, [currentCategorySlug]);
  const immersiveMobile = isHome && !scrolled;

  /* SHEIN.com smart sticky header scroll tracking (rAF-throttled, zero layout shift)
     - Scrolling down the page (page moves up past threshold) -> hide category bar
     - Scrolling back up toward the top (page moves down) -> reveal category bar */
  useEffect(() => {
    let rafId = 0;
    const clampScrollY = () => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      return Math.min(Math.max(0, window.scrollY), maxScroll);
    };

    lastScrollYRef.current = clampScrollY();

    const update = () => {
      const currentY = clampScrollY();
      const prevY = lastScrollYRef.current;
      const delta = currentY - prevY;
      const activeEl = document.activeElement;
      const isTypingInHeader =
        Boolean(activeEl && headerRef.current?.contains(activeEl)) &&
        (activeEl?.tagName === "INPUT" || activeEl?.tagName === "TEXTAREA");

      setScrolled(currentY > 24);

      if (currentY <= 48 || isTypingInHeader) {
        setCategoryBarHidden(false);
        setDesktopHeaderHidden(false);
        lastScrollYRef.current = currentY;
      } else if (delta >= 8 && currentY > 88) {
        setCategoryBarHidden(true);
        if (currentY > 110) {
          setDesktopHeaderHidden(true);
        }
        lastScrollYRef.current = currentY;
      } else if (delta <= -8) {
        setCategoryBarHidden(false);
        setDesktopHeaderHidden(false);
        lastScrollYRef.current = currentY;
      }

      rafId = 0;
    };

    update();

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  const displayCount = mounted ? itemCount : 0;

  // Fetch categories dynamically once on mount (with 5-min module cache)
  useEffect(() => {
    if (
      cachedNavCategories &&
      Date.now() - cachedNavCategories.fetchedAt < NAV_CATEGORIES_CACHE_TTL_MS
    ) {
      return;
    }
    let active = true;
    fetch("/api/categories")
      .then((res) => (res.ok ? (res.json() as Promise<Category[]>) : null))
      .then((data) => {
        if (Array.isArray(data)) {
          cachedNavCategories = { data, fetchedAt: Date.now() };
          if (active) setCategories(data);
        }
      })
      .catch(() => {
        // Fallback-kategorier används automatiskt
      });
    return () => {
      active = false;
    };
  }, []);

  const menuCats = useMemo(() => {
    const dbCats = categories.length > 0 ? categories : FALLBACK_CATS;
    const seenSlugs = new Set<string>();
    return [...CIRCLE_CATEGORIES.map(circleDefToCategory), ...dbCats].filter(
      (cat) => {
        if (seenSlugs.has(cat.slug)) return false;
        seenSlugs.add(cat.slug);
        return true;
      }
    );
  }, [categories]);

  // SHEIN.com mobile category tab animated sliding underline (.sui-tab-mobile__line)
  const updateMobileTabIndicator = useCallback(() => {
    const bar = mobileCatBarRef.current;
    if (!bar) return;
    const activeEl = bar.querySelector<HTMLElement>('[data-active="true"]');
    if (!activeEl) {
      setTabIndicator((prev) =>
        prev.visible ? { ...prev, visible: false } : prev
      );
      return;
    }
    setTabIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      visible: true,
    });
  }, []);

  useEffect(() => {
    const bar = mobileCatBarRef.current;
    if (!bar) return;

    const rafId = window.requestAnimationFrame(() => {
      updateMobileTabIndicator();
      const activeEl = bar.querySelector<HTMLElement>('[data-active="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({
          inline: "center",
          block: "nearest",
          behavior: "smooth",
        });
      }
    });

    const observer = new ResizeObserver(updateMobileTabIndicator);
    observer.observe(bar);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [pathname, menuCats.length, updateMobileTabIndicator]);

  return (
    <>
      <header
        ref={headerRef}
        className={`sticky top-0 z-50 w-full ${
          desktopHeaderHidden ? "md:pointer-events-none" : ""
        }`}
      >
        {/* ═══════════════════════════════════════════════════════════
            DESKTOP HEADER (md+) — Auto-hides entire header on scroll down,
            reveals smoothly on scroll up (desktop only, mobile untouched)
            ═══════════════════════════════════════════════════════════ */}
        <DesktopSheinHeader
          pathname={pathname}
          menuCats={menuCats}
          displayCount={displayCount}
          authenticated={authenticated}
          onAccountClick={handleAccountClick}
          scrolled={scrolled}
          headerHidden={desktopHeaderHidden}
        />

        {/* ═══════════════════════════════════════════════════════════
            MOBILE HEADER (< md) — SHEIN.com (m.shein.se) exact layout
            - On /category/[slug]: SHEIN listing bar (< | ☰ | Search | ♡ | Cart)
            - On homepage y=0: Immersive transparent over hero (white icons & channel tabs)
            - On scroll: Solid white with inline search bar + auto-hiding channel tabs
            ═══════════════════════════════════════════════════════════ */}
        {!isMobileCartOrCheckout && (
        <div
          className={`md:hidden relative transition-colors duration-200 ${
            immersiveMobile ? "text-white" : "text-[#111111]"
          }`}
        >
          {/* Row 1: Top Utility Bar (44px, fixed height -> 0 scroll jitter) */}
          <div
            className={`relative z-20 h-[44px] px-1.5 flex items-center justify-between gap-1.5 transition-[background-color,box-shadow] duration-200 ${
              immersiveMobile ? "bg-transparent" : "bg-white"
            } ${
              isCategoryRoute
                ? scrolled
                  ? "border-b border-[#efefef] shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                  : "border-b border-[#efefef]"
                : categoryBarHidden && scrolled
                  ? "border-b border-[#ebebeb] shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                  : ""
            }`}
          >
            {isCategoryRoute ? (
              /* SHEIN m.shein.se category/subcategory listing header: < | ☰ | Search | ♡ | Cart */
              <>
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="w-8 h-9 flex items-center justify-center text-[#111111] shein-tap cursor-pointer shrink-0"
                  aria-label="Tillbaka"
                >
                  <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={1.9} />
                </button>

                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  className="w-8 h-9 flex items-center justify-center text-[#111111] shein-tap cursor-pointer shrink-0"
                  aria-label="Öppna kategorimeny"
                  aria-expanded={mobileDrawerOpen}
                >
                  <Menu className="h-[21px] w-[21px]" strokeWidth={1.8} />
                </button>

                <SheinMobileSearchBar
                  categories={menuCats}
                  open={mobileSearchOpen}
                  onOpenChange={setMobileSearchOpen}
                />

                <Link
                  href="/wishlist"
                  className="w-8 h-9 flex items-center justify-center text-[#111111] shein-tap shrink-0"
                  aria-label="Önskelista"
                >
                  <Heart className="h-[20px] w-[20px]" strokeWidth={1.75} />
                </Link>

                <Link
                  href="/cart"
                  className="relative w-8 h-9 flex items-center justify-center text-[#111111] shein-tap shrink-0"
                  aria-label="Varukorg"
                >
                  <HeaderCartIcon
                    className="h-[20px] w-[20px]"
                    strokeWidth={1.75}
                  />
                  {displayCount > 0 && (
                    <span
                      key={displayCount}
                      className="shein-badge-pop absolute top-1 right-0 min-w-[15px] h-[15px] px-1 rounded-full bg-[#fa6338] text-white text-[9px] font-bold flex items-center justify-center leading-none"
                    >
                      {displayCount > 99 ? "99+" : displayCount}
                    </span>
                  )}
                </Link>
              </>
            ) : scrolled ? (
              /* Scrolled SHEIN mobile header: Hamburger + Inline Search Bar + Cart */
              <>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  className="w-9 h-9 flex items-center justify-center text-[#111111] shein-tap cursor-pointer shrink-0"
                  aria-label="Öppna kategorimeny"
                  aria-expanded={mobileDrawerOpen}
                >
                  <Menu className="h-[22px] w-[22px]" strokeWidth={1.8} />
                </button>

                <SheinMobileSearchBar
                  categories={menuCats}
                  open={mobileSearchOpen}
                  onOpenChange={setMobileSearchOpen}
                />

                <Link
                  href="/cart"
                  className="relative w-9 h-9 flex items-center justify-center text-[#111111] shein-tap shrink-0"
                  aria-label="Varukorg"
                >
                  <HeaderCartIcon
                    className="h-[21px] w-[21px]"
                    strokeWidth={1.75}
                  />
                  {displayCount > 0 && (
                    <span
                      key={displayCount}
                      className="shein-badge-pop absolute top-1 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#fa6338] text-white text-[9px] font-bold flex items-center justify-center leading-none"
                    >
                      {displayCount > 99 ? "99+" : displayCount}
                    </span>
                  )}
                </Link>
              </>
            ) : (
              /* Top-of-page SHEIN mobile header: [Menu + Orders] | Noweste | [Search + Heart + Cart] */
              <>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(true)}
                    className="w-9 h-9 flex items-center justify-center shein-tap cursor-pointer"
                    aria-label="Öppna kategorimeny"
                    aria-expanded={mobileDrawerOpen}
                  >
                    <Menu className="h-[22px] w-[22px]" strokeWidth={1.8} />
                  </button>

                  <Link
                    href="/orders"
                    className="relative w-8 h-9 flex items-center justify-center shein-tap"
                    aria-label="Beställningar"
                  >
                    <Package className="h-[20px] w-[20px]" strokeWidth={1.7} />
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-1 w-[6px] h-[6px] rounded-full bg-[#fa6338]"
                    />
                  </Link>
                </div>

                <Link
                  href="/"
                  className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center shein-tap"
                  aria-label="Noweste"
                >
                  <NowesteLogo className="h-[19px] w-auto" />
                </Link>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileSearchOpen(true)}
                    className="w-8 h-9 flex items-center justify-center shein-tap cursor-pointer"
                    aria-label="Sök produkter"
                  >
                    <Search className="h-[20px] w-[20px]" strokeWidth={1.8} />
                  </button>

                  <Link
                    href="/wishlist"
                    className="w-8 h-9 flex items-center justify-center shein-tap"
                    aria-label="Önskelista"
                  >
                    <Heart className="h-[20px] w-[20px]" strokeWidth={1.7} />
                  </Link>

                  <Link
                    href="/cart"
                    className="relative w-9 h-9 flex items-center justify-center shein-tap"
                    aria-label="Varukorg"
                  >
                    <HeaderCartIcon
                      className="h-[21px] w-[21px]"
                      strokeWidth={1.75}
                    />
                    {displayCount > 0 && (
                      <span
                        key={displayCount}
                        className="shein-badge-pop absolute top-1 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#fa6338] text-white text-[9px] font-bold flex items-center justify-center leading-none"
                      >
                        {displayCount > 99 ? "99+" : displayCount}
                      </span>
                    )}
                  </Link>
                </div>

                {/* Hidden-trigger overlay mount so tapping Search icon opens SHEIN full-screen search */}
                <SheinMobileSearchBar
                  categories={menuCats}
                  open={mobileSearchOpen}
                  onOpenChange={setMobileSearchOpen}
                  hideTrigger
                />
              </>
            )}
          </div>

          {/* Row 2: SHEIN.com Mobile Horizontal Main-Category Channel Tabs (38px, auto-hides on scroll down & returns on scroll up) */}
          {!isCategoryRoute && (
            <div
              aria-hidden={categoryBarHidden}
              className={`absolute inset-x-0 top-full z-10 h-[38px] flex items-center transition-[transform,opacity,visibility,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                immersiveMobile
                  ? "bg-transparent border-b border-transparent"
                  : "bg-white border-b border-[#ebebeb]"
              } ${
                categoryBarHidden
                  ? "-translate-y-full opacity-0 invisible pointer-events-none"
                  : scrolled
                    ? "translate-y-0 opacity-100 visible shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                    : "translate-y-0 opacity-100 visible"
              }`}
            >
              <div
                ref={mobileCatBarRef}
                role="tablist"
                aria-label="Kategorier"
                className="relative flex-1 h-full px-3.5 flex items-center gap-5 overflow-x-auto scrollbar-none scroll-smooth"
              >
                <Link
                  href="/"
                  role="tab"
                  aria-selected={pathname === "/"}
                  data-active={pathname === "/"}
                  className={`relative h-full flex items-center text-[13.5px] whitespace-nowrap shrink-0 transition-colors ${
                    immersiveMobile
                      ? pathname === "/"
                        ? "font-bold text-white"
                        : "font-semibold text-white/90"
                      : pathname === "/"
                        ? "font-bold text-[#000000]"
                        : "font-normal text-[#666666]"
                  }`}
                >
                  {t.viewAll.split(" ")[0]}
                </Link>

                {MOBILE_CATEGORY_TREE.map((cat) => {
                  const active = activeMobileMainSlug === cat.slug;
                  return (
                    <Link
                      key={cat.id}
                      href={cat.href}
                      role="tab"
                      aria-selected={active}
                      data-active={active}
                      className={`relative h-full flex items-center text-[13.5px] whitespace-nowrap shrink-0 transition-colors ${
                        immersiveMobile
                          ? active
                            ? "font-bold text-white"
                            : "font-semibold text-white/90"
                          : active
                            ? "font-bold text-[#000000]"
                            : "font-normal text-[#666666]"
                      }`}
                    >
                      {translateCategory(cat.name)}
                    </Link>
                  );
                })}

                {/* SHEIN animated sliding active tab underline (.sui-tab-mobile__line) */}
                {tabIndicator.visible && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-[3px] left-0 h-[2.5px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      immersiveMobile ? "bg-white" : "bg-[#000000]"
                    }`}
                    style={{
                      width: `${tabIndicator.width}px`,
                      transform: `translate3d(${tabIndicator.left}px, 0, 0)`,
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>
        )}
      </header>

      {/* Mobile-only static flow spacer reserving Row 2 height (desktop Row 2 is in flow) */}
      {!isCategoryRoute && !isMobileCartOrCheckout && (
        <div
          aria-hidden="true"
          className="md:hidden h-[38px] shrink-0 pointer-events-none"
        />
      )}

      {/* SHEIN.com Full-Height Left Slide-Out Mobile Category Drawer */}
      <MobileCategoryDrawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        categories={menuCats}
        pathname={pathname}
        onAccountClick={handleAccountClick}
      />

      {/* ═══════════════════════════════════════════════════════════
          MOBILE FIXED BOTTOM NAVIGATION BAR (SHEIN.com 5-tab bar)
          Hidden on /category/[slug] listing pages just like m.shein.se
          ═══════════════════════════════════════════════════════════ */}
      {!isCategoryRoute && !isMobileCartOrCheckout && (
        <MobileSheinBottomNav
          pathname={pathname}
          displayCount={displayCount}
          onAccountClick={handleAccountClick}
        />
      )}
    </>
  );
}
