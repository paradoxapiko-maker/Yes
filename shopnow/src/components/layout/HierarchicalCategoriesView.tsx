"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  Laptop,
  Shirt,
  Home as HomeIcon,
  Dumbbell,
  ShoppingBag,
  Headphones,
  Watch,
  Armchair,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";
import type { Category, Product } from "@/types";
import { useLocale } from "@/store/localeStore";
import MobileSheinCategoryFooter from "@/components/layout/MobileSheinCategoryFooter";
import { matchesCircleCategoryProduct } from "@/lib/circleCategories";
import {
  MOBILE_CATEGORY_TREE,
  buildCategoryThumbnailsPayload,
  type CategoryThumbnailsPayload,
  type MobileCategoryNode,
} from "@/lib/mobileCategoryTree";
import CategoryCircleImage from "@/components/ui/CategoryCircleImage";

interface HierarchicalCategoriesViewProps {
  categories: Category[];
  products?: Product[];
  initialThumbnails?: CategoryThumbnailsPayload;
}

const ICON_MAP: Record<string, LucideIcon> = {
  Laptop,
  Shirt,
  Home: HomeIcon,
  Dumbbell,
  Headphones,
  Watch,
  Armchair,
};

function CircleFallback({ icon }: { icon: string | null }) {
  const Icon = (icon && ICON_MAP[icon]) || ShoppingBag;
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-[#f0eeec]">
      <Icon className="h-6 w-6 text-[#666]" strokeWidth={1.5} aria-hidden="true" />
    </span>
  );
}

/*
 * Kategorimenysida i SHEIN.com-stil:
 * - Endast EN kategorisektion ("SHOPPA EFTER KATEGORIER") utan dubbla sektioner
 * - Vänster kategorirail + höger cirkelrutnät med riktiga, unika produktbilder
 * - Visar tillhörande produkter för vald kategori på desktop
 */
export default function HierarchicalCategoriesView({
  categories,
  products = [],
  initialThumbnails,
}: HierarchicalCategoriesViewProps) {
  const { formatPrice, t, translateCategory } = useLocale();
  const [activeId, setActiveId] = useState<string>("all");
  const [mobileRailId, setMobileRailId] = useState<string>(
    MOBILE_CATEGORY_TREE[0]?.id ?? "kvinnor"
  );

  // Slå ihop MOBILE_CATEGORY_TREE med eventuella extra DB-kategorier som inte redan finns i trädet
  const unifiedNodes: Array<MobileCategoryNode & { icon: string | null }> =
    useMemo(() => {
      const treeSlugs = new Set(MOBILE_CATEGORY_TREE.map((n) => n.slug));
      const baseNodes = MOBILE_CATEGORY_TREE.map((node) => ({
        ...node,
        icon: categories.find((c) => c.slug === node.slug)?.icon ?? null,
      }));
      const extraDbNodes = categories
        .filter((c) => !treeSlugs.has(c.slug) && c.slug !== "klader")
        .map((c) => ({
          id: c.slug,
          name: c.name,
          slug: c.slug,
          href: `/category/${c.slug}`,
          icon: c.icon,
          subcategories: [
            {
              id: `${c.slug}-alla`,
              name: c.name,
              href: `/category/${c.slug}`,
              matchSlug: c.slug,
            },
          ],
        }));
      return [...baseNodes, ...extraDbNodes];
    }, [categories]);

  const activeMobileNode =
    unifiedNodes.find((n) => n.id === mobileRailId) ?? unifiedNodes[0];

  const activeDesktopNode =
    activeId === "all"
      ? null
      : unifiedNodes.find((n) => n.id === activeId) ?? null;

  // Använd server-beräknade fullkatalog-miniatyrer (över 100 % av produkterna) med lokal fallback
  const thumbnails = useMemo(() => {
    if (initialThumbnails) return initialThumbnails;
    const dbImageBySlug: Record<string, string> = {};
    const extraSlugs: string[] = [];
    for (const c of categories) {
      extraSlugs.push(c.slug);
      if (c.image && !c.image.includes("picsum.photos")) {
        dbImageBySlug[c.slug] = c.image;
      }
    }
    return buildCategoryThumbnailsPayload(products, extraSlugs, dbImageBySlug);
  }, [initialThumbnails, products, categories]);

  // Produkter som matchar aktiv desktop-kategori (eller diversifierade produkter för "Alla kategorier")
  const activeCategoryProducts = useMemo(() => {
    const withRealImg = products.filter((p) =>
      p.images?.some(
        (img) =>
          Boolean(img.url) &&
          /^https?:\/\//i.test(img.url) &&
          !img.url.includes("picsum.photos")
      )
    );
    const pool = withRealImg.length > 0 ? withRealImg : products;

    if (!activeDesktopNode) {
      return pool.slice(0, 15);
    }

    const subSlugs = activeDesktopNode.subcategories.map((s) => s.matchSlug);
    const matched = pool.filter(
      (p) =>
        matchesCircleCategoryProduct(activeDesktopNode.slug, p) ||
        p.category?.slug === activeDesktopNode.slug ||
        subSlugs.some((slug) => matchesCircleCategoryProduct(slug, p))
    );
    return matched.slice(0, 15);
  }, [products, activeDesktopNode]);

  if (unifiedNodes.length === 0) {
    return (
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-[50px] py-16 text-center">
        <h1 className="text-base font-bold text-[#222] mb-2">Kategorier</h1>
        <p className="text-xs text-[#767676]">
          Inga kategorier är tillgängliga för tillfället.
        </p>
      </div>
    );
  }

  const railItems = [
    { id: "all", name: t.allCategories },
    ...unifiedNodes.map((n) => ({ id: n.id, name: translateCategory(n.name) })),
  ];

  return (
    <div
      className="bg-white min-h-screen text-[#222]"
      style={{ fontFamily: "Muli, Arial, Helvetica, sans-serif" }}
    >
      {/* ═══════════════════════════════════════════════════════════
          MOBILE TWO-PANE CATEGORY DIRECTORY (< lg) — SHEIN m.shein.se
          Endast EN kategorisektion: "SHOPPA EFTER KATEGORIER"
          + Integrerad SHEIN-footer längst ned på kategorimenysidan (endast mobil)
          ═══════════════════════════════════════════════════════════ */}
      <div className="lg:hidden flex flex-col bg-white">
        <div className="flex min-h-[460px] border-t border-[#efefef] bg-white">
          {/* Left Rail: Primary Categories */}
          <aside
            aria-label="Huvudkategorier mobil"
            className="w-[100px] shrink-0 bg-[#f6f6f6] sticky top-[84px] md:top-[104px] self-start max-h-[calc(100dvh-140px)] overflow-y-auto overscroll-contain pb-4"
          >
            <ul>
              {unifiedNodes.map((node) => {
                const active = mobileRailId === node.id;
                return (
                  <li key={node.id}>
                    <button
                      type="button"
                      onClick={() => setMobileRailId(node.id)}
                      className={`relative w-full min-h-[46px] px-2.5 py-2 text-left text-[12px] leading-[1.25] transition-colors cursor-pointer ${
                        active
                          ? "bg-white font-bold text-[#000000]"
                          : "text-[#555555]"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2.5 bottom-2.5 w-[3px] bg-[#000000] rounded-r-full"
                        />
                      )}
                      <span className="line-clamp-2">
                        {translateCategory(node.name)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Right Pane: Single "SHOPPA EFTER KATEGORIER" Section */}
          <section
            aria-label="Underkategorier"
            className="flex-1 min-w-0 bg-white px-3 pt-3 pb-8"
          >
            {activeMobileNode && (
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <h2 className="text-[12px] font-bold uppercase tracking-wide text-[#111111]">
                    {t.shopByCategory}
                  </h2>
                  <Link
                    href={activeMobileNode.href}
                    className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-[#666666]"
                  >
                    <span>{t.viewAll}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-x-2.5 gap-y-4">
                  <Link
                    href={activeMobileNode.href}
                    className="flex flex-col items-center text-center shein-tap"
                  >
                    <div className="w-full aspect-square max-w-[76px] rounded-full bg-[#f0eeec] flex items-center justify-center text-[#222222]">
                      <LayoutGrid className="w-6 h-6" strokeWidth={1.6} />
                    </div>
                    <span className="mt-1.5 text-[11px] font-semibold text-[#222222] leading-tight">
                      {t.viewAll}
                    </span>
                  </Link>

                  {activeMobileNode.subcategories.map((sub) => {
                    const urls = thumbnails.sub[sub.id] ?? thumbnails.main[sub.matchSlug] ?? [];
                    return (
                      <Link
                        key={sub.id}
                        href={sub.href}
                        className="flex flex-col items-center text-center shein-tap"
                      >
                        <div className="relative w-full aspect-square max-w-[76px] rounded-full overflow-hidden bg-[#f0eeec] border border-[#f0efec]">
                          <CategoryCircleImage
                            urls={urls}
                            alt={translateCategory(sub.name)}
                            slug={sub.matchSlug}
                            sizes="76px"
                            fallback={
                              <span className="absolute inset-0 flex items-center justify-center">
                                <LayoutGrid className="w-5 h-5 text-[#999]" />
                              </span>
                            }
                          />
                        </div>
                        <span className="mt-1.5 text-[11px] text-[#333333] leading-tight line-clamp-2">
                          {translateCategory(sub.name)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Mobil-footer i exakt SHEIN.se kategorimenystil längst ned på kategorimenysidan */}
        <MobileSheinCategoryFooter withBottomNavPadding />
      </div>

      {/* ═══════════════════════════════════════════════════════════
          DESKTOP CATEGORIES DIRECTORY (lg+) — SHEIN.com exact structure
          Left category sidebar + Single "SHOPPA EFTER KATEGORIER" circle grid
          + Matching products grid underneath (Mobile lg:hidden untouched above)
          ═══════════════════════════════════════════════════════════ */}
      <div className="hidden lg:block max-w-[1440px] mx-auto px-[50px] pt-4 pb-16">
        <h1 className="sr-only">Kategorier</h1>

        {/* Brödsmula */}
        <nav
          aria-label="Brödsmula"
          className="flex items-center text-[13px] leading-4 text-[#767676] mb-4"
        >
          <Link
            href="/"
            className="hover:text-[#222] hover:underline transition-colors"
          >
            {t.home}
          </Link>
          <span className="mx-2 text-[#999]" aria-hidden="true">
            /
          </span>
          <span className="text-[#222]">
            {activeDesktopNode
              ? translateCategory(activeDesktopNode.name)
              : t.categories}
          </span>
        </nav>

        {/* SHEIN.com Desktop 2-Column Category Menu */}
        <div className="flex items-start border border-[#efefef] bg-white">
          {/* Vänster kategorirail (SHEIN.se stil: #f7f7f7 bakgrund, aktiv vit rad med högerpil) */}
          <aside
            aria-label="Huvudkategorier"
            className="w-[232px] shrink-0 bg-[#f7f7f7] border-r border-[#efefef] py-2 sticky top-4"
          >
            <ul>
              {railItems.map((item) => {
                const active = activeId === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      onMouseEnter={() => setActiveId(item.id)}
                      className={`relative w-full h-[40px] px-4 flex items-center justify-between text-left text-[13px] transition-colors cursor-pointer ${
                        active
                          ? "bg-white text-[#000000] font-bold"
                          : "text-[#444444] hover:bg-[#efefef]/80 hover:text-[#000000]"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-[3px] bg-[#000000]"
                        />
                      )}
                      <span className="truncate">{item.name}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? "text-[#222222]" : "text-[#bbbbbb]"
                        }`}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Höger innehållsyta — EN enhetlig "SHOPPA EFTER KATEGORIER"-sektion + produkter */}
          <div className="flex-1 min-w-0 px-8 py-6 space-y-8">
            {/* Endast EN kategorisektion (SHEIN.com "SHOPPA EFTER KATEGORIER") */}
            <section aria-label="Shoppa efter kategorier">
              <div className="flex items-center justify-between mb-5 pb-2.5 border-b border-[#f0f0f0]">
                <h2 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-[#c44a01]">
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
                  <span>
                    {activeDesktopNode
                      ? `${t.shopByCategory} — ${translateCategory(activeDesktopNode.name)}`
                      : t.shopByCategory}
                  </span>
                </h2>

                <Link
                  href={activeDesktopNode ? activeDesktopNode.href : "/products"}
                  className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#555555] hover:text-[#000000] transition-colors"
                >
                  <span>
                    {activeDesktopNode
                      ? `${t.viewAll} · ${translateCategory(activeDesktopNode.name)}`
                      : t.allProducts}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Cirkelrutnät: huvudkategorier vid "Alla", underkategorier vid vald kategori */}
              {!activeDesktopNode ? (
                <ul className="grid grid-cols-5 xl:grid-cols-6 gap-x-5 gap-y-6">
                  {unifiedNodes.map((node) => {
                    const urls = thumbnails.main[node.slug] ?? [];
                    return (
                      <li key={node.id}>
                        <Link
                          href={node.href}
                          className="group flex flex-col items-center text-center outline-none focus-visible:ring-2 focus-visible:ring-black rounded-sm"
                        >
                          <span className="relative block w-[82px] h-[82px] rounded-full overflow-hidden bg-[#f0eeec] border border-[#eceae6] group-hover:border-[#222222] transition-colors">
                            <CategoryCircleImage
                              urls={urls}
                              alt={translateCategory(node.name)}
                              slug={node.slug}
                              sizes="82px"
                              className="group-hover:scale-105 transition-transform duration-300"
                              fallback={<CircleFallback icon={node.icon} />}
                            />
                          </span>
                          <span className="mt-2 text-[12px] text-[#222222] group-hover:text-[#000000] group-hover:underline leading-[1.35] line-clamp-2">
                            {translateCategory(node.name)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul className="grid grid-cols-5 xl:grid-cols-6 gap-x-5 gap-y-6">
                  <li>
                    <Link
                      href={activeDesktopNode.href}
                      className="group flex flex-col items-center text-center outline-none focus-visible:ring-2 focus-visible:ring-black rounded-sm"
                    >
                      <span className="w-[82px] h-[82px] rounded-full bg-[#f0eeec] border border-[#eceae6] group-hover:border-[#222222] flex items-center justify-center text-[#222222] transition-colors">
                        <LayoutGrid className="w-6 h-6" strokeWidth={1.6} />
                      </span>
                      <span className="mt-2 text-[12px] font-semibold text-[#222222] leading-[1.35]">
                        {t.viewAll}
                      </span>
                    </Link>
                  </li>

                  {activeDesktopNode.subcategories.map((sub) => {
                    const urls = thumbnails.sub[sub.id] ?? thumbnails.main[sub.matchSlug] ?? [];
                    return (
                      <li key={sub.id}>
                        <Link
                          href={sub.href}
                          className="group flex flex-col items-center text-center outline-none focus-visible:ring-2 focus-visible:ring-black rounded-sm"
                        >
                          <span className="relative block w-[82px] h-[82px] rounded-full overflow-hidden bg-[#f0eeec] border border-[#eceae6] group-hover:border-[#222222] transition-colors">
                            <CategoryCircleImage
                              urls={urls}
                              alt={translateCategory(sub.name)}
                              slug={sub.matchSlug}
                              sizes="82px"
                              className="group-hover:scale-105 transition-transform duration-300"
                              fallback={<CircleFallback icon={activeDesktopNode.icon} />}
                            />
                          </span>
                          <span className="mt-2 text-[12px] text-[#222222] group-hover:text-[#000000] group-hover:underline leading-[1.35] line-clamp-2">
                            {translateCategory(sub.name)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Tillhörande produkter för vald kategori (eller populära produkter under "Alla") */}
            {activeCategoryProducts.length > 0 && (
              <section
                aria-label={
                  activeDesktopNode
                    ? translateCategory(activeDesktopNode.name)
                    : t.featuredProducts
                }
                className="pt-6 border-t border-[#efefef]"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[13px] font-bold uppercase tracking-wide text-[#222222]">
                    {activeDesktopNode
                      ? translateCategory(activeDesktopNode.name)
                      : t.featuredProducts}
                  </h3>
                  <Link
                    href={activeDesktopNode ? activeDesktopNode.href : "/products"}
                    className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#222222] hover:text-[#fa6338] transition-colors"
                  >
                    <span>{t.viewAll}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-4 xl:grid-cols-5 gap-4">
                  {activeCategoryProducts.map((prod) => {
                    const img =
                      prod.images?.find(
                        (i) =>
                          Boolean(i.url) &&
                          /^https?:\/\//i.test(i.url) &&
                          !i.url.includes("picsum.photos")
                      )?.url ??
                      prod.images?.[0]?.url ??
                      null;
                    const hasDisc =
                      prod.compare_price !== null &&
                      prod.compare_price > prod.price;
                    return (
                      <Link
                        key={prod.id}
                        href={`/products/${prod.slug}`}
                        className="group block"
                      >
                        <div className="relative aspect-[3/4] bg-[#f6f6f6] overflow-hidden rounded-[2px]">
                          {img ? (
                            <Image
                              src={img}
                              alt={prod.name}
                              fill
                              loading="lazy"
                              sizes="200px"
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center">
                              <ShoppingBag className="w-6 h-6 text-[#cccccc]" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-[12px] text-[#222222] truncate group-hover:underline">
                          {prod.name}
                        </p>
                        <div className="mt-0.5 flex items-baseline gap-1.5">
                          <span
                            className={`text-[14px] font-bold ${
                              hasDisc ? "text-[#fa6338]" : "text-[#222222]"
                            }`}
                          >
                            {formatPrice(prod.price)}
                          </span>
                          {hasDisc && (
                            <span className="text-[11px] text-[#999999] line-through">
                              {formatPrice(prod.compare_price!)}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
