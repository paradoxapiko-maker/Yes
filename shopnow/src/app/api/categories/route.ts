import { NextResponse } from "next/server";
import { getCategoriesServer } from "@/lib/catalog";

export async function GET() {
  try {
    const categories = await getCategoriesServer();
    return NextResponse.json(categories, {
      headers: {
        "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta kategorier" },
      { status: 500 }
    );
  }
}
