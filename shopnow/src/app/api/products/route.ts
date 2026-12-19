import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDoxaProducts } from "@/lib/doxa";
import {
  HIDDEN_TEST_PRODUCT_SLUGS,
  hiddenSlugsSqlPlaceholders,
} from "@/lib/hiddenProducts";
import type { Product, ProductImage, Category } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const featured = searchParams.get("featured");
    const sale = searchParams.get("sale");
    const sort = searchParams.get("sort");
    const limit = searchParams.get("limit");

    let sql = `
      SELECT p.*, c.id as cat_id, c.name as cat_name, c.slug as cat_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1 AND p.parent_product_id IS NULL
        AND p.slug NOT IN (${hiddenSlugsSqlPlaceholders()})
    `;
    const args: (string | number)[] = [...HIDDEN_TEST_PRODUCT_SLUGS];

    if (categorySlug) {
      sql += ` AND c.slug = ?`;
      args.push(categorySlug);
    }

    if (featured === "true") {
      sql += ` AND p.is_featured = 1`;
    }

    if (sale === "true") {
      sql += ` AND p.compare_price IS NOT NULL AND p.compare_price > p.price`;
    }

    // Sorting
    if (sort === "new") {
      sql += ` ORDER BY p.created_at DESC`;
    } else {
      sql += ` ORDER BY p.created_at DESC`;
    }

    const parsedLimit = limit ? parseInt(limit, 10) : null;

    // Limit
    if (parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0) {
      sql += ` LIMIT ?`;
      args.push(parsedLimit);
    }

    const [result, doxaProducts] = await Promise.all([
      db.execute({ sql, args }),
      getDoxaProducts({
        categorySlug,
        featured: featured === "true",
        sale: sale === "true",
        includeAllVariants: false,
      }),
    ]);

    const productIds = result.rows.map((r) => r.id as string);
    let imageMap: Record<string, ProductImage[]> = {};

    if (productIds.length > 0) {
      const placeholders = productIds.map(() => "?").join(",");
      const imgResult = await db.execute({
        sql: `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
        args: productIds,
      });
      for (const img of imgResult.rows) {
        const pid = img.product_id as string;
        if (!imageMap[pid]) imageMap[pid] = [];
        imageMap[pid].push(img as unknown as ProductImage);
      }
    }

    const products: Product[] = result.rows.map((row) => ({
      id: row.id as string,
      sku: typeof row.sku === "string" && row.sku.trim() ? row.sku.trim() : null,
      name: row.name as string,
      slug: row.slug as string,
      description: row.description as string | null,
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
      category: row.cat_id
        ? ({
            id: row.cat_id as string,
            name: row.cat_name as string,
            slug: row.cat_slug as string,
            description: null,
            image: null,
            icon: null,
            is_active: 1,
            sort_order: 0,
            created_at: "",
          } as Category)
        : undefined,
    }));

    // Fetch variants for products that are parent products (no parent_product_id)
    const parentProducts = products.filter(p => !p.parent_product_id);
    const parentIds = parentProducts.map(p => p.id);

    if (parentIds.length > 0) {
      const placeholders = parentIds.map(() => "?").join(",");
      const variantsResult = await db.execute({
        sql: `
          SELECT p.*,
                 (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) as thumbnail
          FROM products p
          WHERE (p.id IN (${placeholders}) OR p.parent_product_id IN (${placeholders}))
            AND p.is_active = 1
          ORDER BY p.created_at ASC
        `,
        args: [...parentIds, ...parentIds],
      });

      // Group variants by parent
      const variantsByParent: Record<string, Product[]> = {};
      
      for (const v of variantsResult.rows) {
        const parentId = (v.parent_product_id as string) || (v.id as string);
        if (!variantsByParent[parentId]) {
          variantsByParent[parentId] = [];
        }
        
        const vImgResult = await db.execute({
          sql: `SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC LIMIT 1`,
          args: [v.id as string],
        });

        variantsByParent[parentId].push({
          id: v.id as string,
          name: v.name as string,
          slug: v.slug as string,
          description: v.description as string | null,
          price: v.price as number,
          compare_price: v.compare_price as number | null,
          stock: v.stock as number,
          is_active: v.is_active as number,
          is_featured: v.is_featured as number,
          category_id: v.category_id as string,
          parent_product_id: v.parent_product_id as string | null,
          color: v.color as string | null,
          size: v.size as string | null,
          created_at: v.created_at as string,
          updated_at: v.updated_at as string,
          images: vImgResult.rows as unknown as ProductImage[],
        });
      }

      // Attach variants to parent products
      for (const product of products) {
        if (!product.parent_product_id && variantsByParent[product.id]) {
          product.variants = variantsByParent[product.id].length > 1 
            ? variantsByParent[product.id] 
            : undefined;
        }
      }
    }

    const seenSlugs = new Set(products.map((p) => p.slug));
    const mergedProducts: Product[] = [
      ...products,
      ...doxaProducts.filter((p) => !seenSlugs.has(p.slug)),
    ];

    mergedProducts.sort((a, b) => b.created_at.localeCompare(a.created_at));

    const finalProducts =
      parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0
        ? mergedProducts.slice(0, parsedLimit)
        : mergedProducts;

    return NextResponse.json(finalProducts, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta produkter" },
      { status: 500 }
    );
  }
}
