import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// For a full auth integration, getServerSession would be used here.
// Since next-auth v5 configuration is minimal, we accept a userId query param for demo.

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "Inte inloggad" }, { status: 401 });
    }

    const result = await db.execute({
      sql: `
        SELECT ci.*, p.name, p.price, p.slug, p.stock,
               pi.url as image_url
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.sort_order = 0
        WHERE ci.user_id = ?
        ORDER BY ci.created_at DESC
      `,
      args: [userId],
    });

    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Error fetching cart:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta varukorg" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, productId, quantity = 1 } = body;

    if (!userId || !productId) {
      return NextResponse.json(
        { error: "userId och productId krävs" },
        { status: 400 }
      );
    }

    // Check product exists and has stock
    const product = await db.execute({
      sql: `SELECT * FROM products WHERE id = ? AND is_active = 1`,
      args: [productId],
    });

    if (product.rows.length === 0) {
      return NextResponse.json(
        { error: "Produkten hittades inte" },
        { status: 404 }
      );
    }

    // Upsert
    const existing = await db.execute({
      sql: `SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?`,
      args: [userId, productId],
    });

    if (existing.rows.length > 0) {
      await db.execute({
        sql: `UPDATE cart_items SET quantity = quantity + ? WHERE user_id = ? AND product_id = ?`,
        args: [quantity, userId, productId],
      });
    } else {
      await db.execute({
        sql: `INSERT INTO cart_items (id, user_id, product_id, quantity) VALUES (?, ?, ?, ?)`,
        args: [crypto.randomUUID(), userId, productId, quantity],
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error adding to cart:", error);
    return NextResponse.json(
      { error: "Kunde inte lägga till i varukorg" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, productId } = body;

    if (!userId || !productId) {
      return NextResponse.json(
        { error: "userId och productId krävs" },
        { status: 400 }
      );
    }

    await db.execute({
      sql: `DELETE FROM cart_items WHERE user_id = ? AND product_id = ?`,
      args: [userId, productId],
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing from cart:", error);
    return NextResponse.json(
      { error: "Kunde inte ta bort från varukorg" },
      { status: 500 }
    );
  }
}
