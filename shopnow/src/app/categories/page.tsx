import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { diversifyProducts } from "@/lib/productVariation";
import { toCompactProductCard } from "@/lib/productProjection";
import { buildCategoryThumbnailsPayload } from "@/lib/mobileCategoryTree";
import HierarchicalCategoriesView from "@/components/layout/HierarchicalCategoriesView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kategorier - Shoppa efter stil",
  description: "Utforska alla produktkategorier och hitta din favoritstil",
};

export default async function CategoriesPage() {
  const [categories, rawProducts] = await Promise.all([
    getCategoriesServer().catch(() => []),
    getProductsServer().catch(() => []),
  ]);

  const dbImageBySlug: Record<string, string> = {};
  const extraSlugs: string[] = [];
  for (const c of categories) {
    extraSlugs.push(c.slug);
    if (c.image && !c.image.includes("picsum.photos")) {
      dbImageBySlug[c.slug] = c.image;
    }
  }
  const initialThumbnails = buildCategoryThumbnailsPayload(
    rawProducts,
    extraSlugs,
    dbImageBySlug
  );

  const products = diversifyProducts(rawProducts, {
    granularity: "broad",
    windowSize: 4,
  })
    .slice(0, 320)
    .map((p) => toCompactProductCard(p));

  return (
    <main className="bg-white min-h-screen">
      <HierarchicalCategoriesView
        categories={categories}
        products={products}
        initialThumbnails={initialThumbnails}
      />
    </main>
  );
}
