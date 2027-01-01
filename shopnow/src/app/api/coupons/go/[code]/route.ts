import { NextRequest, NextResponse } from "next/server";
import { getCouponByCode } from "@/lib/coupons";
import { getAppUrl } from "@/lib/email";

export const dynamic = "force-dynamic";

function resolveSafeRedirectTarget(
  rawTarget: string | null | undefined,
  appUrl: string
): URL {
  const base = new URL(appUrl);
  if (!rawTarget) return new URL("/products?sale=true", base);
  const trimmed = rawTarget.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return new URL(trimmed, base);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.origin === base.origin) {
      return parsed;
    }
  } catch {
    // Ogiltig URL faller tillbaka till erbjudandesidan
  }
  return new URL("/products?sale=true", base);
}

/**
 * Smart direktlänk för kupongbilder i e-postutskick (/api/coupons/go/[code]).
 * Hämtar alltid kupongens senaste målsida från databasen (synkad från Doxa/API/XML)
 * och skickar kunden vidare med ?coupon=KOD så kupongen aktiveras automatiskt.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code: rawCodeParam } = await context.params;
  const code = decodeURIComponent(rawCodeParam || "")
    .trim()
    .toUpperCase();
  const appUrl = getAppUrl();
  const fallbackTo = request.nextUrl.searchParams.get("to");

  const coupon = code ? await getCouponByCode(code).catch(() => null) : null;

  let rawTarget =
    coupon?.offer_url ||
    (coupon?.category_slug
      ? `/products?category=${encodeURIComponent(coupon.category_slug)}`
      : null) ||
    fallbackTo ||
    "/products?sale=true";

  if (fallbackTo === "cart") {
    rawTarget = "/cart";
  } else if (fallbackTo === "checkout") {
    rawTarget = "/checkout";
  }

  const destination = resolveSafeRedirectTarget(rawTarget, appUrl);

  const isExpiredOrInactive = Boolean(
    coupon &&
      (coupon.is_active !== 1 ||
        coupon.used_count >= coupon.max_uses ||
        (Number.isFinite(Date.parse(coupon.expires_at)) &&
          Date.now() > Date.parse(coupon.expires_at)))
  );

  if (code && !isExpiredOrInactive) {
    destination.searchParams.set("coupon", code);
  } else if (code && isExpiredOrInactive) {
    destination.searchParams.set("coupon_expired", code);
  }

  const response = NextResponse.redirect(destination, 302);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
