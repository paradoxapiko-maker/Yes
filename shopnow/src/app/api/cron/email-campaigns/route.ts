import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  runAbandonedCartAutomation,
  runTwelveHourCouponAutomation,
  sendMarketingCampaign,
} from "@/lib/emailMarketing";
import {
  getCampaignIntervalHours,
  getCampaignIntervalMinutes,
} from "@/lib/marketingConfig";
import type { AutomatedEmailType } from "@/lib/emailTemplates";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CRON_TYPES = new Set<AutomatedEmailType>([
  "auto",
  "recommendations",
  "popular",
  "new_arrivals",
  "promotions",
  "personal_reminder",
]);

async function isAuthorized(request: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim()
    .replace(/^["']|["']$/g, "")
    .trim();
  const authHeader = request.headers.get("authorization")?.trim();
  const querySecret = request.nextUrl.searchParams.get("secret")?.trim();
  const isVercelCron =
    request.headers.get("x-vercel-cron") === "1" ||
    Boolean(request.headers.get("user-agent")?.toLowerCase().includes("vercel-cron"));

  if (cronSecret) {
    const bearerToken = authHeader?.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null;
    if (
      bearerToken === cronSecret ||
      (querySecret && querySecret === cronSecret)
    ) {
      return true;
    }
  } else if (isVercelCron) {
    // Allow Vercel's native cron trigger even when CRON_SECRET is not configured
    return true;
  }

  const store = await cookies();
  return Boolean(
    store.get("shopnow_user_id")?.value ||
      store.get("shopnow_customer_email")?.value
  );
}

async function handleCron(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawType = request.nextUrl.searchParams.get("type") ?? "coupon_12h";

  try {
    if (rawType === "abandoned_cart") {
      const force = request.nextUrl.searchParams.get("force") === "1";
      const result = await runAbandonedCartAutomation({
        createdBy: "cron_abandoned_cart",
        force,
      });
      return NextResponse.json({
        success: true,
        type: "abandoned_cart",
        ...result,
      });
    }

    if (
      rawType === "coupon_12h" ||
      rawType === "coupon_16m" ||
      rawType === "coupon_16h" ||
      rawType === "coupon_campaign"
    ) {
      const force = request.nextUrl.searchParams.get("force") === "1";
      const [result, abandonedCart] = await Promise.all([
        runTwelveHourCouponAutomation({
          createdBy: "cron_12h",
          force,
        }),
        runAbandonedCartAutomation({
          createdBy: "cron_abandoned_cart",
          force: false,
        }).catch(() => null),
      ]);
      return NextResponse.json({
        success: true,
        type: "coupon_12h",
        intervalHours: getCampaignIntervalHours(),
        intervalMinutes: getCampaignIntervalMinutes(),
        ...result,
        abandonedCart,
      });
    }

    const type: AutomatedEmailType = CRON_TYPES.has(
      rawType as AutomatedEmailType
    )
      ? (rawType as AutomatedEmailType)
      : "auto";

    const result = await sendMarketingCampaign({
      type,
      createdBy: "cron",
    });

    return NextResponse.json({
      success: true,
      type,
      ...result,
    });
  } catch (error) {
    console.error("Cron email campaign error:", error);
    return NextResponse.json(
      { error: "Automatiskt kampanjutskick misslyckades" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}
