import Hero from "@/components/home/Hero";
import CategoryGrid from "@/components/home/CategoryGrid";
import GoodPrice from "@/components/home/GoodPrice";
import Trends from "@/components/home/Trends";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import ScrollReveal from "@/components/ui/animations/ScrollReveal";
import { diversifyProducts } from "@/lib/productVariation";
import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { toCompactProductCard } from "@/lib/productProjection";

export const dynamic = "force-dynamic";

const INITIAL_HOME_PRODUCTS_BATCH = 40;

export default async function HomePage() {
  // Hämta katalogen EN gång (tidigare 2 separata fulla frågor mot DB + Doxa)
  const [allAvailableProducts, categories] = await Promise.all([
    getProductsServer().catch(() => []),
    getCategoriesServer().catch(() => []),
  ]);

  const rawFeaturedProducts = allAvailableProducts.filter(
    (p) => p.is_featured === 1
  );
  const featuredPool =
    rawFeaturedProducts.length > 0 ? rawFeaturedProducts : allAvailableProducts;

  const rawGoodPriceProducts = featuredPool
    .filter((p) => p.compare_price !== null && p.compare_price > p.price)
    .slice(0, 12);

  // Variera och blanda produkter över kategorier vid varje siduppdatering
  // och undvik upprepningar mellan sektionerna (Hero, Trends, Good Price, Populära produkter)
  const heroProducts = diversifyProducts(featuredPool, {
    granularity: "broad",
    windowSize: 6,
  })
    .slice(0, 7)
    .map((p) => toCompactProductCard(p));
  const usedIds = new Set(heroProducts.map((p) => p.id));

  const trendProducts = diversifyProducts(featuredPool, {
    granularity: "broad",
    windowSize: 5,
    excludeIds: usedIds,
  })
    .slice(0, 6)
    .map((p) => toCompactProductCard(p));
  for (const p of trendProducts) usedIds.add(p.id);

  const affordablePool = featuredPool
    .filter((p) => p.price > 0 && !usedIds.has(p.id))
    .sort((a, b) => a.price - b.price)
    .slice(0, 200);
  const goodPriceSource =
    rawGoodPriceProducts.length > 0 ? rawGoodPriceProducts : affordablePool;
  const goodPriceProducts = diversifyProducts(goodPriceSource, {
    granularity: "broad",
    windowSize: 5,
    excludeIds: usedIds,
  })
    .slice(0, 6)
    .map((p) => toCompactProductCard(p));
  for (const p of goodPriceProducts) usedIds.add(p.id);

  // Skicka endast första 40 kompakta produkter i initial HTML (minskar payload >95 %)
  // samt exakt dynamiskt totalantal från databasen; fler laddas vid klick på "Visa mer".
  const primaryHomeProducts = diversifyProducts(allAvailableProducts, {
    granularity: "broad",
    windowSize: 4,
    excludeIds: usedIds,
  });
  const totalProductCount = allAvailableProducts.length;
  const initialHomeProducts = primaryHomeProducts
    .slice(0, INITIAL_HOME_PRODUCTS_BATCH)
    .map((p) => toCompactProductCard(p));

  return (
    <main>
      <Hero products={heroProducts} />
      <ScrollReveal>
        <CategoryGrid categories={categories} products={allAvailableProducts} />
      </ScrollReveal>
      <ScrollReveal delayMs={60}>
        <section className="bg-[#f6f6f6] pt-3 sm:pt-6 pb-2 sm:pb-4">
          <div className="max-w-[1440px] mx-auto px-2 sm:px-6 lg:px-10 grid grid-cols-2 gap-2 sm:gap-4 items-stretch">
            <GoodPrice products={goodPriceProducts} />
            <Trends products={trendProducts} />
          </div>
        </section>
      </ScrollReveal>
      <ScrollReveal delayMs={90}>
        <FeaturedProducts
          products={initialHomeProducts}
          totalCount={totalProductCount}
        />
      </ScrollReveal>
    </main>
  );
}
