import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  COUPON_TIERS,
  createDiscountCoupon,
  markCustomerCouponDispatchSent,
  normalizeToCouponTier,
  reserveCustomerCouponDispatch,
  type CouponVisualTheme,
} from "@/lib/coupons";
import { CREATED_COUPON_OFFERS } from "@/lib/couponOffers";
import {
  CONFIRMATION_HANDOFF_COOKIE,
  getRegistrationConfirmationToken,
} from "@/lib/registrationConfirmation";

export const dynamic = "force-dynamic";

const ALLOWED_THEMES = new Set<CouponVisualTheme>([
  "candlelight",
  "coral_flash",
  "noir_vip",
  "crimson_drop",
  "emerald_fresh",
  "amber_aurora",
]);

/**
 * Skapar och aktiverar en tidsbegränsad rabattkupong i den befintliga
 * `discount_coupons`-tabellen. När `offerKey` anges används serverns officiella
 * villkor och rabattprocent från `CREATED_COUPON_OFFERS`, och kupongen kopplas
 * till kunden med dubblettskydd så samma kupong inte skapas upprepade gånger.
 *
 * Viktigt: Returnerar enbart rabattprocenten och kupongmetadata —
 * exponerar inte något kr-belopp för presentation i gränssnittet.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const cookieStore = await cookies();

    let userId: string | null =
      cookieStore.get("shopnow_user_id")?.value?.trim() || null;
    let email: string | null =
      cookieStore.get("shopnow_customer_email")?.value?.trim().toLowerCase() ||
      null;

    const confirmToken =
      (typeof body?.confirmToken === "string"
        ? body.confirmToken.trim()
        : "") ||
      cookieStore.get(CONFIRMATION_HANDOFF_COOKIE)?.value?.trim() ||
      "";

    if (confirmToken && (!userId || !email)) {
      const tokenRecord = await getRegistrationConfirmationToken(
        confirmToken
      ).catch(() => null);
      if (tokenRecord) {
        userId = userId ?? tokenRecord.user_id;
        email = email ?? tokenRecord.email;
      }
    }

    const offerKey =
      typeof body?.offerKey === "string" && body.offerKey.trim()
        ? body.offerKey.trim()
        : null;
    const matchedOffer = offerKey
      ? CREATED_COUPON_OFFERS.find((o) => o.offerKey === offerKey) ?? null
      : null;

    const rawPercent = matchedOffer
      ? matchedOffer.percent
      : Number(body?.discountPercent ?? 20);
    const tierPercent = normalizeToCouponTier(rawPercent);
    const spec = COUPON_TIERS[tierPercent];

    const rawTheme = matchedOffer
      ? matchedOffer.visualTheme
      : typeof body?.visualTheme === "string"
        ? body.visualTheme
        : "";
    const visualTheme: CouponVisualTheme = ALLOWED_THEMES.has(
      rawTheme as CouponVisualTheme
    )
      ? (rawTheme as CouponVisualTheme)
      : tierPercent >= 70
        ? "amber_aurora"
        : tierPercent >= 45
          ? "crimson_drop"
          : tierPercent >= 25
            ? "coral_flash"
            : "noir_vip";

    const campaignLabel = matchedOffer
      ? matchedOffer.campaignLabel
      : typeof body?.campaignLabel === "string" && body.campaignLabel.trim()
        ? body.campaignLabel.trim().slice(0, 64)
        : `BLIXTERBJUDANDE · ${tierPercent} % RABATT`;

    const categorySlug = matchedOffer
      ? matchedOffer.categorySlug
      : typeof body?.categorySlug === "string" && body.categorySlug.trim()
        ? body.categorySlug.trim().slice(0, 48)
        : null;
    const categoryLabel = matchedOffer
      ? matchedOffer.categoryLabel
      : typeof body?.categoryLabel === "string" && body.categoryLabel.trim()
        ? body.categoryLabel.trim().slice(0, 48)
        : "Utvalda produkter";
    const offerUrl = matchedOffer
      ? matchedOffer.offerUrl
      : typeof body?.offerUrl === "string" && body.offerUrl.startsWith("/")
        ? body.offerUrl.slice(0, 120)
        : "/products?sale=true";
    const minOrderSek = matchedOffer ? matchedOffer.minOrderSek : 0;
    const termsText = matchedOffer ? matchedOffer.termsText : null;
    const restrictToCategory = matchedOffer
      ? matchedOffer.restrictToCategory
      : false;

    const prefixRaw =
      typeof body?.codePrefix === "string"
        ? body.codePrefix.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 6)
        : "NW";
    const codePrefix = prefixRaw || "NW";

    const created = await createDiscountCoupon({
      tierPercent,
      userId,
      email,
      campaignId: matchedOffer?.offerKey ?? null,
      campaignLabel,
      source: matchedOffer ? "welcome" : "manual",
      validHours: matchedOffer ? matchedOffer.validHoursCampaign : 24,
      maxUses: 1,
      codePrefix,
      categorySlug,
      categoryLabel,
      restrictToCategory,
      minOrderSek,
      termsText,
      preventDuplicate: Boolean(userId || email),
      offerUrl,
      visualTheme,
    });

    if (email && matchedOffer) {
      const reservation = await reserveCustomerCouponDispatch({
        userId,
        email,
        offerKey: matchedOffer.offerKey,
        couponId: created.id,
        couponCode: created.code,
        discountPercent: created.discount_percent,
        source: "welcome",
        campaignId: matchedOffer.offerKey,
        emailType: "web_confirmation_claim",
      });
      if (reservation.reserved && reservation.dispatchId) {
        await markCustomerCouponDispatchSent(reservation.dispatchId, {
          couponId: created.id,
          couponCode: created.code,
        });
      }
    }

    return NextResponse.json({
      success: true,
      coupon: {
        code: created.code,
        discountPercent: created.discount_percent,
        maxDeductionSek: spec.maxDeductionSek,
        deductedSek: spec.maxDeductionSek,
        expiresAt: created.expires_at,
        campaignLabel: created.campaign_label || spec.label,
        categoryLabel: created.category_label,
        minOrderSek: created.min_order_sek,
        termsText: created.terms_text,
        offerUrl: created.offer_url,
      },
    });
  } catch (error) {
    console.error("POST /api/coupons/claim error:", error);
    return NextResponse.json(
      { success: false, error: "Kunde inte aktivera rabattkupongen just nu." },
      { status: 500 }
    );
  }
}
