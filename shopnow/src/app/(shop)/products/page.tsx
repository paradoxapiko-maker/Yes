import { Suspense } from "react";
import type { Product, Category } from "@/types";
import ProductGrid from "@/components/product/ProductGrid";
import Spinner from "@/components/ui/Spinner";
import { diversifyProducts } from "@/lib/productVariation";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function getProducts(category?: string): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const url = category
      ? `${baseUrl}/api/products?category=${category}`
      : `${baseUrl}/api/products`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getCategories(): Promise<Category[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/categories`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

interface ProductsPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const { category } = await searchParams;
  const [rawProducts, categories] = await Promise.all([getProducts(category), getCategories()]);
  const products = diversifyProducts(rawProducts, {
    granularity: category ? "fine" : "broad",
    windowSize: 4,
  });
  const activeCategory = categories.find(c => c.slug === category);

  return (
    <main className="bg-white min-h-screen">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 py-4 sm:py-6">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-[#767676] mb-4 sm:mb-6">
          <Link href="/" className="hover:text-[#222222] transition-colors">Hem</Link>
          <span>/</span>
          <span className="text-[#222222]">{activeCategory?.name ?? "Alla produkter"}</span>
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
            Alla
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
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-6 md:gap-8">

          {/* ── Desktop Sidebar ───────────────────────────────────── */}
          <aside className="hidden md:block w-52 shrink-0 border-r border-[#f0f0f0] pr-5">
            <div className="pb-4">
              <h2 className="text-xs font-bold text-[#222222] uppercase tracking-wider mb-3 pb-2 border-b border-[#ebebeb]">
                Kategorier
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
                    <span>Alla produkter</span>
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
                      <span>{cat.name}</span>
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
                {activeCategory?.name ?? "Alla produkter"}
              </h1>
              <span className="text-xs text-[#767676]">
                {products.length} produkt{products.length !== 1 ? "er" : ""}
              </span>
            </div>

            <Suspense
              fallback={
                <div className="flex justify-center py-20">
                  <Spinner size="lg" />
                </div>
              }
            >
              <ProductGrid products={products} />
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}
