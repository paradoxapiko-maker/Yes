import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { getDoxaProductBySlug, getDoxaProducts } from "@/lib/doxa";
import {
  isCircleCategorySlug,
  matchesCircleCategory,
} from "@/lib/circleCategories";
import { isHiddenTestProductSlug } from "@/lib/hiddenProducts";
import {
  normalizeProductBrandName,
  normalizeProductDescription,
} from "@/lib/brandNormalization";
import type { Category, Product, ProductImage } from "@/types";

const TURSO_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minuter (färsk)
const TURSO_STALE_TTL_MS = 15 * 60 * 1000; // 15 minuter (stale-while-revalidate)
const PRODUCTS_CACHE_TTL_MS = 60 * 1000; // 60 sekunder (färsk)
const PRODUCTS_STALE_TTL_MS = 10 * 60 * 1000; // 10 minuter (stale-while-revalidate)
const MAX_PRODUCTS_CACHE_ENTRIES = 120;
const PRODUCT_DETAIL_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minuter

const productSearchTextCache = new WeakMap<Product, string>();

function getProductSearchText(product: Product): string {
  const cached = productSearchTextCache.get(product);
  if (cached !== undefined) return cached;
  const text = `${product.name}\0${product.description ?? ""}\0${
    product.category?.name ?? ""
  }\0${product.sku ?? ""}`.toLowerCase();
  productSearchTextCache.set(product, text);
  return text;
}

interface TursoCatalogSnapshot {
  categories: Category[];
  /** Top-level active products (parent_product_id IS NULL) with images and variants attached */
  products: Product[];
  /** Every active Turso product (parents & variants) indexed by slug with full details */
  productsBySlug: Record<string, Product>;
}

const globalForCatalog = globalThis as typeof globalThis & {
  __tursoSnapshotCache?: {
    data: TursoCatalogSnapshot;
    expiresAt: number;
    staleUntil: number;
  };
  __tursoSnapshotInFlight?: Promise<TursoCatalogSnapshot> | null;
  __productsApiCache?: Map<
    string,
    { data: Product[]; expiresAt: number; staleUntil: number }
  >;
  __productsApiInFlight?: Map<string, Promise<Product[]>>;
  __productDetailCache?: Map<
    string,
    { data: Product | null; expiresAt: number }
  >;
  __productDetailInFlight?: Map<string, Promise<Product | null>>;
};

export interface ProductQueryOptions {
  categorySlug?: string | null;
  subCategorySlug?: string | null;
  featured?: boolean;
  sale?: boolean;
  sort?: string | null;
  limit?: number | null;
  searchQuery?: string | null;
}

const CATEGORY_SLUG_ALIASES: Record<string, string> = {
  damklader: "kvinnor",
  herrklader: "man",
  "barn-baby": "barn",
  "vaskor-accessoarer": "vaskor-bagage",
  "underklader-sovplagg": "underklader-sovklader",
  sport: "sport-friluftsliv",
};

async function fetchTursoSnapshotRaw(): Promise<TursoCatalogSnapshot> {
  // Fetch categories, all active products (parents + variants), and all product
  // images in ONE single Turso HTTP batch round-trip instead of 4-5 sequential calls.
  const [catResult, prodResult, imgResult] = await db.batch(
    [
      `SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC`,
      `SELECT p.*, c.id as cat_id, c.name as cat_name, c.slug as cat_slug,
              c.description as cat_description, c.image as cat_image
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_active = 1
       ORDER BY p.created_at DESC`,
      `SELECT * FROM product_images ORDER BY sort_order ASC`,
    ],
    "read"
  );

  const categories: Category[] = catResult.rows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    slug: row.slug as string,
    description: row.description as string | null,
    image: row.image as string | null,
    icon: row.icon as string | null,
    is_active: row.is_active as number,
    sort_order: row.sort_order as number,
    created_at: row.created_at as string,
  }));

  const imageMap: Record<string, ProductImage[]> = {};
  for (const img of imgResult.rows) {
    const pid = img.product_id as string;
    if (!imageMap[pid]) imageMap[pid] = [];
    imageMap[pid].push({
      id: img.id as string,
      product_id: pid,
      url: img.url as string,
      alt: (img.alt as string | null) ?? null,
      sort_order: Number(img.sort_order ?? 0),
    });
  }

  const allMapped: Product[] = [];
  for (const row of prodResult.rows) {
    const slug = row.slug as string;
    if (isHiddenTestProductSlug(slug)) continue;

    allMapped.push({
      id: row.id as string,
      sku:
        typeof row.sku === "string" && row.sku.trim() ? row.sku.trim() : null,
      name: normalizeProductBrandName(row.name as string),
      slug,
      description: normalizeProductDescription(row.description as string | null),
      price: row.price as number,
      compare_price: row.compare_price as number | null,
      stock: row.stock as number,
      is_active: row.is_active as number,
      is_featured: row.is_featured as number,
      category_id: row.category_id as string,
      parent_product_id: row.parent_product_id as string | null,
      color: row.color as string | null,
      size: row.size as string | null,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      images: imageMap[row.id as string] || [],
      category: row.cat_id
        ? ({
            id: row.cat_id as string,
            name: row.cat_name as string,
            slug: row.cat_slug as string,
            description: (row.cat_description as string | null) ?? null,
            image: (row.cat_image as string | null) ?? null,
            icon: null,
            is_active: 1,
            sort_order: 0,
            created_at: "",
          } as Category)
        : undefined,
    });
  }

  // Group variants by root parent id (oldest first to match previous ORDER BY created_at ASC)
  const variantsByParent: Record<string, Product[]> = {};
  const chronological = [...allMapped].sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
  for (const item of chronological) {
    const rootId = item.parent_product_id || item.id;
    if (!variantsByParent[rootId]) variantsByParent[rootId] = [];
    variantsByParent[rootId].push({
      ...item,
      variants: undefined,
    });
  }

  const products: Product[] = [];
  const productsBySlug: Record<string, Product> = {};

  for (const item of allMapped) {
    const rootId = item.parent_product_id || item.id;
    const siblingVariants = variantsByParent[rootId];
    const hasVariants = siblingVariants && siblingVariants.length > 1;

    // Detail map entry has full variant images
    productsBySlug[item.slug] = hasVariants
      ? { ...item, variants: siblingVariants }
      : item;

    if (!item.parent_product_id) {
      // List entry keeps 1 image per variant for compact swatch display
      const listVariants = hasVariants
        ? siblingVariants.map((v) => ({
            ...v,
            images: v.images?.slice(0, 1) || [],
          }))
        : undefined;
      products.push(listVariants ? { ...item, variants: listVariants } : item);
    }
  }

  return { categories, products, productsBySlug };
}

const getCachedTursoSnapshot = unstable_cache(
  async (): Promise<TursoCatalogSnapshot> => fetchTursoSnapshotRaw(),
  ["turso-catalog-snapshot-v1"],
  { revalidate: 120, tags: ["catalog", "turso-catalog"] }
);

async function loadTursoCatalogSnapshot(): Promise<TursoCatalogSnapshot> {
  const now = Date.now();
  const cached = globalForCatalog.__tursoSnapshotCache;
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  if (globalForCatalog.__tursoSnapshotInFlight) {
    return cached && cached.staleUntil > now
      ? cached.data
      : globalForCatalog.__tursoSnapshotInFlight;
  }

  const promise = (async () => {
    try {
      let data: TursoCatalogSnapshot;
      try {
        data = await getCachedTursoSnapshot();
      } catch {
        data = await fetchTursoSnapshotRaw();
      }

      const doneAt = Date.now();
      globalForCatalog.__tursoSnapshotCache = {
        data,
        expiresAt: doneAt + TURSO_CACHE_TTL_MS,
        staleUntil: doneAt + TURSO_STALE_TTL_MS,
      };
      return data;
    } finally {
      globalForCatalog.__tursoSnapshotInFlight = null;
    }
  })();

  globalForCatalog.__tursoSnapshotInFlight = promise;
  if (cached && cached.staleUntil > now) {
    promise.catch(() => {});
    return cached.data;
  }

  return promise;
}

/**
 * Fetches all active storefront categories from the cached Turso catalog snapshot.
 *
 * Inputs: none.
 * Output: active `Category[]` ordered by `sort_order ASC, name ASC`.
 * Failure modes: rejects if the database is unreachable and no stale snapshot is cached.
 */
export async function getCategoriesServer(): Promise<Category[]> {
  const snapshot = await loadTursoCatalogSnapshot();
  return snapshot.categories;
}

function getProductsCache() {
  if (!globalForCatalog.__productsApiCache) {
    globalForCatalog.__productsApiCache = new Map();
  }
  return globalForCatalog.__productsApiCache;
}

function getProductsInFlight() {
  if (!globalForCatalog.__productsApiInFlight) {
    globalForCatalog.__productsApiInFlight = new Map();
  }
  return globalForCatalog.__productsApiInFlight;
}

function filterTursoProducts(
  allTursoProducts: Product[],
  categorySlug: string | null,
  isCircle: boolean,
  featured: boolean,
  sale: boolean
): Product[] {
  return allTursoProducts.filter((p) => {
    if (featured && p.is_featured !== 1) return false;
    if (sale && !(p.compare_price !== null && p.compare_price > p.price)) {
      return false;
    }
    if (categorySlug) {
      const catSlug = p.category?.slug ?? "";
      if (isCircle) {
        if (
          catSlug !== categorySlug &&
          !matchesCircleCategory(categorySlug, p.name, p.category?.name ?? "")
        ) {
          return false;
        }
      } else if (catSlug !== categorySlug) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Returns active storefront products merged from Turso and Doxa with in-memory
 * SWR + Next.js Data Cache support.
 *
 * Inputs: optional filter, search, sort, and limit options (`ProductQueryOptions`).
 * Output: merged `Product[]` matching the query.
 * Failure modes: degrades gracefully to whichever catalog source succeeds if one fails.
 */
export async function getProductsServer(
  options: ProductQueryOptions = {}
): Promise<Product[]> {
  const rawCategorySlug = options.categorySlug?.trim() || null;
  const categorySlug = rawCategorySlug
    ? CATEGORY_SLUG_ALIASES[rawCategorySlug] ?? rawCategorySlug
    : null;
  const subCategorySlug = options.subCategorySlug?.trim() || null;
  const featured = Boolean(options.featured);
  const sale = Boolean(options.sale);
  const sort = options.sort || null;
  const searchQuery = options.searchQuery?.trim().toLowerCase() || null;
  const parsedLimit =
    typeof options.limit === "number" &&
    Number.isFinite(options.limit) &&
    options.limit > 0
      ? options.limit
      : null;

  const cacheKey = `${categorySlug ?? ""}|${subCategorySlug ?? ""}|${
    featured ? "true" : ""
  }|${sale ? "true" : ""}|${sort ?? ""}|${parsedLimit ?? ""}|${
    searchQuery ?? ""
  }`;
  const cache = getProductsCache();
  const cached = cache.get(cacheKey);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const inFlight = getProductsInFlight();
  const existingPromise = inFlight.get(cacheKey);
  if (existingPromise) {
    return cached && cached.staleUntil > now ? cached.data : existingPromise;
  }

  const loadPromise = (async (): Promise<Product[]> => {
    const isCircle = Boolean(categorySlug && isCircleCategorySlug(categorySlug));

    const [snapshot, doxaProducts] = await Promise.all([
      loadTursoCatalogSnapshot().catch(
        (): TursoCatalogSnapshot => ({
          categories: [],
          products: [],
          productsBySlug: {},
        })
      ),
      getDoxaProducts({
        categorySlug,
        featured,
        sale,
        includeAllVariants: false,
      }),
    ]);

    const tursoProducts = filterTursoProducts(
      snapshot.products,
      categorySlug,
      isCircle,
      featured,
      sale
    );

    const seenSlugs = new Set(tursoProducts.map((p) => p.slug));
    let mergedProducts: Product[] = [
      ...tursoProducts,
      ...doxaProducts.filter((p) => !seenSlugs.has(p.slug)),
    ];

    // Subcategory intersection filter (e.g. /category/man?sub=toppar)
    if (subCategorySlug && isCircleCategorySlug(subCategorySlug)) {
      const intersected = mergedProducts.filter((p) =>
        matchesCircleCategory(subCategorySlug, p.name, p.category?.name ?? "")
      );
      if (intersected.length > 0) {
        mergedProducts = intersected;
      } else {
        mergedProducts = await getProductsServer({
          categorySlug: subCategorySlug,
          featured,
          sale,
          sort,
          limit: parsedLimit,
          searchQuery,
        });
      }
    }

    // Fallback for Erbjudanden / Rea (sale=true) when no explicit compare_price > price exists
    if (sale && mergedProducts.length === 0) {
      const fallbackPool = await getProductsServer({
        categorySlug,
        subCategorySlug,
        featured: false,
        sale: false,
        sort: null,
        limit: null,
      });
      mergedProducts = fallbackPool
        .filter((p) => p.price > 0)
        .sort(
          (a, b) => a.price - b.price || b.created_at.localeCompare(a.created_at)
        );
    }

    // Server-side text search filter using cached lowercase search strings
    if (searchQuery) {
      mergedProducts = mergedProducts.filter((p) =>
        getProductSearchText(p).includes(searchQuery)
      );
    }

    if (sort === "price_asc") {
      mergedProducts.sort((a, b) => a.price - b.price);
    } else if (sort === "price_desc") {
      mergedProducts.sort((a, b) => b.price - a.price);
    } else if (!sale) {
      mergedProducts.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }

    const finalProducts = parsedLimit
      ? mergedProducts.slice(0, parsedLimit)
      : mergedProducts;

    const doneAt = Date.now();
    // Avoid bloating unbounded caches with arbitrary search queries or filter permutations
    if (!searchQuery || cache.size < 64) {
      if (cache.size >= MAX_PRODUCTS_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey !== undefined) cache.delete(oldestKey);
      }
      cache.set(cacheKey, {
        data: finalProducts,
        expiresAt: doneAt + PRODUCTS_CACHE_TTL_MS,
        staleUntil: doneAt + PRODUCTS_STALE_TTL_MS,
      });
    }
    return finalProducts;
  })();

  inFlight.set(cacheKey, loadPromise);
  loadPromise.finally(() => {
    inFlight.delete(cacheKey);
  });

  if (cached && cached.staleUntil > now) {
    loadPromise.catch(() => {});
    return cached.data;
  }

  return loadPromise;
}

function getDetailCache() {
  if (!globalForCatalog.__productDetailCache) {
    globalForCatalog.__productDetailCache = new Map();
  }
  return globalForCatalog.__productDetailCache;
}

function getDetailInFlight() {
  if (!globalForCatalog.__productDetailInFlight) {
    globalForCatalog.__productDetailInFlight = new Map();
  }
  return globalForCatalog.__productDetailInFlight;
}

async function queryProductBySlug(slug: string): Promise<Product | null> {
  // Check the cached Turso snapshot first in O(1) memory instead of issuing a
  // slow remote Turso SQL round-trip that misses on 99.6% of Doxa product pages.
  const snapshot = await loadTursoCatalogSnapshot().catch(() => null);
  if (snapshot && snapshot.productsBySlug[slug]) {
    return snapshot.productsBySlug[slug];
  }

  return getDoxaProductBySlug(slug);
}

/**
 * Fetches full product details (all images and variants) by slug from Turso or Doxa.
 *
 * Inputs: `slug` (URL slug of the product).
 * Output: full `Product` or `null` if not found or hidden.
 * Failure modes: returns `null` if neither catalog contains the slug or Doxa fails.
 */
export async function getProductBySlugServer(
  slug: string
): Promise<Product | null> {
  if (isHiddenTestProductSlug(slug)) return null;

  const cache = getDetailCache();
  const cached = cache.get(slug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const inFlight = getDetailInFlight();
  let promise = inFlight.get(slug);
  if (!promise) {
    promise = queryProductBySlug(slug);
    inFlight.set(slug, promise);
  }

  let product: Product | null;
  try {
    product = await promise;
  } finally {
    inFlight.delete(slug);
  }

  // Keep detail cache bounded to prevent memory growth
  if (cache.size >= 500) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }

  cache.set(slug, {
    data: product,
    expiresAt: Date.now() + PRODUCT_DETAIL_CACHE_TTL_MS,
  });

  return product;
}
