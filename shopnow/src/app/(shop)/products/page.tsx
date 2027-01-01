import { Suspense } from "react";
import ProductGrid from "@/components/product/ProductGrid";
import type { ProductCardSection } from "@/lib/productCardBadge";
import Spinner from "@/components/ui/Spinner";
import { diversifyProducts } from "@/lib/productVariation";
import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { toCompactProductCard } from "@/lib/productProjection";
import { T, TCat } from "@/components/ui/T";
import Link from "next/link";

export const revalidate = 120;

const INITIAL_PRODUCTS_BATCH = 40;

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    featured?: string;
    sale?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const { category, sort, featured, sale } = await searchParams;
  const [rawProducts, categories] = await Promise.all([
    getProductsServer({
      categorySlug: category || null,
      sort: sort || null,
      featured: featured === "true",
      sale: sale === "true",
    }).catch(() => []),
    getCategoriesServer().catch(() => []),
  ]);
  const diversifiedProducts = diversifyProducts(rawProducts, {
    granularity: category ? "fine" : "broad",
    windowSize: 4,
  });
  const totalProductCount = diversifiedProducts.length;
  const products = diversifiedProducts
    .slice(0, INITIAL_PRODUCTS_BATCH)
    .map((p) => toCompactProductCard(p));
  const remoteQuery = {
    category: category || undefined,
    sort: sort || undefined,
    featured: featured === "true",
    sale: sale === "true",
  };
  const activeCategory = categories.find(c => c.slug === category);
  const cardSection: ProductCardSection =
    sale === "true"
      ? "sale"
      : featured === "true"
        ? "top-picks"
        : sort === "new"
          ? "new-arrivals"
          : "default";

  return (
    <main className="bg-white min-h-screen">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 py-4 sm:py-6">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-[#767676] mb-4 sm:mb-6">
          <Link href="/" className="hover:text-[#222222] transition-colors"><T k="home" /></Link>
          <span>/</span>
          <span className="text-[#222222]">
            {activeCategory ? (
              <TCat name={activeCategory.name} />
            ) : sale === "true" ? (
              <T k="deals" />
            ) : featured === "true" ? (
              <T k="bestSellers" />
            ) : sort === "new" ? (
              <T k="newIn" />
            ) : (
              <T k="allProducts" />
            )}
          </span>
        </nav>

        {/* Mobile horizontal category chips */}
        <div className="md:hidden flex items-center gap-2 overflow-x-auto scrollbar-none pb-3 mb-4 border-b border-[#f0f0f0]">
          <Link
            href="/products"
            className={`shrink-0 px-3 py-1.5 text-xs rounded-full border transition-colors ${
              !category
                ? "bg-[#222222] text-white border-[#222222] font-bold"
                : "bg-[#f6f6f6] text-[#222222] border-transparent"
            }`}
          >
            <T k="allProducts" />
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className={`shrink-0 px-3 py-1.5 text-xs rounded-full border transition-colors ${
                category === cat.slug
                  ? "bg-[#222222] text-white border-[#222222] font-bold"
                  : "bg-[#f6f6f6] text-[#222222] border-transparent"
              }`}
            >
              <TCat name={cat.name} />
            </Link>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-6 md:gap-8">

          {/* ── Desktop Sidebar ───────────────────────────────────── */}
          <aside className="hidden md:block w-52 shrink-0 border-r border-[#f0f0f0] pr-5">
            <div className="pb-4">
              <h2 className="text-xs font-bold text-[#222222] uppercase tracking-wider mb-3 pb-2 border-b border-[#ebebeb]">
                <T k="categories" />
              </h2>
              <ul className="space-y-1.5">
                <li>
                  <Link
                    href="/products"
                    className={`flex items-center justify-between py-1.5 text-xs transition-colors ${
                      !category
                        ? "text-[#222222] font-bold"
                        : "text-[#666666] hover:text-[#222222]"
                    }`}
                  >
                    <span><T k="allProducts" /></span>
                    {!category && <span className="w-1.5 h-1.5 bg-[#222222] rounded-full" />}
                  </Link>
                </li>
                {categories.map(cat => (
                  <li key={cat.id}>
                    <Link
                      href={`/products?category=${cat.slug}`}
                      className={`flex items-center justify-between py-1.5 text-xs transition-colors ${
                        category === cat.slug
                          ? "text-[#222222] font-bold"
                          : "text-[#666666] hover:text-[#222222]"
                      }`}
                    >
                      <span><TCat name={cat.name} /></span>
                      {category === cat.slug && <span className="w-1.5 h-1.5 bg-[#222222] rounded-full" />}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* ── Main area ─────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">

            {/* Title + count bar */}
            <div className="pb-3 mb-4 sm:mb-6 border-b border-[#f0f0f0] flex items-center justify-between">
              <h1 className="text-base sm:text-lg font-bold text-[#222222]">
                {activeCategory ? (
                  <TCat name={activeCategory.name} />
                ) : sale === "true" ? (
                  <T k="deals" />
                ) : featured === "true" ? (
                  <T k="bestSellers" />
                ) : sort === "new" ? (
                  <T k="newIn" />
                ) : (
                  <T k="allProducts" />
                )}
              </h1>
              <span className="text-xs text-[#767676]">
                {totalProductCount} <T k="productsWord" />
              </span>
            </div>

            <Suspense
              fallback={
                <div className="flex justify-center py-20">
                  <Spinner size="lg" />
                </div>
              }
            >
              <ProductGrid
                products={products}
                totalCount={totalProductCount}
                remoteQuery={remoteQuery}
                section={cardSection}
              />
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}
