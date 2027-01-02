import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { Review } from "@/types";

// GET /api/reviews?product_id=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("product_id");

    if (!productId) {
      return NextResponse.json(
        { error: "product_id är obligatorisk" },
        { status: 400 }
      );
    }

    // Fetch reviews with user info and all associated images in a single batch
    // round-trip instead of running an N+1 query per review.
    const [result, imgResult] = await db.batch(
      [
        {
          sql: `
            SELECT r.*, u.name as user_name, u.email as user_email
            FROM reviews r
            LEFT JOIN users u ON r.user_id = u.id
            WHERE r.product_id = ?
            ORDER BY r.created_at DESC
          `,
          args: [productId],
        },
        {
          sql: `
            SELECT ri.*
            FROM review_images ri
            INNER JOIN reviews r ON ri.review_id = r.id
            WHERE r.product_id = ?
          `,
          args: [productId],
        },
      ],
      "read"
    );

    const imagesByReviewId = new Map<string, Record<string, unknown>[]>();
    for (const imgRow of imgResult.rows) {
      const reviewId = String(imgRow.review_id);
      const list = imagesByReviewId.get(reviewId);
      if (list) {
        list.push(imgRow as Record<string, unknown>);
      } else {
        imagesByReviewId.set(reviewId, [imgRow as Record<string, unknown>]);
      }
    }

    const reviews: Review[] = result.rows.map((row) => {
      const id = row.id as string;
      return {
        id,
        product_id: row.product_id as string,
        user_id: row.user_id as string,
        rating: row.rating as number,
        title: row.title as string | null,
        comment: row.comment as string | null,
        verified_purchase: row.verified_purchase as number,
        helpful_count: row.helpful_count as number,
        created_at: row.created_at as string,
        updated_at: row.updated_at as string,
        user: {
          id: row.user_id as string,
          name: row.user_name as string | null,
          email: row.user_email as string,
        },
        images: (imagesByReviewId.get(id) ?? []).map((img) => ({
          id: img.id as string,
          review_id: img.review_id as string,
          url: img.url as string,
          created_at: img.created_at as string,
        })),
      };
    });

    return NextResponse.json(reviews, {
      headers: {
        "Cache-Control":
          "public, max-age=30, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta recensioner" },
      { status: 500 }
    );
  }
}

// POST /api/reviews
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { product_id, user_id, rating, title, comment, verified_purchase } = body;

    // Validation
    if (!product_id || !user_id || !rating) {
      return NextResponse.json(
        { error: "product_id, user_id och rating är obligatoriska" },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating måste vara mellan 1 och 5" },
        { status: 400 }
      );
    }

    const reviewId = crypto.randomUUID();

    await db.execute({
      sql: `
        INSERT INTO reviews (id, product_id, user_id, rating, title, comment, verified_purchase)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        reviewId,
        product_id,
        user_id,
        rating,
        title || null,
        comment || null,
        verified_purchase || 0,
      ],
    });

    // Fetch the created review with user info
    const result = await db.execute({
      sql: `
        SELECT r.*, u.name as user_name, u.email as user_email
        FROM reviews r
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.id = ?
      `,
      args: [reviewId],
    });

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "Kunde inte skapa recension" },
        { status: 500 }
      );
    }

    const row = result.rows[0];
    const review: Review = {
      id: row.id as string,
      product_id: row.product_id as string,
      user_id: row.user_id as string,
      rating: row.rating as number,
      title: row.title as string | null,
      comment: row.comment as string | null,
      verified_purchase: row.verified_purchase as number,
      helpful_count: row.helpful_count as number,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      user: {
        id: row.user_id as string,
        name: row.user_name as string | null,
        email: row.user_email as string,
      },
      images: [],
    };

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("Error creating review:", error);
    return NextResponse.json(
      { error: "Kunde inte skapa recension" },
      { status: 500 }
    );
  }
}
