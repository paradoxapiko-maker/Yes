import { after, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  deactivateExpiredCoupons,
  getActiveCampaignCoupons,
  getCustomerDispatchedCouponHistory,
  getPendingPersonalCouponsForCustomer,
} from "@/lib/coupons";
import {
  CREATED_COUPON_OFFERS,
  getOfferKeyForCouponRecord,
  isCouponRecordEligibleForDispatch,
} from "@/lib/couponOffers";
import { isEmailProviderConfigured } from "@/lib/email";
import { isMarketingAutomationEnabled } from "@/lib/marketingConfig";
import { runTwelveHourCouponAutomation } from "@/lib/emailMarketing";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BACKGROUND_AUTO_TICK_MS = 15 * 60 * 1000;
const EXPIRED_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
const ANON_OFFERS_TTL_MS = 60 * 1000;
const ANON_OFFERS_STALE_MS = 5 * 60 * 1000;

interface StorefrontOffersPayload {
  isLoggedIn: boolean;
  topDiscountPercent: number;
  coupons: StorefrontCouponItem[];
}

const globalForStorefrontCron = globalThis as typeof globalThis & {
  __nowesteLastStorefrontAutoTickMs?: number;
  __nowesteLastExpiredCleanupMs?: number;
  __nowesteAnonStorefrontOffers?: {
    payload: StorefrontOffersPayload;
    expiresAt: number;
    staleUntil: number;
  };
  __nowesteAnonStorefrontOffersInFlight?: Promise<StorefrontOffersPayload> | null;
};

export interface StorefrontCouponItem {
  offerKey: string;
  discountPercent: number;
  title: string;
  subtitle: string;
  campaignLabel: string;
  categorySlug: string | null;
  categoryLabel: string;
  minOrderSek: number;
  termsText: string;
  expiresAt: string;
  offerUrl: string;
  code: string | null;
  ribbonLabel: string;
  mode: "ready" | "unlockable";
}

function scheduleBackgroundMaintenance(nowMs: number): void {
  const shouldCleanupExpired =
    nowMs - (globalForStorefrontCron.__nowesteLastExpiredCleanupMs ?? 0) >=
    EXPIRED_CLEANUP_INTERVAL_MS;
  const shouldRunEmailAutomation =
    process.env.NODE_ENV !== "test" &&
    process.env.DISABLE_EMAIL_SCHEDULER !== "1" &&
    isMarketingAutomationEnabled() &&
    isEmailProviderConfigured() &&
    nowMs - (globalForStorefrontCron.__nowesteLastStorefrontAutoTickMs ?? 0) >=
      BACKGROUND_AUTO_TICK_MS;

  if (!shouldCleanupExpired && !shouldRunEmailAutomation) return;

  if (shouldCleanupExpired) {
    globalForStorefrontCron.__nowesteLastExpiredCleanupMs = nowMs;
  }
  if (shouldRunEmailAutomation) {
    globalForStorefrontCron.__nowesteLastStorefrontAutoTickMs = nowMs;
  }

  after(async () => {
    if (shouldCleanupExpired) {
      await deactivateExpiredCoupons(nowMs).catch(() => 0);
    }
    if (shouldRunEmailAutomation) {
      try {
        await runTwelveHourCouponAutomation({
          createdBy: "auto_12h_storefront",
        });
      } catch (err) {
        console.error("Background 12h coupon automation error:", err);
      }
    }
  });
}

async function buildStorefrontOffersPayload(params: {
  isLoggedIn: boolean;
  userId: string | null;
  email: string | null;
  nowMs: number;
}): Promise<StorefrontOffersPayload> {
  const { isLoggedIn, userId, email, nowMs } = params;

  const [personalCoupons, campaignCoupons, dispatchedHistory] =
    await Promise.all([
      isLoggedIn
        ? getPendingPersonalCouponsForCustomer({
            userId,
            email,
            nowMs,
          }).catch(() => [])
        : Promise.resolve([]),
      getActiveCampaignCoupons(nowMs, 10).catch(() => []),
      isLoggedIn
        ? getCustomerDispatchedCouponHistory({ userId, email }).catch(() => ({
            offerKeys: new Set<string>(),
            couponCodes: new Set<string>(),
            tiers: new Set<number>(),
          }))
        : Promise.resolve({
            offerKeys: new Set<string>(),
            couponCodes: new Set<string>(),
            tiers: new Set<number>(),
          }),
    ]);

  const coupons: StorefrontCouponItem[] = [];
  const seenKeys = new Set<string>();
  const seenPercents = new Set<number>();

  // 1. Personliga aktiva kuponger kopplade till kunden
  for (const record of personalCoupons) {
    if (coupons.length >= 4) break;
    if (!isCouponRecordEligibleForDispatch(record, { email, nowMs })) {
      continue;
    }
    const offerKey = getOfferKeyForCouponRecord(record);
    if (seenKeys.has(offerKey) || seenPercents.has(record.discount_percent)) {
      continue;
    }
    seenKeys.add(offerKey);
    seenPercents.add(record.discount_percent);
    coupons.push({
      offerKey,
      discountPercent: record.discount_percent,
      title: "Produktkupong",
      subtitle: record.campaign_label || `${record.discount_percent} % rabatt`,
      campaignLabel:
        record.campaign_label || `MEDLEMSKUPONG · ${record.discount_percent} %`,
      categorySlug: record.category_slug,
      categoryLabel: record.category_label || "Utvalda produkter",
      minOrderSek: record.min_order_sek ?? 0,
      termsText:
        record.terms_text ||
        "Gäller 1 gång i kassan · Aktiveras automatiskt i varukorgen",
      expiresAt: record.expires_at,
      offerUrl: record.offer_url || "/products?sale=true",
      code: record.code,
      ribbonLabel: "Medlem",
      mode: "ready",
    });
  }

  // 2. Aktiva globala/synkade kampanjkuponger i databasen
  for (const record of campaignCoupons) {
    if (coupons.length >= 4) break;
    if (!isCouponRecordEligibleForDispatch(record, { email, nowMs })) {
      continue;
    }
    const offerKey = getOfferKeyForCouponRecord(record);
    if (seenKeys.has(offerKey) || seenPercents.has(record.discount_percent)) {
      continue;
    }
    seenKeys.add(offerKey);
    seenPercents.add(record.discount_percent);
    coupons.push({
      offerKey,
      discountPercent: record.discount_percent,
      title: "Produktkupong",
      subtitle: record.campaign_label || `${record.discount_percent} % rabatt`,
      campaignLabel:
        record.campaign_label || `KAMPANJ · ${record.discount_percent} %`,
      categorySlug: record.category_slug,
      categoryLabel: record.category_label || "Utvalda produkter",
      minOrderSek: record.min_order_sek ?? 0,
      termsText:
        record.terms_text ||
        "Gäller 1 gång i kassan · Aktiveras automatiskt i varukorgen",
      expiresAt: record.expires_at,
      offerUrl: record.offer_url || "/products?sale=true",
      code: record.code,
      ribbonLabel: "Kampanj",
      mode: "ready",
    });
  }

  // 3. Fyll på upp till 4 varierade kuponger från den officiella kupongkatalogen
  const featuredOffers = [
    ...CREATED_COUPON_OFFERS.filter((o) => o.featured),
    ...CREATED_COUPON_OFFERS.filter((o) => !o.featured),
  ];

  for (const offer of featuredOffers) {
    if (coupons.length >= 4) break;
    if (seenKeys.has(offer.offerKey) || seenPercents.has(offer.percent)) {
      continue;
    }
    if (
      isLoggedIn &&
      (dispatchedHistory.offerKeys.has(offer.offerKey) ||
        dispatchedHistory.tiers.has(offer.percent))
    ) {
      continue;
    }
    seenKeys.add(offer.offerKey);
    seenPercents.add(offer.percent);
    coupons.push({
      offerKey: offer.offerKey,
      discountPercent: offer.percent,
      title: offer.title,
      subtitle: offer.subtitle,
      campaignLabel: offer.campaignLabel,
      categorySlug: offer.categorySlug,
      categoryLabel: offer.categoryLabel,
      minOrderSek: offer.minOrderSek,
      termsText: offer.termsText,
      expiresAt: new Date(
        nowMs + offer.validHoursCampaign * 60 * 60 * 1000
      ).toISOString(),
      offerUrl: offer.offerUrl,
      code: null,
      ribbonLabel: isLoggedIn ? "Medlem" : "Ny kund",
      mode: "unlockable",
    });
  }

  // Om en återkommande kund redan använt alla featured-nivåer, visa aktuella grundnivåer
  if (coupons.length === 0) {
    for (const offer of CREATED_COUPON_OFFERS.slice(0, 3)) {
      coupons.push({
        offerKey: offer.offerKey,
        discountPercent: offer.percent,
        title: offer.title,
        subtitle: offer.subtitle,
        campaignLabel: offer.campaignLabel,
        categorySlug: offer.categorySlug,
        categoryLabel: offer.categoryLabel,
        minOrderSek: offer.minOrderSek,
        termsText: offer.termsText,
        expiresAt: new Date(
          nowMs + offer.validHoursCampaign * 60 * 60 * 1000
        ).toISOString(),
        offerUrl: offer.offerUrl,
        code: null,
        ribbonLabel: "Medlem",
        mode: "unlockable",
      });
    }
  }

  return {
    isLoggedIn,
    topDiscountPercent: coupons.reduce(
      (max, c) => Math.max(max, c.discountPercent),
      0
    ),
    coupons,
  };
}

async function getAnonymousStorefrontOffers(
  nowMs: number
): Promise<StorefrontOffersPayload> {
  const cached = globalForStorefrontCron.__nowesteAnonStorefrontOffers;
  if (cached && cached.expiresAt > nowMs) {
    return cached.payload;
  }

  if (globalForStorefrontCron.__nowesteAnonStorefrontOffersInFlight) {
    return cached && cached.staleUntil > nowMs
      ? cached.payload
      : globalForStorefrontCron.__nowesteAnonStorefrontOffersInFlight;
  }

  const promise = (async () => {
    try {
      const payload = await buildStorefrontOffersPayload({
        isLoggedIn: false,
        userId: null,
        email: null,
        nowMs,
      });
      const doneAt = Date.now();
      globalForStorefrontCron.__nowesteAnonStorefrontOffers = {
        payload,
        expiresAt: doneAt + ANON_OFFERS_TTL_MS,
        staleUntil: doneAt + ANON_OFFERS_STALE_MS,
      };
      return payload;
    } finally {
      globalForStorefrontCron.__nowesteAnonStorefrontOffersInFlight = null;
    }
  })();

  globalForStorefrontCron.__nowesteAnonStorefrontOffersInFlight = promise;
  if (cached && cached.staleUntil > nowMs) {
    promise.catch(() => {});
    return cached.payload;
  }

  return promise;
}

/**
 * Hämtar aktuella, giltiga erbjudanden och rabattkuponger för butikens
 * SHEIN-inspirerade pop-up och fasta kuponglist (utan att någonsin exponera
 * interna kr-avdrag).
 *
 * Kör även diskret, begränsad bakgrundsstädning av utgångna kuponger samt
 * 12-timmars automatiserat mejlflöde via `after()` så svarstiden aldrig blockeras.
 */
export async function GET() {
  try {
    const nowMs = Date.now();
    const cookieStore = await cookies();
    const userId = cookieStore.get("shopnow_user_id")?.value?.trim() || null;
    const email =
      cookieStore.get("shopnow_customer_email")?.value?.trim().toLowerCase() ||
      null;
    const isLoggedIn = Boolean(userId || email);

    scheduleBackgroundMaintenance(nowMs);

    if (!isLoggedIn) {
      const payload = await getAnonymousStorefrontOffers(nowMs);
      return NextResponse.json(payload, {
        headers: {
          "Cache-Control":
            "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    const payload = await buildStorefrontOffersPayload({
      isLoggedIn: true,
      userId,
      email,
      nowMs,
    });
    const response = NextResponse.json(payload);
    response.headers.set(
      "Cache-Control",
      "private, no-store, no-cache, must-revalidate"
    );
    return response;
  } catch (error) {
    console.error("GET /api/coupons/storefront-offers error:", error);
    return NextResponse.json(
      { isLoggedIn: false, topDiscountPercent: 0, coupons: [] },
      { status: 500 }
    );
  }
}
