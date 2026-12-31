import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { syncCouponsFromExternalSources } from "@/lib/couponSync";
import { getActiveSyncedCoupons } from "@/lib/coupons";

export const dynamic = "force-dynamic";

async function isAuthorized(request: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization")?.trim();
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  const store = await cookies();
  return Boolean(
    store.get("shopnow_user_id")?.value ||
      store.get("shopnow_customer_email")?.value
  );
}

async function handleSync(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const force = request.nextUrl.searchParams.get("force") !== "0";
  const result = await syncCouponsFromExternalSources({ force });
  const activeSynced = await getActiveSyncedCoupons();

  return NextResponse.json({
    success: true,
    sync: result,
    activeSyncedCount: activeSynced.length,
    activeSyncedCoupons: activeSynced.map((c) => ({
      code: c.code,
      discountPercent: c.discount_percent,
      maxDeductionSek: c.max_deduction_sek,
      campaignLabel: c.campaign_label,
      categoryLabel: c.category_label,
      imageUrl: c.image_url,
      offerUrl: c.offer_url,
      expiresAt: c.expires_at,
      source: c.source,
      syncedAt: c.synced_at,
    })),
  });
}

export async function GET(request: NextRequest) {
  return handleSync(request);
}

export async function POST(request: NextRequest) {
  return handleSync(request);
}
