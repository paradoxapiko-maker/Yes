import { createClient, type Client, type Row } from "@libsql/client";
import type { Category, Product, ProductImage } from "@/types";
import { isCircleCategorySlug, matchesCircleCategory } from "@/lib/circleCategories";

interface DoxaVariantRaw {
  sku?: string;
  color?: string;
  size?: string;
  option_name?: string;
  price?: string | number;
  weight?: string;
  stock?: string | number;
  image_url?: string;
  attributes?: Record<string, string>;
}

interface DoxaPricingAttributes {
  cost_price?: string;
  cost_price_numeric?: number;
  final_price?: string;
  final_price_numeric?: number;
  compare_price_numeric?: number;
  currency?: string;
}

interface DoxaAttributesRaw {
  pricing?: DoxaPricingAttributes;
  option_groups?: Record<string, string[]>;
}

export interface DoxaProductQueryOptions {
  categorySlug?: string | null;
  featured?: boolean;
  sale?: boolean;
  includeAllVariants?: boolean;
}

const DEFAULT_USD_TO_SEK = 10.5;
const DEFAULT_EUR_TO_SEK = 11.4;
const DEFAULT_IN_STOCK_FALLBACK = 99;

let cachedClient: Client | null | undefined;

function getDoxaClient(): Client | null {
  if (cachedClient !== undefined) return cachedClient;

  const url = process.env.DOXA_DATABASE_URL?.trim();
  if (!url) {
    cachedClient = null;
    return null;
  }

  cachedClient = createClient({
    url,
    authToken: process.env.DOXA_AUTH_TOKEN?.trim(),
  });
  return cachedClient;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/å/g, "a")
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveShopCategorySlug(rawCategory: string): string {
  const normalized = slugify(rawCategory);

  if (
    normalized.includes("elektronik") ||
    normalized.includes("electronic") ||
    normalized.includes("tech") ||
    normalized.includes("klock") ||
    normalized.includes("smyck") ||
    normalized.includes("watch") ||
    normalized.includes("jewel")
  ) {
    return "elektronik";
  }

  if (
    normalized.includes("hem") ||
    normalized.includes("kok") ||
    normalized.includes("home") ||
    normalized.includes("kitchen") ||
    normalized.includes("skonhet") ||
    normalized.includes("halsa") ||
    normalized.includes("beauty")
  ) {
    return "hem-kok";
  }

  if (
    normalized.includes("sport") ||
    normalized.includes("traning") ||
    normalized.includes("fitness") ||
    normalized.includes("outdoor")
  ) {
    return "sport";
  }

  return "klader";
}

function parseNumericPrice(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/,/g, ".");
  const match = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const parsed = Number.parseFloat(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function convertToSek(
  numericAmount: number,
  currencyHint: string,
  rawPriceText: string
): number {
  const cur = currencyHint.trim().toUpperCase();
  const raw = rawPriceText.trim();

  if (cur === "SEK" || /\b(sek|kr)\b/i.test(raw)) {
    return Math.round(numericAmount);
  }
  if (cur === "EUR" || raw.includes("€")) {
    const rate = Number(process.env.DOXA_EUR_TO_SEK) || DEFAULT_EUR_TO_SEK;
    return Math.round(numericAmount * rate);
  }
  if (cur === "USD" || raw.includes("$") || !cur) {
    const rate = Number(process.env.DOXA_USD_TO_SEK) || DEFAULT_USD_TO_SEK;
    return Math.round(numericAmount * rate);
  }

  return Math.round(numericAmount);
}

function parseStock(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d+$/.test(trimmed)) {
      return Number.parseInt(trimmed, 10);
    }
  }
  return DEFAULT_IN_STOCK_FALLBACK;
}

function isValidImageUrl(url: unknown): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

function buildProductSlug(row: Row): string {
  const existing = typeof row.slug === "string" ? row.slug.trim() : "";
  if (existing) return existing;
  const name = typeof row.name === "string" ? row.name : "produkt";
  const base = slugify(name).slice(0, 100) || "produkt";
  return `${base}-${row.id}`;
}

function mapDoxaRowToProduct(
  row: Row,
  includeAllVariants: boolean
): Product {
  const numericId = String(row.id);
  const productId = `doxa-${numericId}`;
  const name = String(row.name ?? "").trim() || `Produkt ${numericId}`;
  const sku =
    typeof row.sku === "string" && row.sku.trim() ? row.sku.trim() : null;
  const slug = buildProductSlug(row);
  const description =
    typeof row.description === "string" && row.description.trim()
      ? row.description.trim()
      : null;

  const rawCategory =
    typeof row.category === "string" && row.category.trim()
      ? row.category.trim()
      : "Kläder";
  const targetCategorySlug = resolveShopCategorySlug(rawCategory);
  const categoryId = `doxa-cat-${slugify(rawCategory) || "klader"}`;

  const rawImages = safeJsonParse<unknown[]>(row.images_json, []);
  const rawThumbnails = safeJsonParse<unknown[]>(row.thumbnails_json, []);
  const rawColors = safeJsonParse<unknown[]>(row.colors_json, [])
    .map((c) => (typeof c === "string" ? c.trim() : ""))
    .filter(Boolean);
  const rawSizes = safeJsonParse<unknown[]>(row.sizes_json, [])
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter(Boolean);
  const rawVariants = safeJsonParse<DoxaVariantRaw[]>(row.variants_json, []);
  const rawAttributes = safeJsonParse<DoxaAttributesRaw>(
    row.attributes_json,
    {}
  );

  // Deduplicate product images preserving main_image first
  const seenUrls = new Set<string>();
  const imageUrls: string[] = [];
  const pushUrl = (candidate: unknown) => {
    if (!isValidImageUrl(candidate)) return;
    const clean = candidate.trim();
    if (!seenUrls.has(clean)) {
      seenUrls.add(clean);
      imageUrls.push(clean);
    }
  };

  pushUrl(row.main_image);
  for (const img of rawImages) pushUrl(img);
  if (imageUrls.length === 0) {
    for (const thumb of rawThumbnails) pushUrl(thumb);
    for (const v of rawVariants) pushUrl(v.image_url);
  }

  const images: ProductImage[] = imageUrls.map((url, index) => ({
    id: `${productId}-img-${index}`,
    product_id: productId,
    url,
    alt: name,
    sort_order: index,
  }));

  const rawPriceText = typeof row.price === "string" ? row.price : "";
  const currencyHint =
    rawAttributes.pricing?.currency ||
    (typeof row.currency === "string" ? row.currency : "") ||
    "USD";

  const baseNumericPrice =
    parseNumericPrice(rawAttributes.pricing?.final_price_numeric) ??
    parseNumericPrice(rawPriceText) ??
    parseNumericPrice(rawVariants[0]?.price) ??
    0;

  const price =
    baseNumericPrice > 0
      ? convertToSek(baseNumericPrice, currencyHint, rawPriceText)
      : 0;

  const rawCompareNumeric = parseNumericPrice(
    rawAttributes.pricing?.compare_price_numeric
  );
  const comparePriceCandidate =
    rawCompareNumeric !== null
      ? convertToSek(rawCompareNumeric, currencyHint, rawPriceText)
      : null;
  const compare_price =
    comparePriceCandidate !== null && comparePriceCandidate > price
      ? comparePriceCandidate
      : null;

  const created_at =
    typeof row.created_at === "string" && row.created_at.trim()
      ? row.created_at.trim()
      : new Date().toISOString();
  const updated_at =
    typeof row.updated_at === "string" && row.updated_at.trim()
      ? row.updated_at.trim()
      : created_at;

  const category: Category = {
    id: categoryId,
    name: rawCategory,
    slug: targetCategorySlug,
    description: null,
    image: null,
    icon: null,
    is_active: 1,
    sort_order: 0,
    created_at,
  };

  // Build normalized variants from variants_json (or fallback to colors_json x sizes_json)
  const mappedVariants: Product[] = [];

  if (Array.isArray(rawVariants) && rawVariants.length > 0) {
    const seenListColors = new Set<string>();

    rawVariants.forEach((v, idx) => {
      const color =
        (typeof v.color === "string" && v.color.trim()) ||
        (typeof v.attributes?.color === "string" && v.attributes.color.trim()) ||
        null;
      const size =
        (typeof v.size === "string" && v.size.trim()) ||
        (typeof v.attributes?.size === "string" && v.attributes.size.trim()) ||
        null;

      if (!includeAllVariants) {
        const colorKey = (color ?? "").toLowerCase();
        if (seenListColors.has(colorKey)) return;
        seenListColors.add(colorKey);
      }

      const vNumPrice = parseNumericPrice(v.price);
      const vPrice =
        vNumPrice !== null
          ? convertToSek(
              vNumPrice,
              currencyHint,
              typeof v.price === "string" ? v.price : rawPriceText
            )
          : price;

      const vImageUrl = isValidImageUrl(v.image_url)
        ? v.image_url.trim()
        : imageUrls[0] ?? null;

      const vImages: ProductImage[] = vImageUrl
        ? [
            {
              id: `${productId}-v-${idx}-img`,
              product_id: `${productId}-v-${idx}`,
              url: vImageUrl,
              alt: color ? `${name} - ${color}` : name,
              sort_order: 0,
            },
          ]
        : [];

      mappedVariants.push({
        id: `${productId}-v-${idx}`,
        sku: typeof v.sku === "string" && v.sku.trim() ? v.sku.trim() : sku,
        name,
        slug,
        description,
        price: vPrice,
        compare_price,
        stock: parseStock(v.stock),
        is_active: 1,
        is_featured: 1,
        category_id: categoryId,
        parent_product_id: productId,
        color,
        size,
        created_at,
        updated_at,
        images: vImages,
      });
    });
  } else if (rawColors.length > 0 || rawSizes.length > 0) {
    const colorsToUse = rawColors.length > 0 ? rawColors : [null];
    const sizesToUse =
      includeAllVariants && rawSizes.length > 0 ? rawSizes : [rawSizes[0] ?? null];

    let idx = 0;
    for (const color of colorsToUse) {
      for (const size of sizesToUse) {
        mappedVariants.push({
          id: `${productId}-v-${idx}`,
          sku,
          name,
          slug,
          description,
          price,
          compare_price,
          stock: DEFAULT_IN_STOCK_FALLBACK,
          is_active: 1,
          is_featured: 1,
          category_id: categoryId,
          parent_product_id: productId,
          color,
          size,
          created_at,
          updated_at,
          images: images.slice(0, 1),
        });
        idx += 1;
      }
    }
  }

  const totalVariantStock =
    rawVariants.length > 0
      ? rawVariants.reduce((sum, v) => sum + parseStock(v.stock), 0)
      : DEFAULT_IN_STOCK_FALLBACK;

  const firstColor =
    mappedVariants.find((v) => v.color)?.color ?? rawColors[0] ?? null;
  const firstSize =
    mappedVariants.find((v) => v.size)?.size ?? rawSizes[0] ?? null;

  return {
    id: productId,
    sku,
    name,
    slug,
    description,
    price,
    compare_price,
    stock: totalVariantStock > 0 ? totalVariantStock : DEFAULT_IN_STOCK_FALLBACK,
    is_active: 1,
    is_featured: 1,
    category_id: categoryId,
    parent_product_id: null,
    color: firstColor,
    size: firstSize,
    created_at,
    updated_at,
    images,
    category,
    variants: mappedVariants.length > 1 ? mappedVariants : undefined,
  };
}

function matchesCategoryFilter(row: Row, categorySlug: string): boolean {
  const requested = slugify(categorySlug);
  if (!requested) return true;

  const rawCategory = typeof row.category === "string" ? row.category : "";
  const name = typeof row.name === "string" ? row.name : "";

  if (isCircleCategorySlug(requested)) {
    return matchesCircleCategory(requested, name, rawCategory);
  }

  const rawSlug = slugify(rawCategory);
  const mappedSlug = resolveShopCategorySlug(rawCategory);

  return requested === mappedSlug || requested === rawSlug;
}

/**
 * Fetches all products from the external Doxa (Eprolo) Turso database in
 * read-only mode and maps them to ShopNow's `Product` model.
 *
 * Inputs: optional query filters (`categorySlug`, `featured`, `sale`, `includeAllVariants`).
 * Output: mapped `Product[]` ordered newest first.
 * Failure modes: returns `[]` and logs an error if `DOXA_DATABASE_URL` is unset or the query fails.
 */
export async function getDoxaProducts(
  options: DoxaProductQueryOptions = {}
): Promise<Product[]> {
  const client = getDoxaClient();
  if (!client) return [];

  try {
    const result = await client.execute(
      `SELECT * FROM products ORDER BY created_at DESC, id DESC`
    );

    const products: Product[] = [];
    for (const row of result.rows) {
      if (
        options.categorySlug &&
        !matchesCategoryFilter(row, options.categorySlug)
      ) {
        continue;
      }

      const product = mapDoxaRowToProduct(
        row,
        Boolean(options.includeAllVariants)
      );

      if (options.featured && product.is_featured !== 1) {
        continue;
      }

      if (
        options.sale &&
        !(
          product.compare_price !== null &&
          product.compare_price > product.price
        )
      ) {
        continue;
      }

      products.push(product);
    }

    return products;
  } catch (error) {
    console.error("Error fetching products from Doxa database:", error);
    return [];
  }
}

/**
 * Fetches a single product by slug from the Doxa (Eprolo) Turso database in
 * read-only mode, including all color/size variants.
 *
 * Inputs: `slug` (URL slug of the product).
 * Output: mapped `Product` or `null` if not found.
 * Failure modes: returns `null` and logs an error if `DOXA_DATABASE_URL` is unset or the query fails.
 */
export async function getDoxaProductBySlug(
  slug: string
): Promise<Product | null> {
  const client = getDoxaClient();
  if (!client || !slug) return null;

  try {
    const direct = await client.execute({
      sql: `SELECT * FROM products WHERE slug = ? LIMIT 1`,
      args: [slug],
    });

    if (direct.rows.length > 0) {
      return mapDoxaRowToProduct(direct.rows[0], true);
    }

    // Fallback for future Eprolo imports where the `slug` column is empty/null
    const idMatch = slug.match(/-(\d+)$/);
    if (idMatch) {
      const byId = await client.execute({
        sql: `SELECT * FROM products WHERE id = ? LIMIT 1`,
        args: [Number.parseInt(idMatch[1], 10)],
      });
      if (byId.rows.length > 0) {
        const mapped = mapDoxaRowToProduct(byId.rows[0], true);
        if (mapped.slug === slug) {
          return mapped;
        }
      }
    }

    return null;
  } catch (error) {
    console.error("Error fetching product by slug from Doxa database:", error);
    return null;
  }
}
