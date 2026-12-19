import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDoxaProductBySlug } from "@/lib/doxa";
import { isHiddenTestProductSlug } from "@/lib/hiddenProducts";
import type { Product, ProductImage, Category } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    if (isHiddenTestProductSlug(slug)) {
      return NextResponse.json(
        { error: "Produkten hittades inte" },
        { status: 404 }
      );
    }

    const result = await db.execute({
      sql: `
        SELECT p.*, c.id as cat_id, c.name as cat_name, c.slug as cat_slug,
               c.description as cat_description, c.image as cat_image
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.slug = ? AND p.is_active = 1
        LIMIT 1
      `,
      args: [slug],
    });

    if (result.rows.length === 0) {
      const doxaProduct = await getDoxaProductBySlug(slug);
      if (doxaProduct) {
        return NextResponse.json(doxaProduct, {
          headers: { "Cache-Control": "no-store" },
        });
      }

      return NextResponse.json(
        { error: "Produkten hittades inte" },
        { status: 404 }
      );
    }

    const row = result.rows[0];

    const imgResult = await db.execute({
      sql: `SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC`,
      args: [row.id as string],
    });

    // Determine the parent product ID - if this product has a parent, use it; otherwise use its own ID
    const parentId = row.parent_product_id || row.id;

    // Fetch all variants (including the current product if it's a parent or standalone)
    const variantsResult = await db.execute({
      sql: `
        SELECT p.*, 
               (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) as thumbnail
        FROM products p
        WHERE (p.id = ? OR p.parent_product_id = ?) AND p.is_active = 1
        ORDER BY p.created_at ASC
      `,
      args: [parentId, parentId],
    });

    const variants: Product[] = [];
    for (const v of variantsResult.rows) {
      const vImgResult = await db.execute({
        sql: `SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC`,
        args: [v.id as string],
      });

      variants.push({
        id: v.id as string,
        sku: typeof v.sku === "string" && v.sku.trim() ? v.sku.trim() : null,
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

    const product: Product = {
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
      images: imgResult.rows as unknown as ProductImage[],
      variants: variants.length > 1 ? variants : undefined,
      category: row.cat_id
        ? ({
            id: row.cat_id as string,
            name: row.cat_name as string,
            slug: row.cat_slug as string,
            description: row.cat_description as string | null,
            image: row.cat_image as string | null,
            icon: null,
            is_active: 1,
            sort_order: 0,
            created_at: "",
          } as Category)
        : undefined,
    };

    return NextResponse.json(product, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error fetching product:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta produkten" },
      { status: 500 }
    );
  }
}
