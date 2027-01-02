import { NextResponse } from "next/server";
import { getCategoriesServer, getProductsServer } from "@/lib/catalog";
import { buildCategoryThumbnailsPayload } from "@/lib/mobileCategoryTree";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 2 * 60 * 1000;
const STALE_TTL_MS = 15 * 60 * 1000;

type ThumbnailsPayload = ReturnType<typeof buildCategoryThumbnailsPayload>;

const globalForThumbnails = globalThis as typeof globalThis & {
  __categoryThumbnailsCache?: {
    payload: ThumbnailsPayload;
    expiresAt: number;
    staleUntil: number;
  };
  __categoryThumbnailsInFlight?: Promise<ThumbnailsPayload> | null;
};

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
};

async function computeCategoryThumbnails(): Promise<ThumbnailsPayload> {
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

  return buildCategoryThumbnailsPayload(allProducts, extraSlugs, dbImageBySlug);
}

export async function GET() {
  try {
    const now = Date.now();
    const cached = globalForThumbnails.__categoryThumbnailsCache;
    if (cached && cached.expiresAt > now) {
      return NextResponse.json(cached.payload, { headers: CACHE_HEADERS });
    }

    if (globalForThumbnails.__categoryThumbnailsInFlight) {
      const payload =
        cached && cached.staleUntil > now
          ? cached.payload
          : await globalForThumbnails.__categoryThumbnailsInFlight;
      return NextResponse.json(payload, { headers: CACHE_HEADERS });
    }

    const promise = (async () => {
      try {
        const payload = await computeCategoryThumbnails();
        const doneAt = Date.now();
        globalForThumbnails.__categoryThumbnailsCache = {
          payload,
          expiresAt: doneAt + CACHE_TTL_MS,
          staleUntil: doneAt + STALE_TTL_MS,
        };
        return payload;
      } finally {
        globalForThumbnails.__categoryThumbnailsInFlight = null;
      }
    })();

    globalForThumbnails.__categoryThumbnailsInFlight = promise;
    if (cached && cached.staleUntil > now) {
      promise.catch(() => {});
      return NextResponse.json(cached.payload, { headers: CACHE_HEADERS });
    }

    const payload = await promise;
    return NextResponse.json(payload, { headers: CACHE_HEADERS });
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
