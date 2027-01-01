import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  acknowledgePostConfirmationOffersShown,
  CONFIRMATION_HANDOFF_COOKIE,
  CONFIRMATION_READY_COOKIE,
  getPostConfirmationOffersBundle,
} from "@/lib/registrationConfirmation";
import type { SelectedEmailProduct } from "@/lib/emailRecommendations";

export const dynamic = "force-dynamic";

function isSecureRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  if (forwardedProto) return forwardedProto === "https";
  return request.nextUrl.protocol === "https:";
}

function clearHandoffCookies(
  response: NextResponse,
  request: NextRequest
): void {
  const secure = isSecureRequest(request);
  response.cookies.set(CONFIRMATION_HANDOFF_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(CONFIRMATION_READY_COOKIE, "", {
    httpOnly: false,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}

/**
 * Hämtar kundens aktuella, giltiga och tidigare ej visade rabattkuponger samt
 * varierande produktrekommendationer direkt efter registreringsbekräftelsen.
 */
export async function GET(request: NextRequest) {
  try {
    const queryToken = request.nextUrl.searchParams.get("token")?.trim() || "";
    const cookieStore = await cookies();
    const cookieToken =
      cookieStore.get(CONFIRMATION_HANDOFF_COOKIE)?.value?.trim() || "";
    const token = queryToken || cookieToken;

    if (!token) {
      const empty = NextResponse.json({
        shouldShow: false,
        coupons: [],
        products: [],
      });
      empty.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      clearHandoffCookies(empty, request);
      return empty;
    }

    const bundle = await getPostConfirmationOffersBundle({ token });
    const response = NextResponse.json(bundle);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");

    if (!bundle.shouldShow) {
      clearHandoffCookies(response, request);
    }

    return response;
  } catch (error) {
    console.error("GET /api/coupons/confirmation-offers error:", error);
    const res = NextResponse.json(
      { shouldShow: false, coupons: [], products: [] },
      { status: 500 }
    );
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return res;
  }
}

/**
 * Bekräftar att erbjudandena har visats på webbplatsen så samma rabattkuponger
 * inte visas upprepade gånger vid omladdning eller återbesök, och loggar visade
 * produktrekommendationer för fortsatt variation.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const cookieStore = await cookies();
    const token =
      (typeof body?.token === "string" ? body.token.trim() : "") ||
      cookieStore.get(CONFIRMATION_HANDOFF_COOKIE)?.value?.trim() ||
      "";

    if (!token) {
      const res = NextResponse.json({ success: false, acknowledged: false });
      res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      clearHandoffCookies(res, request);
      return res;
    }

    const shownOffers = Array.isArray(body?.shownOffers)
      ? body.shownOffers
          .filter(
            (o: unknown): o is Record<string, unknown> =>
              Boolean(o) && typeof o === "object"
          )
          .map((o: Record<string, unknown>) => ({
            offerKey: String(o.offerKey ?? "").trim(),
            couponCode:
              typeof o.couponCode === "string" && o.couponCode.trim()
                ? o.couponCode.trim().toUpperCase()
                : null,
            discountPercent: Number(o.discountPercent ?? 15) || 15,
          }))
          .filter((o: { offerKey: string }) => Boolean(o.offerKey))
      : [];

    const shownProducts: SelectedEmailProduct[] = Array.isArray(
      body?.shownProducts
    )
      ? body.shownProducts
          .filter(
            (p: unknown): p is Record<string, unknown> =>
              Boolean(p) && typeof p === "object"
          )
          .slice(0, 8)
          .map((p: Record<string, unknown>) => ({
            id: String(p.id ?? "").trim(),
            slug: String(p.slug ?? "").trim(),
            name: String(p.name ?? "").trim(),
            price: Number(p.price ?? 0) || 0,
            compare_price:
              typeof p.compare_price === "number" ? p.compare_price : null,
            imageUrl: typeof p.imageUrl === "string" ? p.imageUrl : null,
            categoryName:
              typeof p.categoryName === "string" ? p.categoryName : null,
            isDiscounted: Boolean(p.isDiscounted),
            discountPercent:
              typeof p.discountPercent === "number" ? p.discountPercent : null,
            badgeLabel:
              typeof p.badgeLabel === "string" ? p.badgeLabel : null,
          }))
          .filter((p: SelectedEmailProduct) => Boolean(p.id && p.slug))
      : [];

    const ack = await acknowledgePostConfirmationOffersShown({
      token,
      shownOffers,
      shownProducts,
    });

    const response = NextResponse.json({
      success: true,
      acknowledged: ack.acknowledged,
    });
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    clearHandoffCookies(response, request);
    return response;
  } catch (error) {
    console.error("POST /api/coupons/confirmation-offers error:", error);
    const res = NextResponse.json(
      { success: false, acknowledged: false },
      { status: 500 }
    );
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    clearHandoffCookies(res, request);
    return res;
  }
}
