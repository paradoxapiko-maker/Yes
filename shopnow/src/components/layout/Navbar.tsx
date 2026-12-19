"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import {
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Package,
  LogIn,
  UserPlus,
  Tag,
  Flame,
  Zap,
  Home,
  Grid,
  TrendingUp,
  Truck,
} from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import Nu75Logo from "./Nu75Logo";
import {
  SheinDesktopSearchBar,
  SheinMobileSearchBar,
} from "@/components/search/SheinSearchBar";
import {
  CIRCLE_CATEGORIES,
  circleDefToCategory,
} from "@/lib/circleCategories";
import type { Category } from "@/types";

/* ── Nav links (static) ──────────────────────────────────────────── */
const NAV_LINKS = [
  { href: "/", label: "Hem", icon: Home },
  { href: "/products?sort=new", label: "Nyheter", icon: Zap },
  { href: "/products?featured=true", label: "Toppsäljare", icon: Flame },
  { href: "/products?sale=true", label: "Erbjudanden", icon: Tag },
  { href: "/kategorier", label: "Kategorier", icon: Grid },
];

/* ── Account navigation helper hook ───────────────────────────────── */
function useAccountNavigation() {
  const [authenticated, setAuthenticated] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((data) => setAuthenticated(Boolean(data?.authenticated)))
      .catch(() => setAuthenticated(false));
  }, [pathname]);

  const handleAccountClick = async () => {
    if (authenticated) {
      router.push("/konto");
      return;
    }

    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = res.ok ? await res.json() : { authenticated: false };
      if (data?.authenticated) {
        setAuthenticated(true);
        router.push("/konto");
      } else {
        setAuthenticated(false);
        router.push("/auth/login");
      }
    } catch {
      router.push("/auth/login");
    }
  };

  return { authenticated, handleAccountClick };
}

/* ── Main header + SHEIN mobile bottom navigation bar ────────────── */
export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCats, setMobileCats] = useState(true);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [mounted, setMounted] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const catBarRef = useRef<HTMLDivElement>(null);
  const itemCount = useCartStore((s) => s.itemCount());
  const { handleAccountClick } = useAccountNavigation();

  useEffect(() => {
    setMounted(true);
  }, []);

  /* SHEIN-scrollbeteende på desktop: dölj headern vid scroll nedåt, visa vid scroll uppåt */
  useEffect(() => {
    let lastY = window.scrollY;

    const onScroll = () => {
      const y = window.scrollY;
      const scrollingDown = y > lastY;
      const pastThreshold = y > 96;

      if (
        window.innerWidth >= 768 &&
        scrollingDown &&
        pastThreshold &&
        !mobileOpen
      ) {
        setHeaderHidden(true);
      } else if (!scrollingDown || !pastThreshold) {
        setHeaderHidden(false);
      }

      lastY = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobileOpen]);

  const displayCount = mounted ? itemCount : 0;

  // Fetch categories dynamically
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch("/api/categories");
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    }
    fetchCategories();
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const fallbackCats: Category[] = [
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
  const dbCats = categories.length > 0 ? categories : fallbackCats;
  const seenSlugs = new Set<string>();
  const menuCats: Category[] = [
    ...CIRCLE_CATEGORIES.map(circleDefToCategory),
    ...dbCats,
  ].filter((cat) => {
    if (seenSlugs.has(cat.slug)) return false;
    seenSlugs.add(cat.slug);
    return true;
  });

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

  return (
    <>
      <header
        className={`sticky top-0 z-50 w-full transition-transform duration-300 ${
          headerHidden ? "md:-translate-y-full" : "translate-y-0"
        }`}
      >
        {/* ═══════════════════════════════════════════════════════════
            DESKTOP HEADER (md+) — SHEIN solid black 2-row header
            ═══════════════════════════════════════════════════════════ */}
        <div className="hidden md:block bg-black text-white">
          {/* Row 1: Logo + Centered White Search + Right Utility Icons (56px) */}
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-14 flex items-center justify-between gap-6">
            {/* Logo — SHEIN-style crisp white geometric wordmark */}
            <Link
              href="/"
              className="flex items-center shrink-0 text-white hover:opacity-90 transition-opacity"
              aria-label="NU75"
            >
              <Nu75Logo className="h-[22px] lg:h-[24px] w-auto" />
            </Link>

            {/* Centered Search Bar */}
            <div className="flex-1 flex justify-center min-w-0">
              <SheinDesktopSearchBar categories={menuCats} />
            </div>

            {/* Right Utility Icons (SHEIN style: Account, Cart + count, Wishlist, Orders) */}
            <div className="flex items-center gap-5 shrink-0">
              <button
                type="button"
                onClick={handleAccountClick}
                className="flex items-center gap-1 text-white hover:opacity-80 transition-opacity cursor-pointer"
                aria-label="Konto"
                title="Konto"
              >
                <User className="h-[21px] w-[21px]" strokeWidth={1.7} />
              </button>

              <Link
                href="/cart"
                className="flex items-center gap-1 text-white hover:opacity-80 transition-opacity"
                aria-label="Varukorg"
                title="Varukorg"
              >
                <ShoppingCart className="h-[21px] w-[21px]" strokeWidth={1.7} />
                <span className="text-[13px] font-bold leading-none">
                  {displayCount}
                </span>
              </Link>

              <Link
                href="/wishlist"
                className="flex items-center text-white hover:opacity-80 transition-opacity"
                aria-label="Önskelista"
                title="Önskelista"
              >
                <Heart className="h-[21px] w-[21px]" strokeWidth={1.7} />
              </Link>

              <Link
                href="/orders"
                className="flex items-center text-white hover:opacity-80 transition-opacity"
                aria-label="Beställningar"
                title="Beställningar"
              >
                <Package className="h-[21px] w-[21px]" strokeWidth={1.7} />
              </Link>
            </div>
          </div>

          {/* Row 2: Horizontal Category Navigation Bar (40px) */}
          <div className="border-t border-white/10">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-10 flex items-center gap-1">
              {/* Direktlänk till kategorisidan (alla kategorier visas direkt) */}
              <Link
                href="/kategorier"
                className={`flex items-center pr-3 h-full text-[13px] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 ${
                  pathname === "/kategorier" || pathname === "/categories"
                    ? "font-bold text-white underline underline-offset-4"
                    : "font-medium text-white"
                }`}
              >
                Kategorier
              </Link>

              {/* Scrollable Category Links */}
              <div
                ref={catBarRef}
                className="flex-1 flex items-center gap-5 overflow-x-auto scrollbar-none min-w-0 px-2"
              >
                <Link
                  href="/products?sort=new"
                  className="text-[13px] text-white/95 hover:text-white whitespace-nowrap transition-opacity hover:opacity-80"
                >
                  Nyheter
                </Link>
                <Link
                  href="/products?featured=true"
                  className="text-[13px] text-white/95 hover:text-white whitespace-nowrap transition-opacity hover:opacity-80"
                >
                  Toppsäljare
                </Link>
                <Link
                  href="/products?sale=true"
                  className="text-[13px] text-[#ff8a65] font-semibold hover:text-[#ffa285] whitespace-nowrap transition-colors"
                >
                  Erbjudanden
                </Link>
                {menuCats.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.slug}`}
                    className={`text-[13px] whitespace-nowrap transition-opacity hover:opacity-80 ${
                      pathname === `/category/${cat.slug}`
                        ? "text-white font-bold underline underline-offset-4"
                        : "text-white/90 hover:text-white"
                    }`}
                  >
                    {cat.name}
                  </Link>
                ))}
                <Link
                  href="/products"
                  className="text-[13px] text-white/90 hover:text-white whitespace-nowrap transition-opacity hover:opacity-80"
                >
                  Alla produkter
                </Link>
              </div>

              {/* Scroll chevrons (SHEIN right-pinned < >) */}
              <div className="flex items-center gap-1 pl-2 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollCatBar(-1)}
                  disabled={!canScrollLeft}
                  aria-label="Scrolla vänster"
                  className={`w-6 h-6 flex items-center justify-center transition-opacity ${
                    canScrollLeft
                      ? "text-white/90 hover:text-white cursor-pointer"
                      : "text-white/30 cursor-not-allowed"
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCatBar(1)}
                  disabled={!canScrollRight}
                  aria-label="Scrolla höger"
                  className={`w-6 h-6 flex items-center justify-center transition-opacity ${
                    canScrollRight
                      ? "text-white/90 hover:text-white cursor-pointer"
                      : "text-white/30 cursor-not-allowed"
                  }`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            MOBILE HEADER (< md) — SHEIN compact white sticky header
            ═══════════════════════════════════════════════════════════ */}
        <div className="md:hidden bg-white">
          {/* Row 1: Hamburger + Centered NU75 Wordmark + Wishlist & Cart */}
          <div className="relative h-11 px-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="w-8 h-8 flex items-center justify-center text-[#222222] shrink-0"
              aria-label="Meny"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" strokeWidth={1.8} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.8} />
              )}
            </button>

            <Link
              href="/"
              className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center text-[#111111]"
              aria-label="NU75"
            >
              <Nu75Logo className="h-[18px] w-auto" />
            </Link>

            <div className="flex items-center gap-1 shrink-0">
              <Link
                href="/wishlist"
                className="w-8 h-8 flex items-center justify-center text-[#222222]"
                aria-label="Önskelista"
              >
                <Heart className="h-[20px] w-[20px]" strokeWidth={1.7} />
              </Link>

              <Link
                href="/cart"
                className="relative w-8 h-8 flex items-center justify-center text-[#222222]"
                aria-label="Varukorg"
              >
                <ShoppingCart className="h-[20px] w-[20px]" strokeWidth={1.7} />
                {displayCount > 0 && (
                  <span className="absolute top-0.5 right-0 min-w-[16px] h-[16px] px-1 rounded-full bg-[#fa6338] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                    {displayCount > 99 ? "99+" : displayCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Row 2: Full-width compact search bar */}
          <div className="px-2.5 pb-2 border-b border-[#f0f0f0] flex items-center">
            <SheinMobileSearchBar categories={menuCats} />
          </div>

          {/* Row 2: Mobile Horizontal Category Tabs Strip (SHEIN m.shein.se) */}
          <div className="h-9 px-3 flex items-center gap-4 overflow-x-auto scrollbar-none border-b border-[#f0f0f0]">
            <Link
              href="/"
              className={`relative h-full flex items-center text-[13px] whitespace-nowrap shrink-0 ${
                pathname === "/"
                  ? "font-bold text-[#222222]"
                  : "font-normal text-[#666666]"
              }`}
            >
              Alla
              {pathname === "/" && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
              )}
            </Link>
            <Link
              href="/products?sort=new"
              className="h-full flex items-center text-[13px] text-[#666666] whitespace-nowrap shrink-0"
            >
              Nyheter
            </Link>
            <Link
              href="/products?sale=true"
              className="h-full flex items-center text-[13px] font-medium text-[#fa6338] whitespace-nowrap shrink-0"
            >
              Erbjudanden
            </Link>
            {menuCats.map((cat) => {
              const active = pathname === `/category/${cat.slug}`;
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className={`relative h-full flex items-center text-[13px] whitespace-nowrap shrink-0 ${
                    active
                      ? "font-bold text-[#222222]"
                      : "font-normal text-[#666666]"
                  }`}
                >
                  {cat.name}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Row 3: Compact Free Shipping Notice Strip */}
          <div className="bg-[#fff6f3] px-3 py-1 flex items-center justify-center gap-1.5 text-[11px] text-[#222222] border-b border-[#fde8e0]">
            <Truck className="h-3.5 w-3.5 text-[#fa6338] shrink-0" />
            <span className="truncate">
              <strong className="font-semibold text-[#fa6338]">Fri frakt</strong>{" "}
              vid köp över 390 kr · 30 dagars öppet köp
            </span>
          </div>
        </div>

        {/* ── Mobile Slide-down Drawer Menu ─────────────────────────── */}
        {mobileOpen && (
          <div className="md:hidden bg-white border-b border-[#e5e5e5] shadow-xl max-h-[75vh] overflow-y-auto">
            {/* Brand + Auth buttons */}
            <div className="px-4 py-3 border-b border-[#f0f0f0] flex items-center justify-between">
              <Link href="/" className="flex items-center text-[#111111]" aria-label="NU75">
                <Nu75Logo className="h-[18px] w-auto" />
              </Link>
              <div className="flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#222222] border border-[#222222] rounded-[2px]"
                >
                  <LogIn className="h-3.5 w-3.5" /> Logga in
                </Link>
                <Link
                  href="/auth/register"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#222222] text-white rounded-[2px]"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Registrera
                </Link>
              </div>
            </div>

            {/* Nav links */}
            <div className="border-b border-[#f0f0f0]">
              {NAV_LINKS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 px-4 py-3 text-[13px] border-b border-[#f6f6f6] last:border-0 transition-colors ${
                    pathname === href
                      ? "text-[#222222] font-bold bg-[#f6f6f6]"
                      : "text-[#222222]"
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#666666]" /> {label}
                </Link>
              ))}
            </div>

            {/* Expandable Categories */}
            <div>
              <button
                type="button"
                onClick={() => setMobileCats((v) => !v)}
                className="flex items-center justify-between w-full px-4 py-3 text-[13px] font-bold text-[#222222] border-b border-[#f0f0f0]"
              >
                <span className="flex items-center gap-2">
                  <Grid className="h-4 w-4 text-[#222222]" /> Alla kategorier
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#767676] transition-transform ${
                    mobileCats ? "rotate-180" : ""
                  }`}
                />
              </button>

              {mobileCats && (
                <div className="grid grid-cols-2 border-b border-[#f0f0f0]">
                  {menuCats.map((c) => (
                    <Link
                      key={c.id}
                      href={`/category/${c.slug}`}
                      className={`flex items-center px-4 py-2.5 text-xs border-b border-r border-[#f6f6f6] ${
                        pathname === `/category/${c.slug}`
                          ? "font-bold text-[#222222] bg-[#f6f6f6]"
                          : "text-[#222222]"
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Quick actions */}
            <div className="grid grid-cols-3">
              {[
                { href: "/orders", Icon: Package, label: "Ordrar" },
                { href: "/wishlist", Icon: Heart, label: "Önskelista" },
                {
                  href: "/cart",
                  Icon: ShoppingCart,
                  label: "Varukorg",
                  badge: displayCount,
                },
              ].map(({ href, Icon, label, badge }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex flex-col items-center gap-1.5 py-4 text-[#222222] border-r border-[#f0f0f0] last:border-0"
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" strokeWidth={1.7} />
                    {badge !== undefined && badge > 0 && (
                      <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#fa6338] text-white text-[9px] font-bold flex items-center justify-center">
                        {badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium">{label}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE FIXED BOTTOM NAVIGATION BAR (SHEIN m.shein.se 5-tab bar)
          ═══════════════════════════════════════════════════════════ */}
      <nav
        aria-label="Mobilnavigering"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 h-[52px] bg-white border-t border-[#e5e5e5] grid grid-cols-5"
      >
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname === "/" ? "text-[#fa6338]" : "text-[#222222]"
          }`}
        >
          <Home className="h-[20px] w-[20px]" strokeWidth={pathname === "/" ? 2.2 : 1.7} />
          <span className="text-[10px] font-medium leading-none">Hem</span>
        </Link>

        <Link
          href="/kategorier"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname.startsWith("/kategorier") || pathname.startsWith("/category")
              ? "text-[#fa6338]"
              : "text-[#222222]"
          }`}
        >
          <Grid
            className="h-[20px] w-[20px]"
            strokeWidth={
              pathname.startsWith("/kategorier") || pathname.startsWith("/category")
                ? 2.2
                : 1.7
            }
          />
          <span className="text-[10px] font-medium leading-none">Kategorier</span>
        </Link>

        <Link
          href="/products?sort=new"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname === "/products" ? "text-[#fa6338]" : "text-[#222222]"
          }`}
        >
          <TrendingUp
            className="h-[20px] w-[20px]"
            strokeWidth={pathname === "/products" ? 2.2 : 1.7}
          />
          <span className="text-[10px] font-medium leading-none">Trender</span>
        </Link>

        <Link
          href="/cart"
          className={`relative flex flex-col items-center justify-center gap-0.5 ${
            pathname === "/cart" ? "text-[#fa6338]" : "text-[#222222]"
          }`}
        >
          <span className="relative">
            <ShoppingCart
              className="h-[20px] w-[20px]"
              strokeWidth={pathname === "/cart" ? 2.2 : 1.7}
            />
            {displayCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#fa6338] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                {displayCount > 99 ? "99+" : displayCount}
              </span>
            )}
          </span>
          <span className="text-[10px] font-medium leading-none">Varukorg</span>
        </Link>

        <button
          type="button"
          onClick={handleAccountClick}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname.startsWith("/konto") || pathname.startsWith("/auth")
              ? "text-[#fa6338]"
              : "text-[#222222]"
          }`}
        >
          <User
            className="h-[20px] w-[20px]"
            strokeWidth={
              pathname.startsWith("/konto") || pathname.startsWith("/auth")
                ? 2.2
                : 1.7
            }
          />
          <span className="text-[10px] font-medium leading-none">Konto</span>
        </button>
      </nav>
    </>
  );
}
