import { db } from "@/lib/db";
import { getDoxaProducts } from "@/lib/doxa";
import { diversifyProducts } from "@/lib/productVariation";
import HierarchicalCategoriesView from "@/components/layout/HierarchicalCategoriesView";
import type { Category } from "@/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kategorier - Shoppa efter kategori",
  description: "Utforska alla våra kategorier och hitta dina favoritprodukter",
};

async function getCategoriesData(): Promise<Category[]> {
  try {
    const result = await db.execute(
      `SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC`
    );

    const categories: Category[] = result.rows.map((row) => ({
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      description: row.description as string | null,
      image: row.image as string | null,
      icon: row.icon as string | null,
      is_active: row.is_active as number,
      sort_order: row.sort_order as number,
      created_at: row.created_at as string,
    }));

    return categories;
  } catch (error) {
    console.error("Error loading categories:", error);
    return [];
  }
}

export default async function KategorierPage() {
  const [categories, rawProducts] = await Promise.all([
    getCategoriesData(),
    getDoxaProducts({ includeAllVariants: false }),
  ]);
  const products = diversifyProducts(rawProducts, { granularity: "broad", windowSize: 4 });

  return (
    <main className="bg-white min-h-screen">
      <HierarchicalCategoriesView categories={categories} products={products} />
    </main>
  );
}
