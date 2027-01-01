import { NextRequest, NextResponse } from "next/server";
import { getProductsServer } from "@/lib/catalog";
import { toCompactProductCard } from "@/lib/productProjection";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const subCategorySlug = searchParams.get("sub");
    const featured = searchParams.get("featured") === "true";
    const sale = searchParams.get("sale") === "true";
    const sort = searchParams.get("sort");
    const searchQuery = searchParams.get("q");
    const limitParam = searchParams.get("limit");
    const offsetParam = searchParams.get("offset");
    const compact = searchParams.get("compact") === "1";

    const parsedLimit = limitParam ? parseInt(limitParam, 10) : null;
    const validLimit =
      parsedLimit !== null && Number.isFinite(parsedLimit) && parsedLimit > 0
        ? parsedLimit
        : null;
    const parsedOffset = offsetParam ? parseInt(offsetParam, 10) : 0;
    const validOffset =
      Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0;

    const allProducts = await getProductsServer({
      categorySlug,
      subCategorySlug,
      featured,
      sale,
      sort,
      searchQuery,
      limit: null,
    });

    const totalCount = allProducts.length;
    const sliced = validLimit
      ? allProducts.slice(validOffset, validOffset + validLimit)
      : validOffset > 0
        ? allProducts.slice(validOffset)
        : allProducts;

    const payload = compact
      ? sliced.map((p) => toCompactProductCard(p))
      : sliced;

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control":
          "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
        "X-Total-Count": String(totalCount),
      },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta produkter" },
      { status: 500 }
    );
  }
}
