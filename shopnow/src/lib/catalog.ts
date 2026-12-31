import { db } from "@/lib/db";
import { getDoxaProductBySlug, getDoxaProducts } from "@/lib/doxa";
import {
  isCircleCategorySlug,
  matchesCircleCategory,
} from "@/lib/circleCategories";
import {
  HIDDEN_TEST_PRODUCT_SLUGS,
  hiddenSlugsSqlPlaceholders,
  isHiddenTestProductSlug,
} from "@/lib/hiddenProducts";
import {
  normalizeProductBrandName,
  normalizeProductDescription,
} from "@/lib/brandNormalization";
import type { Category, Product, ProductImage } from "@/types";

const CATEGORIES_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minuter
const PRODUCTS_CACHE_TTL_MS = 60 * 1000; // 60 sekunder (färsk)
const PRODUCTS_STALE_TTL_MS = 10 * 60 * 1000; // 10 minuter (stale-while-revalidate)
const PRODUCT_DETAIL_CACHE_TTL_MS = 60 * 1000; // 60 sekunder

const globalForCatalog = globalThis as typeof globalThis & {
  __categoriesCache?: { data: Category[]; expiresAt: number };
  __categoriesInFlight?: Promise<Category[]> | null;
  __productsApiCache?: Map<
    string,
    { data: Product[]; expiresAt: number; staleUntil: number }
  >;
  __productsApiInFlight?: Map<string, Promise<Product[]>>;
  __productDetailCache?: Map<string, { data: Product | null; expiresAt: number }>;
  __productDetailInFlight?: Map<string, Promise<Product | null>>;
};

export interface ProductQueryOptions {
  categorySlug?: string | null;
  subCategorySlug?: string | null;
  featured?: boolean;
  sale?: boolean;
  sort?: string | null;
  limit?: number | null;
}

export async function getCategoriesServer(): Promise<Category[]> {
  const now = Date.now();
  if (
    globalForCatalog.__categoriesCache &&
    globalForCatalog.__categoriesCache.expiresAt > now
  ) {
    return globalForCatalog.__categoriesCache.data;
  }

  if (globalForCatalog.__categoriesInFlight) {
    return globalForCatalog.__categoriesInFlight;
  }

  const promise = (async () => {
    try {
      const result = await db.execute(
        `SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC`
      );

      const categories: Category[] = result.rows.map((row) => ({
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

      globalForCatalog.__categoriesCache = {
        data: categories,
        expiresAt: Date.now() + CATEGORIES_CACHE_TTL_MS,
      };
      return categories;
    } finally {
      globalForCatalog.__categoriesInFlight = null;
    }
  })();

  globalForCatalog.__categoriesInFlight = promise;
  return promise;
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

const CATEGORY_SLUG_ALIASES: Record<string, string> = {
  damklader: "kvinnor",
  herrklader: "man",
  "barn-baby": "barn",
  "vaskor-accessoarer": "vaskor-bagage",
  "underklader-sovplagg": "underklader-sovklader",
  sport: "sport-friluftsliv",
};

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
  const parsedLimit =
    typeof options.limit === "number" &&
    Number.isFinite(options.limit) &&
    options.limit > 0
      ? options.limit
      : null;

  const cacheKey = `${categorySlug ?? ""}|${subCategorySlug ?? ""}|${
    featured ? "true" : ""
  }|${sale ? "true" : ""}|${sort ?? ""}|${parsedLimit ?? ""}`;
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

    let sql = `
      SELECT p.*, c.id as cat_id, c.name as cat_name, c.slug as cat_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1 AND p.parent_product_id IS NULL
        AND p.slug NOT IN (${hiddenSlugsSqlPlaceholders()})
    `;
    const args: (string | number)[] = [...HIDDEN_TEST_PRODUCT_SLUGS];

    // Only restrict SQL by c.slug when not querying a virtual circle category
    if (categorySlug && !isCircle) {
      sql += ` AND c.slug = ?`;
      args.push(categorySlug);
    }

    if (featured) {
      sql += ` AND p.is_featured = 1`;
    }

    if (sale) {
      sql += ` AND p.compare_price IS NOT NULL AND p.compare_price > p.price`;
    }

    sql += ` ORDER BY p.created_at DESC`;

    if (parsedLimit && !isCircle && !subCategorySlug) {
      sql += ` LIMIT ?`;
      args.push(parsedLimit);
    }

    const [result, doxaProducts] = await Promise.all([
      db.execute({ sql, args }),
      getDoxaProducts({
        categorySlug,
        featured,
        sale,
        includeAllVariants: false,
      }),
    ]);

    // When querying a circle category, keep both exact DB category slug matches
    // and products matched by the circle category predicate
    const matchedDbRows =
      categorySlug && isCircle
        ? result.rows.filter(
            (row) =>
              String(row.cat_slug ?? "") === categorySlug ||
              matchesCircleCategory(
                categorySlug,
                String(row.name ?? ""),
                String(row.cat_name ?? "")
              )
          )
        : result.rows;

    const productIds = matchedDbRows.map((r) => r.id as string);
    const imageMap: Record<string, ProductImage[]> = {};

    if (productIds.length > 0) {
      const placeholders = productIds.map(() => "?").join(",");
      const imgResult = await db.execute({
        sql: `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
        args: productIds,
      });
      for (const img of imgResult.rows) {
        const pid = img.product_id as string;
        if (!imageMap[pid]) imageMap[pid] = [];
        imageMap[pid].push(img as unknown as ProductImage);
      }
    }

    const products: Product[] = matchedDbRows.map((row) => ({
      id: row.id as string,
      sku:
        typeof row.sku === "string" && row.sku.trim() ? row.sku.trim() : null,
      name: normalizeProductBrandName(row.name as string),
      slug: row.slug as string,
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
            description: null,
            image: null,
            icon: null,
            is_active: 1,
            sort_order: 0,
            created_at: "",
          } as Category)
        : undefined,
    }));

    const parentIds = products
      .filter((p) => !p.parent_product_id)
      .map((p) => p.id);

    if (parentIds.length > 0) {
      const placeholders = parentIds.map(() => "?").join(",");
      const variantsResult = await db.execute({
        sql: `
          SELECT p.*
          FROM products p
          WHERE (p.id IN (${placeholders}) OR p.parent_product_id IN (${placeholders}))
            AND p.is_active = 1
          ORDER BY p.created_at ASC
        `,
        args: [...parentIds, ...parentIds],
      });

      const variantIds = variantsResult.rows
        .map((v) => v.id as string)
        .filter((id) => !imageMap[id]);

      const variantImageMap: Record<string, ProductImage[]> = { ...imageMap };
      if (variantIds.length > 0) {
        const uniqueVariantIds = Array.from(new Set(variantIds));
        const vPlaceholders = uniqueVariantIds.map(() => "?").join(",");
        const vImgResult = await db.execute({
          sql: `SELECT * FROM product_images WHERE product_id IN (${vPlaceholders}) ORDER BY sort_order ASC`,
          args: uniqueVariantIds,
        });
        for (const img of vImgResult.rows) {
          const pid = img.product_id as string;
          if (!variantImageMap[pid]) variantImageMap[pid] = [];
          variantImageMap[pid].push(img as unknown as ProductImage);
        }
      }

      const variantsByParent: Record<string, Product[]> = {};
      for (const v of variantsResult.rows) {
        const parentId = (v.parent_product_id as string) || (v.id as string);
        if (!variantsByParent[parentId]) {
          variantsByParent[parentId] = [];
        }
        const vImages = variantImageMap[v.id as string] || [];
        variantsByParent[parentId].push({
          id: v.id as string,
          name: normalizeProductBrandName(v.name as string),
          slug: v.slug as string,
          description: normalizeProductDescription(v.description as string | null),
          price: v.price as number,
          compare_price: v.compare_price as number | null,
          stock: v.stock as number,
          is_active: v.is_active as number,
          is_featured: v.is_featured as number,
          category_id: v.category_id as string,
          parent_product_id: v.parent_product_id as string | null,
          color: v.color as string | null,
          size: v.size as string | null,
          created_at: v.created_at as string,
          updated_at: v.updated_at as string,
          images: vImages.slice(0, 1),
        });
      }

      for (const product of products) {
        if (!product.parent_product_id && variantsByParent[product.id]) {
          product.variants =
            variantsByParent[product.id].length > 1
              ? variantsByParent[product.id]
              : undefined;
        }
      }
    }

    const seenSlugs = new Set(products.map((p) => p.slug));
    let mergedProducts: Product[] = [
      ...products,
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
        // Fallback to subcategory products if strict intersection is empty
        mergedProducts = await getProductsServer({
          categorySlug: subCategorySlug,
          featured,
          sale,
          sort,
          limit: parsedLimit,
        });
      }
    }

    // Fallback for Erbjudanden / Rea (sale=true):
    // If no products have compare_price > price populated in the catalog,
    // return the best-value / lowest-priced active products (matching SHEIN Good Price)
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
        .sort((a, b) => a.price - b.price || b.created_at.localeCompare(a.created_at));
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
    cache.set(cacheKey, {
      data: finalProducts,
      expiresAt: doneAt + PRODUCTS_CACHE_TTL_MS,
      staleUntil: doneAt + PRODUCTS_STALE_TTL_MS,
    });
    return finalProducts;
  })();

  inFlight.set(cacheKey, loadPromise);
  loadPromise.finally(() => {
    inFlight.delete(cacheKey);
  });

  // Stale-while-revalidate: svara direkt med cached data medan uppdatering sker i bakgrunden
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
  const result = await db.execute({
    sql: `
      SELECT p.*, c.id as cat_id, c.name as cat_name, c.slug as cat_slug,
             c.description as cat_description, c.image as cat_image
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.slug = ? AND p.is_active = 1
      LIMIT 1
    `,
    args: [slug],
  });

  if (result.rows.length === 0) {
    return getDoxaProductBySlug(slug);
  }

  const row = result.rows[0];
  const parentId = (row.parent_product_id as string) || (row.id as string);

  const [imgResult, variantsResult] = await Promise.all([
    db.execute({
      sql: `SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC`,
      args: [row.id as string],
    }),
    db.execute({
      sql: `
        SELECT p.*
        FROM products p
        WHERE (p.id = ? OR p.parent_product_id = ?) AND p.is_active = 1
        ORDER BY p.created_at ASC
      `,
      args: [parentId, parentId],
    }),
  ]);

  const variantIds = Array.from(
    new Set(variantsResult.rows.map((v) => v.id as string))
  );
  const variantImageMap: Record<string, ProductImage[]> = {
    [row.id as string]: imgResult.rows as unknown as ProductImage[],
  };

  const missingIds = variantIds.filter((id) => id !== (row.id as string));
  if (missingIds.length > 0) {
    const placeholders = missingIds.map(() => "?").join(",");
    const batchImgResult = await db.execute({
      sql: `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
      args: missingIds,
    });
    for (const img of batchImgResult.rows) {
      const pid = img.product_id as string;
      if (!variantImageMap[pid]) variantImageMap[pid] = [];
      variantImageMap[pid].push(img as unknown as ProductImage);
    }
  }

  const variants: Product[] = variantsResult.rows.map((v) => ({
    id: v.id as string,
    sku: typeof v.sku === "string" && v.sku.trim() ? v.sku.trim() : null,
    name: normalizeProductBrandName(v.name as string),
    slug: v.slug as string,
    description: normalizeProductDescription(v.description as string | null),
    price: v.price as number,
    compare_price: v.compare_price as number | null,
    stock: v.stock as number,
    is_active: v.is_active as number,
    is_featured: v.is_featured as number,
    category_id: v.category_id as string,
    parent_product_id: v.parent_product_id as string | null,
    color: v.color as string | null,
    size: v.size as string | null,
    created_at: v.created_at as string,
    updated_at: v.updated_at as string,
    images: variantImageMap[v.id as string] || [],
  }));

  return {
    id: row.id as string,
    sku: typeof row.sku === "string" && row.sku.trim() ? row.sku.trim() : null,
    name: normalizeProductBrandName(row.name as string),
    slug: row.slug as string,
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
    images: imgResult.rows as unknown as ProductImage[],
    variants: variants.length > 1 ? variants : undefined,
    category: row.cat_id
      ? ({
          id: row.cat_id as string,
          name: row.cat_name as string,
          slug: row.cat_slug as string,
          description: row.cat_description as string | null,
          image: row.cat_image as string | null,
          icon: null,
          is_active: 1,
          sort_order: 0,
          created_at: "",
        } as Category)
      : undefined,
  };
}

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

  cache.set(slug, {
    data: product,
    expiresAt: Date.now() + PRODUCT_DETAIL_CACHE_TTL_MS,
  });

  return product;
}
