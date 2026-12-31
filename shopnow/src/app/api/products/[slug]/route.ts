import { NextRequest, NextResponse } from "next/server";
import { getProductBySlugServer } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const product = await getProductBySlugServer(slug);

    if (!product) {
      return NextResponse.json(
        { error: "Produkten hittades inte" },
        { status: 404 }
      );
    }

    return NextResponse.json(product, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("Error fetching product:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta produkten" },
      { status: 500 }
    );
  }
}
