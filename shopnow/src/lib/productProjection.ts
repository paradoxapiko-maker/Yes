import type { Product } from "@/types";

/**
 * Strips heavy non-card fields (long descriptions, extra variant trees, unused
 * category metadata) so RSC payloads and list API responses stay ~80% smaller
 * while preserving every field required by ProductCard, FeaturedProductCard,
 * CategoryPageClient, SearchResultsClient, and swatch previews.
 */
export function toCompactProductCard(
  product: Product,
  options: { includeShortDescription?: boolean } = {}
): Product {
  const shortDesc =
    options.includeShortDescription && product.description
      ? product.description.slice(0, 160)
      : null;

  const compactImages = product.images?.slice(0, 2).map((img) => ({
    id: img.id,
    product_id: img.product_id,
    url: img.url,
    alt: img.alt,
    sort_order: img.sort_order,
  }));

  const compactVariants =
    product.variants && product.variants.length > 1
      ? product.variants.slice(0, 4).map((v) => ({
          id: v.id,
          name: v.name,
          slug: v.slug,
          description: null,
          price: v.price,
          compare_price: v.compare_price,
          stock: v.stock,
          is_active: v.is_active,
          is_featured: v.is_featured,
          category_id: v.category_id,
          parent_product_id: v.parent_product_id,
          color: v.color,
          size: v.size,
          created_at: "",
          updated_at: "",
          images: v.images?.slice(0, 1),
        }))
      : undefined;

  return {
    id: product.id,
    sku: product.sku ?? null,
    name: product.name,
    slug: product.slug,
    description: shortDesc,
    price: product.price,
    compare_price: product.compare_price,
    stock: product.stock,
    is_active: product.is_active,
    is_featured: product.is_featured,
    category_id: product.category_id,
    parent_product_id: product.parent_product_id,
    color: product.color,
    size: product.size,
    created_at: product.created_at,
    updated_at: "",
    images: compactImages,
    category: product.category
      ? {
          id: product.category.id,
          name: product.category.name,
          slug: product.category.slug,
          description: null,
          image: null,
          icon: null,
          is_active: 1,
          sort_order: product.category.sort_order,
          created_at: "",
        }
      : undefined,
    variants: compactVariants,
  };
}
