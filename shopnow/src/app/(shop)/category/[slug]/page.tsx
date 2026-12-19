import { notFound } from "next/navigation";
import type { Product, Category } from "@/types";
import CategoryPageClient from "@/components/category/CategoryPageClient";
import {
  circleDefToCategory,
  getCircleCategoryBySlug,
} from "@/lib/circleCategories";
import { diversifyProducts } from "@/lib/productVariation";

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

async function getProductsByCategory(slug: string): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products?category=${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [categories, rawProducts] = await Promise.all([
    getCategories(),
    getProductsByCategory(slug),
  ]);
  const circleDef = getCircleCategoryBySlug(slug);
  const category =
    categories.find((c) => c.slug === slug) ??
    (circleDef ? circleDefToCategory(circleDef) : null);
  if (!category) notFound();

  const products = diversifyProducts(rawProducts, {
    granularity: "fine",
    windowSize: 4,
  });

  return (
    <main className="bg-white min-h-screen">
      <CategoryPageClient
        category={category}
        categories={categories}
        products={products}
      />
    </main>
  );
}
