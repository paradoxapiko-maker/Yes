import SearchResultsClient from "@/components/search/SearchResultsClient";
import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { toCompactProductCard } from "@/lib/productProjection";
import { diversifyProducts } from "@/lib/productVariation";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  // Direkt server-läsning utan långsam HTTP-loopback till /api/products
  const [rawProducts, categories] = await Promise.all([
    getProductsServer().catch(() => []),
    getCategoriesServer().catch(() => []),
  ]);
  const allProducts = diversifyProducts(rawProducts, {
    granularity: "broad",
    windowSize: 4,
  }).map((p) => toCompactProductCard(p, { includeShortDescription: true }));

  return (
    <SearchResultsClient
      initialQuery={q || ""}
      allProducts={allProducts}
      categories={categories}
    />
  );
}
