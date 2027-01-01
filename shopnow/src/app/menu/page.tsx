import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { diversifyProducts } from "@/lib/productVariation";
import { toCompactProductCard } from "@/lib/productProjection";
import MenuClient from "@/components/layout/MenuClient";

export const revalidate = 180;

export const metadata = {
  title: "Meny & Utvalda Produkter",
  description: "Shoppa utvalda produkter, nyheter och rea-erbjudanden",
};

const MENU_INITIAL_PRODUCTS_LIMIT = 120;

export default async function MenuPage() {
  const [categories, rawProducts] = await Promise.all([
    getCategoriesServer().catch(() => []),
    getProductsServer().catch(() => []),
  ]);

  const products = diversifyProducts(rawProducts, {
    granularity: "broad",
    windowSize: 4,
  })
    .slice(0, MENU_INITIAL_PRODUCTS_LIMIT)
    .map((p) => toCompactProductCard(p));

  return (
    <main>
      <MenuClient categories={categories} products={products} />
    </main>
  );
}
