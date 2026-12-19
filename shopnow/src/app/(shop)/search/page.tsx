import type { Category, Product } from "@/types";
import SearchResultsClient from "@/components/search/SearchResultsClient";
import { diversifyProducts } from "@/lib/productVariation";

export const dynamic = "force-dynamic";

async function fetchProducts(): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function fetchCategories(): Promise<Category[]> {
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

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const [rawProducts, categories] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
  ]);
  const allProducts = diversifyProducts(rawProducts, {
    granularity: "broad",
    windowSize: 4,
  });

  return (
    <SearchResultsClient
      initialQuery={q || ""}
      allProducts={allProducts}
      categories={categories}
    />
  );
}
