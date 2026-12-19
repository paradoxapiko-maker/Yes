import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { Category } from "@/types";

export async function GET() {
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

    return NextResponse.json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta kategorier" },
      { status: 500 }
    );
  }
}
