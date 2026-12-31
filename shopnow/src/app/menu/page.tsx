import { db } from "@/lib/db";
import { getDoxaProducts } from "@/lib/doxa";
import {
  HIDDEN_TEST_PRODUCT_SLUGS,
  hiddenSlugsSqlPlaceholders,
} from "@/lib/hiddenProducts";
import { diversifyProducts } from "@/lib/productVariation";
import {
  normalizeProductBrandName,
  normalizeProductDescription,
} from "@/lib/brandNormalization";
import MenuClient from "@/components/layout/MenuClient";
import type { Category, Product, ProductImage } from "@/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meny & Utvalda Produkter",
  description: "Shoppa utvalda produkter, nyheter och rea-erbjudanden",
};

async function getMenuData(): Promise<{
  categories: Category[];
  products: Product[];
}> {
  try {
    const [catResult, prodResult, doxaProducts] = await Promise.all([
      db.execute(
        `SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC`
      ),
      db.execute({
        sql: `SELECT * FROM products WHERE is_active = 1 AND parent_product_id IS NULL AND slug NOT IN (${hiddenSlugsSqlPlaceholders()}) ORDER BY created_at DESC`,
        args: [...HIDDEN_TEST_PRODUCT_SLUGS],
      }),
      getDoxaProducts({ includeAllVariants: false }),
    ]);

    const categories: Category[] = catResult.rows.map((row) => ({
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

    const productIds = prodResult.rows.map((r) => r.id as string);
    const imageMap: Record<string, ProductImage[]> = {};

    if (productIds.length > 0) {
      const placeholders = productIds.map(() => "?").join(",");
      const imgResult = await db.execute({
        sql: `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
        args: productIds,
      });
      for (const img of imgResult.rows) {
        const pid = img.product_id as string;
        if (!imageMap[pid]) imageMap[pid] = [];
        imageMap[pid].push({
          id: img.id as string,
          product_id: pid,
          url: img.url as string,
          alt: img.alt as string | null,
          sort_order: img.sort_order as number,
        });
      }
    }

    const products: Product[] = prodResult.rows.map((row) => ({
      id: row.id as string,
      name: normalizeProductBrandName(row.name as string),
      slug: row.slug as string,
      description: normalizeProductDescription(row.description as string | null),
      price: row.price as number,
      compare_price: row.compare_price as number | null,
      stock: row.stock as number,
      is_active: row.is_active as number,
      is_featured: row.is_featured as number,
      category_id: row.category_id as string,
      parent_product_id: row.parent_product_id as string | null,
      color: row.color as string | null,
      size: row.size as string | null,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      images: imageMap[row.id as string] || [],
    }));

    const seenSlugs = new Set(products.map((p) => p.slug));
    const mergedProducts = diversifyProducts(
      [...doxaProducts.filter((p) => !seenSlugs.has(p.slug)), ...products],
      { granularity: "broad", windowSize: 4 }
    );

    return { categories, products: mergedProducts };
  } catch (error) {
    console.error("Error loading menu data:", error);
    return { categories: [], products: [] };
  }
}

export default async function MenuPage() {
  const { categories, products } = await getMenuData();

  return (
    <main>
      <MenuClient categories={categories} products={products} />
    </main>
  );
}
