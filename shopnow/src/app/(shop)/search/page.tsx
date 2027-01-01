import SearchResultsClient from "@/components/search/SearchResultsClient";
import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { toCompactProductCard } from "@/lib/productProjection";
import { diversifyProducts } from "@/lib/productVariation";

export const revalidate = 120;

const MAX_INITIAL_SEARCH_RESULTS = 240;

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const trimmedQuery = q?.trim() || "";

  // Filter on the server so /search never serializes all ~2,400 products into HTML
  const [matchedProducts, categories] = await Promise.all([
    trimmedQuery
      ? getProductsServer({ searchQuery: trimmedQuery }).catch(() => [])
      : Promise.resolve([]),
    getCategoriesServer().catch(() => []),
  ]);

  const initialProducts = diversifyProducts(matchedProducts, {
    granularity: "broad",
    windowSize: 4,
  })
    .slice(0, MAX_INITIAL_SEARCH_RESULTS)
    .map((p) => toCompactProductCard(p, { includeShortDescription: true }));

  return (
    <SearchResultsClient
      initialQuery={trimmedQuery}
      allProducts={initialProducts}
      categories={categories}
    />
  );
}
