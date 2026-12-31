import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  runSixteenHourCouponAutomation,
  sendMarketingCampaign,
} from "@/lib/emailMarketing";
import type { AutomatedEmailType } from "@/lib/emailTemplates";

export const dynamic = "force-dynamic";

const CRON_TYPES = new Set<AutomatedEmailType>([
  "auto",
  "recommendations",
  "popular",
  "new_arrivals",
  "promotions",
  "personal_reminder",
]);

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

async function handleCron(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawType = request.nextUrl.searchParams.get("type") ?? "coupon_16h";

  try {
    if (rawType === "coupon_16h" || rawType === "coupon_campaign") {
      const force = request.nextUrl.searchParams.get("force") === "1";
      const result = await runSixteenHourCouponAutomation({
        createdBy: "cron_16h",
        force,
      });
      return NextResponse.json({
        success: true,
        type: "coupon_16h",
        ...result,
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
