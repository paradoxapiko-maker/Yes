import Hero from "@/components/home/Hero";
import CategoryGrid from "@/components/home/CategoryGrid";
import GoodPrice from "@/components/home/GoodPrice";
import Trends from "@/components/home/Trends";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import { diversifyProducts } from "@/lib/productVariation";
import type { Category, Product } from "@/types";

export const dynamic = "force-dynamic";

async function getCategories(): Promise<Category[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/categories`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products?featured=true`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getGoodPriceProducts(): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products?sale=true&limit=12`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getTrendProducts(): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products?sort=new&limit=12`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [rawFeaturedProducts, rawGoodPriceProducts, rawTrendProducts, categories] =
    await Promise.all([
      getFeaturedProducts(),
      getGoodPriceProducts(),
      getTrendProducts(),
      getCategories(),
    ]);

  // Variera och blanda produkter över kategorier vid varje siduppdatering
  // och undvik upprepningar mellan sektionerna (Hero, Trends, Good Price, Populära produkter)
  const heroProducts = diversifyProducts(rawFeaturedProducts, {
    granularity: "broad",
    windowSize: 6,
  }).slice(0, 7);
  const usedIds = new Set(heroProducts.map((p) => p.id));

  const trendPool =
    rawFeaturedProducts.length > 12 ? rawFeaturedProducts : rawTrendProducts;
  const trendProducts = diversifyProducts(trendPool, {
    granularity: "broad",
    windowSize: 5,
    excludeIds: usedIds,
  }).slice(0, 6);
  for (const p of trendProducts) usedIds.add(p.id);

  const affordablePool = rawFeaturedProducts
    .filter((p) => p.price > 0 && !usedIds.has(p.id))
    .sort((a, b) => a.price - b.price)
    .slice(0, 200);
  const goodPriceSource =
    rawGoodPriceProducts.length > 0 ? rawGoodPriceProducts : affordablePool;
  const goodPriceProducts = diversifyProducts(goodPriceSource, {
    granularity: "broad",
    windowSize: 5,
    excludeIds: usedIds,
  }).slice(0, 6);
  for (const p of goodPriceProducts) usedIds.add(p.id);

  const featuredProducts = diversifyProducts(rawFeaturedProducts, {
    granularity: "broad",
    windowSize: 4,
    excludeIds: usedIds,
  });

  return (
    <main>
      <Hero products={heroProducts} />
      <CategoryGrid categories={categories} products={rawFeaturedProducts} />
      <section className="bg-[#f6f6f6] pt-3 sm:pt-6 pb-2 sm:pb-4">
        <div className="max-w-[1440px] mx-auto px-2 sm:px-6 lg:px-10 grid grid-cols-2 gap-2 sm:gap-4 items-stretch">
          <GoodPrice products={goodPriceProducts} />
          <Trends products={trendProducts} />
        </div>
      </section>
      <FeaturedProducts products={featuredProducts} />
    </main>
  );
}
