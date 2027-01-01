import { notFound } from "next/navigation";
import CategoryPageClient from "@/components/category/CategoryPageClient";
import {
  circleDefToCategory,
  getCircleCategoryBySlug,
} from "@/lib/circleCategories";
import {
  findCategoryGroupForSlug,
  pickThumbnailCandidatesForCategorySlug,
} from "@/lib/mobileCategoryTree";
import { diversifyProducts } from "@/lib/productVariation";
import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { toCompactProductCard } from "@/lib/productProjection";
import type { Category } from "@/types";
import type { ProductCardSection } from "@/lib/productCardBadge";

export const revalidate = 120;

const STRIP_THUMBS_TTL_MS = 5 * 60 * 1000;
const globalForStripThumbs = globalThis as typeof globalThis & {
  __categoryStripThumbsCache?: Map<
    string,
    { data: Record<string, string[]>; expiresAt: number }
  >;
};

function getStripThumbsCache() {
  if (!globalForStripThumbs.__categoryStripThumbsCache) {
    globalForStripThumbs.__categoryStripThumbsCache = new Map();
  }
  return globalForStripThumbs.__categoryStripThumbsCache;
}

function readFreshStripThumbnails(slug: string): Record<string, string[]> | null {
  const entry = getStripThumbsCache().get(slug);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data;
  }
  return null;
}

function writeStripThumbnails(slug: string, data: Record<string, string[]>): void {
  getStripThumbsCache().set(slug, {
    data,
    expiresAt: Date.now() + STRIP_THUMBS_TTL_MS,
  });
}

const VIRTUAL_SPECIAL_SLUGS: Record<
  string,
  {
    name: string;
    sale?: boolean;
    featured?: boolean;
    sort?: string;
    section: ProductCardSection;
  }
> = {
  erbjudanden: { name: "Erbjudanden", sale: true, section: "sale" },
  rea: { name: "Erbjudanden & Rea", sale: true, section: "sale" },
  nyheter: { name: "Nyheter", sort: "new", section: "new-arrivals" },
  toppsaljare: { name: "Toppsäljare", featured: true, section: "top-picks" },
};

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string }>;
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ slug }, { sub }] = await Promise.all([params, searchParams]);
  const special = VIRTUAL_SPECIAL_SLUGS[slug.toLowerCase()];

  const mobileGroup = findCategoryGroupForSlug(slug);
  const cachedStrip =
    mobileGroup && mobileGroup.subcategories.length > 1
      ? readFreshStripThumbnails(mobileGroup.slug)
      : null;

  const [categories, rawProducts, fullCatalogForThumbs] = await Promise.all([
    getCategoriesServer().catch(() => []),
    special
      ? getProductsServer({
          sale: Boolean(special.sale),
          featured: Boolean(special.featured),
          sort: special.sort ?? null,
        }).catch(() => [])
      : getProductsServer({
          categorySlug: slug,
          subCategorySlug: sub || null,
        }).catch(() => []),
    mobileGroup && mobileGroup.subcategories.length > 1 && !cachedStrip
      ? getProductsServer().catch(() => [])
      : Promise.resolve([]),
  ]);

  const circleDef = getCircleCategoryBySlug(slug);

  // Pre-compute accurate, deduplicated subcategory circle thumbnails on the server (cached 5 min)
  let initialStripThumbnails: Record<string, string[]> = {};
  if (mobileGroup && mobileGroup.subcategories.length > 1) {
    if (cachedStrip) {
      initialStripThumbnails = cachedStrip;
    } else {
      const thumbPool =
        fullCatalogForThumbs.length > 0 ? fullCatalogForThumbs : rawProducts;
      const usedUrls = new Set<string>();
      const usedIds = new Set<string>();
      initialStripThumbnails.__all__ = pickThumbnailCandidatesForCategorySlug(
        thumbPool,
        mobileGroup.slug,
        undefined,
        usedUrls,
        usedIds,
        4
      );
      for (const item of mobileGroup.subcategories) {
        initialStripThumbnails[item.id] = pickThumbnailCandidatesForCategorySlug(
          thumbPool,
          item.matchSlug,
          item.parentSlug,
          usedUrls,
          usedIds,
          4
        );
      }
      if (thumbPool.length > 0) {
        writeStripThumbnails(mobileGroup.slug, initialStripThumbnails);
      }
    }
  }
  const virtualCategory: Category | null = special
    ? {
        id: `special-${slug}`,
        name: special.name,
        slug,
        description: null,
        image: null,
        icon: null,
        is_active: 1,
        sort_order: 0,
        created_at: "",
      }
    : circleDef
    ? circleDefToCategory(circleDef)
    : mobileGroup && mobileGroup.slug === slug
    ? {
        id: `group-${mobileGroup.slug}`,
        name: mobileGroup.name,
        slug: mobileGroup.slug,
        description: null,
        image: null,
        icon: null,
        is_active: 1,
        sort_order: 0,
        created_at: "",
      }
    : null;

  const category =
    categories.find((c) => c.slug === slug) ?? virtualCategory;
  if (!category) notFound();

  const subDef = sub ? getCircleCategoryBySlug(sub) : null;

  const products = diversifyProducts(rawProducts, {
    granularity: "fine",
    windowSize: 4,
  }).map((p) => toCompactProductCard(p));

  return (
    <main className="bg-white min-h-screen">
      <CategoryPageClient
        category={category}
        categories={categories}
        products={products}
        activeSubSlug={sub ?? null}
        activeSubName={subDef?.name ?? null}
        section={special?.section ?? "default"}
        initialStripThumbnails={initialStripThumbnails}
      />
    </main>
  );
}
