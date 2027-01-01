import { NextResponse } from "next/server";
import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { buildCategoryThumbnailsPayload } from "@/lib/mobileCategoryTree";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 2 * 60 * 1000;
let cachedResponse: {
  payload: ReturnType<typeof buildCategoryThumbnailsPayload>;
  expiresAt: number;
} | null = null;

export async function GET() {
  try {
    if (cachedResponse && cachedResponse.expiresAt > Date.now()) {
      return NextResponse.json(cachedResponse.payload, {
        headers: {
          "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
        },
      });
    }

    const [categories, allProducts] = await Promise.all([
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

    const payload = buildCategoryThumbnailsPayload(
      allProducts,
      extraSlugs,
      dbImageBySlug
    );

    cachedResponse = {
      payload,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("Error building category thumbnails:", error);
    return NextResponse.json(
      {
        main: {},
        sub: {},
        promo: { newIn: [], featured: [], sale: [] },
        highlights: {},
      },
      { status: 200 }
    );
  }
}
