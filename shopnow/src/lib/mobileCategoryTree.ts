import type { Product } from "@/types";
import {
  getCircleCategoryBySlug,
  matchesCircleCategoryProduct,
} from "@/lib/circleCategories";

export interface MobileSubcategoryItem {
  id: string;
  name: string;
  /** Target URL (always points to a real filtered category/subcategory route) */
  href: string;
  /** Circle category slug used to pick a real representative product thumbnail */
  matchSlug: string;
  /** Optional parent slug when using intersection (?sub=...) */
  parentSlug?: string;
}

export interface MobileCategoryNode {
  id: string;
  name: string;
  slug: string;
  href: string;
  /** Optional short badge */
  badge?: string;
  subcategories: MobileSubcategoryItem[];
}

/**
 * SHEIN.com-inspired mobile category & subcategory hierarchy for NU75.
 * Every main category and subcategory maps to a real, accurately filtered
 * route in `/category/[slug]` (with optional `?sub=<subSlug>` intersection).
 */
export const MOBILE_CATEGORY_TREE: MobileCategoryNode[] = [
  {
    id: "kvinnor",
    name: "Kvinnor",
    slug: "kvinnor",
    href: "/category/kvinnor",
    subcategories: [
      {
        id: "kv-klanningar",
        name: "Klänningar",
        href: "/category/klanningar",
        matchSlug: "klanningar",
      },
      {
        id: "kv-toppar",
        name: "Toppar",
        href: "/category/kvinnor?sub=toppar",
        matchSlug: "toppar",
        parentSlug: "kvinnor",
      },
      {
        id: "kv-underdelar",
        name: "Underdelar",
        href: "/category/kvinnor?sub=underdelar",
        matchSlug: "underdelar",
        parentSlug: "kvinnor",
      },
      {
        id: "kv-stickat",
        name: "Stickat",
        href: "/category/kvinnor?sub=stickat",
        matchSlug: "stickat",
        parentSlug: "kvinnor",
      },
      {
        id: "kv-denim",
        name: "Denim",
        href: "/category/kvinnor?sub=denim",
        matchSlug: "denim",
        parentSlug: "kvinnor",
      },
      {
        id: "kv-ytterklader",
        name: "Ytterkläder",
        href: "/category/kvinnor?sub=ytterklader-kostymer",
        matchSlug: "ytterklader-kostymer",
        parentSlug: "kvinnor",
      },
      {
        id: "kv-set",
        name: "Matchande set",
        href: "/category/matchande-set",
        matchSlug: "matchande-set",
      },
      {
        id: "kv-jumpsuits",
        name: "Jumpsuits",
        href: "/category/jumpsuits-bodysuits",
        matchSlug: "jumpsuits-bodysuits",
      },
      {
        id: "kv-underklader",
        name: "Underkläder",
        href: "/category/underklader-sovklader",
        matchSlug: "underklader-sovklader",
      },
    ],
  },
  {
    id: "man",
    name: "Män",
    slug: "man",
    href: "/category/man",
    subcategories: [
      {
        id: "man-toppar",
        name: "Skjortor & Toppar",
        href: "/category/man?sub=toppar",
        matchSlug: "toppar",
        parentSlug: "man",
      },
      {
        id: "man-hoodies",
        name: "Hoodies & Tröjor",
        href: "/category/man?sub=hoodies-trojor",
        matchSlug: "hoodies-trojor",
        parentSlug: "man",
      },
      {
        id: "man-underdelar",
        name: "Byxor & Jeans",
        href: "/category/man?sub=underdelar",
        matchSlug: "underdelar",
        parentSlug: "man",
      },
      {
        id: "man-ytterklader",
        name: "Jackor & Kostymer",
        href: "/category/man?sub=ytterklader-kostymer",
        matchSlug: "ytterklader-kostymer",
        parentSlug: "man",
      },
      {
        id: "man-denim",
        name: "Denim",
        href: "/category/man?sub=denim",
        matchSlug: "denim",
        parentSlug: "man",
      },
      {
        id: "man-stickat",
        name: "Stickat",
        href: "/category/man?sub=stickat",
        matchSlug: "stickat",
        parentSlug: "man",
      },
    ],
  },
  {
    id: "skor",
    name: "Skor",
    slug: "skor",
    href: "/category/skor",
    subcategories: [
      {
        id: "skor-klackskor",
        name: "Klackskor",
        href: "/category/klackskor",
        matchSlug: "klackskor",
      },
      {
        id: "skor-stovlar",
        name: "Stövlar",
        href: "/category/stovlar",
        matchSlug: "stovlar",
      },
      {
        id: "skor-sandaler",
        name: "Sandaler",
        href: "/category/sandaler",
        matchSlug: "sandaler",
      },
      {
        id: "skor-sneakers",
        name: "Sneakers",
        href: "/category/sneakers",
        matchSlug: "sneakers",
      },
    ],
  },
  {
    id: "vaskor-bagage",
    name: "Väskor & Bagage",
    slug: "vaskor-bagage",
    href: "/category/vaskor-bagage",
    subcategories: [
      {
        id: "vaskor-alla",
        name: "Alla väskor",
        href: "/category/vaskor-bagage",
        matchSlug: "vaskor-bagage",
      },
    ],
  },
  {
    id: "smycken-klockor",
    name: "Smycken & Klockor",
    slug: "smycken-klockor",
    href: "/category/smycken-klockor",
    subcategories: [
      {
        id: "smycken-alla",
        name: "Alla smycken & klockor",
        href: "/category/smycken-klockor",
        matchSlug: "smycken-klockor",
      },
    ],
  },
  {
    id: "elektronik",
    name: "Elektronik",
    slug: "elektronik",
    href: "/category/elektronik",
    subcategories: [
      {
        id: "el-mobiler",
        name: "Mobiler & Tillbehör",
        href: "/category/mobiltelefoner-tillbehor",
        matchSlug: "mobiltelefoner-tillbehor",
      },
      {
        id: "el-klockor",
        name: "Smartklockor",
        href: "/category/smycken-klockor",
        matchSlug: "smartklockor",
      },
      {
        id: "el-alla",
        name: "All elektronik",
        href: "/category/elektronik",
        matchSlug: "elektronik",
      },
    ],
  },
  {
    id: "sport-friluftsliv",
    name: "Sport & Friluftsliv",
    slug: "sport-friluftsliv",
    href: "/category/sport-friluftsliv",
    subcategories: [
      {
        id: "sport-klader",
        name: "Träning & Aktiv",
        href: "/category/sport-friluftsliv",
        matchSlug: "sport-friluftsliv",
      },
      {
        id: "sport-sneakers",
        name: "Löpar- & Sportskor",
        href: "/category/sneakers",
        matchSlug: "sneakers",
      },
      {
        id: "sport-set",
        name: "Träningsset",
        href: "/category/matchande-set",
        matchSlug: "matchande-set",
        parentSlug: "sport-friluftsliv",
      },
    ],
  },
  {
    id: "barn",
    name: "Barn",
    slug: "barn",
    href: "/category/barn",
    subcategories: [
      {
        id: "barn-alla",
        name: "Barnkläder",
        href: "/category/barn",
        matchSlug: "barn",
      },
    ],
  },
  {
    id: "skonhet-halsa",
    name: "Skönhet & Hälsa",
    slug: "skonhet-halsa",
    href: "/category/skonhet-halsa",
    subcategories: [
      {
        id: "skonhet-alla",
        name: "Skönhet & Vård",
        href: "/category/skonhet-halsa",
        matchSlug: "skonhet-halsa",
      },
    ],
  },
  {
    id: "hem-kok",
    name: "Hem & Kök",
    slug: "hem-kok",
    href: "/category/hem-kok",
    subcategories: [
      {
        id: "hem-alla",
        name: "Hem & Kök",
        href: "/category/hem-kok",
        matchSlug: "hem-kok",
      },
    ],
  },
];

/**
 * Given any current category slug (main or subcategory), returns the parent
 * MobileCategoryNode so mobile category pages can render SHEIN's circular
 * subcategory navigation strip.
 */
export function findCategoryGroupForSlug(
  slug: string
): MobileCategoryNode | null {
  const direct = MOBILE_CATEGORY_TREE.find((node) => node.slug === slug);
  if (direct) return direct;

  for (const node of MOBILE_CATEGORY_TREE) {
    if (
      node.subcategories.some(
        (sub) => sub.matchSlug === slug || sub.href === `/category/${slug}`
      )
    ) {
      return node;
    }
  }

  return null;
}

/**
 * Deterministic slug hash used to vary starting offsets across categories
 * without calling Math.random() during React render (hydration-safe).
 */
function hashSlug(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * Returns SHEIN-accurate CSS object-position for circular category images:
 * - Portrait fashion/apparel circles frame upper garment/body cleanly (`object-[50%_18%]`)
 * - Shoes, bags, accessories, jewelry, electronics, beauty & home stay centered (`object-center`)
 */
const PORTRAIT_FASHION_SLUGS = new Set([
  "kvinnor",
  "klanningar",
  "toppar",
  "stickat",
  "ytterklader-kostymer",
  "matchande-set",
  "jumpsuits-bodysuits",
  "underklader-sovklader",
  "man",
  "hoodies-trojor",
  "barn",
  "sport-friluftsliv",
]);

export function getCategoryCircleObjectClass(slug: string): string {
  return PORTRAIT_FASHION_SLUGS.has(slug)
    ? "object-cover object-[50%_18%]"
    : "object-cover object-center";
}

function isRealProductImgUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("picsum.photos")) return false;
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/");
}

function getAllProductImgUrls(p: Product): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const push = (raw?: string | null) => {
    if (!isRealProductImgUrl(raw)) return;
    const clean = raw.trim();
    if (seen.has(clean)) return;
    seen.add(clean);
    urls.push(clean);
  };
  for (const img of p.images ?? []) push(img.url);
  for (const v of p.variants ?? []) {
    for (const img of v.images ?? []) push(img.url);
  }
  return urls;
}

/**
 * Picks up to `maxCandidates` real, unique product thumbnail image URLs matching
 * a category/subcategory slug. Returning multiple candidates allows client-side
 * automatic fallback if a remote supplier image URL ever fails to load.
 */
export function pickThumbnailCandidatesForCategorySlug(
  products: Product[],
  matchSlug: string,
  parentSlug?: string,
  usedUrls?: Set<string>,
  usedProductIds?: Set<string>,
  maxCandidates = 4
): string[] {
  const realProducts = products.filter((p) => getAllProductImgUrls(p).length > 0);
  if (realProducts.length === 0) return [];

  const circleDef = getCircleCategoryBySlug(matchSlug);

  // 1. Collect matching products (exact intersection first if parentSlug is provided)
  let matching: Product[] = [];
  if (parentSlug) {
    matching = realProducts.filter(
      (p) =>
        matchesCircleCategoryProduct(parentSlug, p) &&
        matchesCircleCategoryProduct(matchSlug, p)
    );
  }

  // 2. Fallback to circle category predicate match
  if (matching.length === 0) {
    matching = realProducts.filter((p) =>
      matchesCircleCategoryProduct(matchSlug, p)
    );
  }

  // 3. Fallback to exact product.category.slug match (or smartklockor -> smycken-klockor)
  if (matching.length === 0) {
    matching = realProducts.filter(
      (p) =>
        p.category?.slug === matchSlug ||
        (matchSlug === "smartklockor" &&
          matchesCircleCategoryProduct("smycken-klockor", p))
    );
  }

  if (matching.length === 0) return [];

  const preferred = circleDef?.preferThumbnail
    ? matching.filter((p) =>
        circleDef.preferThumbnail!(p.name, p.category?.name ?? "")
      )
    : [];

  const rotatePool = (pool: Product[]): Product[] => {
    if (pool.length <= 1) return pool;
    const offset = hashSlug(`${parentSlug ?? ""}:${matchSlug}`) % pool.length;
    return [...pool.slice(offset), ...pool.slice(0, offset)];
  };

  const rotatedPreferred = rotatePool(preferred);
  const rotatedMatching = rotatePool(matching);

  const candidates: string[] = [];
  const localSeen = new Set<string>();

  const pushCandidate = (url: string, productId: string, markUsed: boolean) => {
    if (localSeen.has(url)) return;
    localSeen.add(url);
    candidates.push(url);
    if (markUsed) {
      usedProductIds?.add(productId);
      usedUrls?.add(url);
    }
  };

  const collectFrom = (pool: Product[], requireUnusedProduct: boolean, requireUnusedUrl: boolean) => {
    for (const p of pool) {
      if (candidates.length >= maxCandidates) return;
      if (requireUnusedProduct && usedProductIds?.has(p.id)) continue;
      for (const url of getAllProductImgUrls(p)) {
        if (candidates.length >= maxCandidates) return;
        if (requireUnusedUrl && usedUrls?.has(url)) continue;
        // Only mark the primary (#1) chosen image as globally used so siblings stay distinct
        pushCandidate(url, p.id, candidates.length === 0);
        break;
      }
    }
  };

  // Priority 1: Unused product + unused URL from preferred representative matches
  collectFrom(rotatedPreferred, true, true);
  // Priority 2: Unused product + unused URL from all matching products in this category
  collectFrom(rotatedMatching, true, true);
  // Priority 3: Any unused URL from preferred or matching
  collectFrom(rotatedPreferred, false, true);
  collectFrom(rotatedMatching, false, true);
  // Priority 4: Last resort if category has only 1 product already used
  collectFrom(rotatedPreferred, false, false);
  collectFrom(rotatedMatching, false, false);

  return candidates;
}

/**
 * Picks a single representative product thumbnail image matching a category/subcategory slug.
 */
export function pickThumbnailForCategorySlug(
  products: Product[],
  matchSlug: string,
  parentSlug?: string,
  usedUrls?: Set<string>,
  usedProductIds?: Set<string>
): string | null {
  return (
    pickThumbnailCandidatesForCategorySlug(
      products,
      matchSlug,
      parentSlug,
      usedUrls,
      usedProductIds,
      1
    )[0] ?? null
  );
}

export interface CategoryHighlightItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_price: number | null;
  image: string | null;
}

export interface CategoryThumbnailsPayload {
  /** Primary category slug -> ordered candidate image URLs */
  main: Record<string, string[]>;
  /** Subcategory id -> ordered candidate image URLs */
  sub: Record<string, string[]>;
  /** Special offer promo circles (New In, Best Sellers, Deals) */
  promo: {
    newIn: string[];
    featured: string[];
    sale: string[];
  };
  /** Up to 3 representative highlight products per main category slug */
  highlights: Record<string, CategoryHighlightItem[]>;
}

/**
 * Builds the complete, deduplicated category & subcategory thumbnail map from the
 * ENTIRE catalog (all DB + Doxa products) so no circle is ever missing or mismatched.
 */
export function buildCategoryThumbnailsPayload(
  allProducts: Product[],
  extraCategorySlugs: string[] = [],
  dbImageBySlug?: Record<string, string>
): CategoryThumbnailsPayload {
  const realProducts = allProducts.filter(
    (p) => getAllProductImgUrls(p).length > 0
  );

  const main: Record<string, string[]> = {};
  const sub: Record<string, string[]> = {};
  const highlights: Record<string, CategoryHighlightItem[]> = {};

  const usedMainUrls = new Set<string>();
  const usedMainProductIds = new Set<string>();

  for (const node of MOBILE_CATEGORY_TREE) {
    const candidates = pickThumbnailCandidatesForCategorySlug(
      realProducts,
      node.slug,
      undefined,
      usedMainUrls,
      usedMainProductIds,
      4
    );
    const dbImg = dbImageBySlug?.[node.slug];
    if (dbImg && isRealProductImgUrl(dbImg) && !candidates.includes(dbImg)) {
      candidates.push(dbImg);
    }
    main[node.slug] = candidates;

    // Subcategories per main category (deduplicated within each group)
    const usedSubUrls = new Set<string>();
    const usedSubProductIds = new Set<string>();
    for (const item of node.subcategories) {
      const subCandidates = pickThumbnailCandidatesForCategorySlug(
        realProducts,
        item.matchSlug,
        item.parentSlug,
        usedSubUrls,
        usedSubProductIds,
        4
      );
      const subDbImg = dbImageBySlug?.[item.matchSlug];
      if (
        subDbImg &&
        isRealProductImgUrl(subDbImg) &&
        !subCandidates.includes(subDbImg)
      ) {
        subCandidates.push(subDbImg);
      }
      sub[item.id] = subCandidates;
    }

    // Highlight products for desktop mega-menu
    const subSlugs = node.subcategories.map((s) => s.matchSlug);
    const matchingHighlights = realProducts
      .filter(
        (p) =>
          matchesCircleCategoryProduct(node.slug, p) ||
          p.category?.slug === node.slug ||
          subSlugs.some((slug) => matchesCircleCategoryProduct(slug, p))
      )
      .slice(0, 3)
      .map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        compare_price: p.compare_price,
        image: getAllProductImgUrls(p)[0] ?? null,
      }));
    highlights[node.slug] = matchingHighlights;
  }

  // Also compute thumbnails for any extra DB categories outside MOBILE_CATEGORY_TREE
  for (const slug of extraCategorySlugs) {
    if (main[slug]) continue;
    const candidates = pickThumbnailCandidatesForCategorySlug(
      realProducts,
      slug,
      undefined,
      usedMainUrls,
      usedMainProductIds,
      4
    );
    const dbImg = dbImageBySlug?.[slug];
    if (dbImg && isRealProductImgUrl(dbImg) && !candidates.includes(dbImg)) {
      candidates.push(dbImg);
    }
    main[slug] = candidates;
    sub[`${slug}-alla`] = candidates;
  }

  const pickPromo = (pool: Product[], used: Set<string>): string[] => {
    const out: string[] = [];
    for (const p of pool) {
      const url = getAllProductImgUrls(p)[0];
      if (!url || used.has(url)) continue;
      out.push(url);
      if (out.length === 1) used.add(url);
      if (out.length >= 3) break;
    }
    return out;
  };

  const usedPromo = new Set<string>();
  const salePool = realProducts.filter(
    (p) => p.compare_price !== null && p.compare_price > p.price
  );
  const featuredPool = realProducts.filter((p) => p.is_featured === 1);

  const promo = {
    newIn: pickPromo(realProducts, usedPromo),
    featured: pickPromo(
      featuredPool.length > 0 ? featuredPool : realProducts,
      usedPromo
    ),
    sale: pickPromo(salePool.length > 0 ? salePool : realProducts, usedPromo),
  };

  return { main, sub, promo, highlights };
}
