import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  getEmailDashboardStats,
  renderCampaignPreview,
  runAbandonedCartAutomation,
  runTwelveHourCouponAutomation,
  sendMarketingCampaign,
} from "@/lib/emailMarketing";
import type { AutomatedEmailType } from "@/lib/emailTemplates";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ALLOWED_TYPES = new Set<AutomatedEmailType>([
  "auto",
  "coupon_campaign",
  "abandoned_cart",
  "recommendations",
  "popular",
  "welcome",
  "registration_confirmation",
  "new_arrivals",
  "promotions",
  "personal_reminder",
  "login_member",
  "post_purchase",
]);

function parseEmailType(raw: unknown): AutomatedEmailType | null {
  if (typeof raw === "string" && ALLOWED_TYPES.has(raw as AutomatedEmailType)) {
    return raw as AutomatedEmailType;
  }
  return null;
}

async function getAdminSession(): Promise<{
  authenticated: boolean;
  email: string | null;
}> {
  const store = await cookies();
  const userId = store.get("shopnow_user_id")?.value;
  const email = store.get("shopnow_customer_email")?.value ?? null;
  return {
    authenticated: Boolean(userId || email),
    email,
  };
}

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session.authenticated) {
      return NextResponse.json({ error: "Inloggning krävs" }, { status: 401 });
    }

    const stats = await getEmailDashboardStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error("GET /api/admin/emails error:", error);
    return NextResponse.json(
      { error: "Kunde inte ladda e-poststatistik" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session.authenticated) {
      return NextResponse.json({ error: "Inloggning krävs" }, { status: 401 });
    }

    const body = await request.json();
    const action = body?.action as
      | "preview"
      | "test"
      | "send"
      | "run_12h_automation"
      | "run_16h_automation"
      | "run_abandoned_cart"
      | undefined;

    if (action === "run_12h_automation" || action === "run_16h_automation") {
      const result = await runTwelveHourCouponAutomation({
        createdBy: session.email ?? "admin",
        force: Boolean(body?.force),
      });
      return NextResponse.json({ success: true, result });
    }

    if (action === "run_abandoned_cart") {
      const result = await runAbandonedCartAutomation({
        createdBy: session.email ?? "admin",
        force: Boolean(body?.force),
      });
      return NextResponse.json({ success: true, result });
    }

    const type = parseEmailType(body?.type);

    if (!type) {
      return NextResponse.json(
        { error: "Ogiltig e-posttyp" },
        { status: 400 }
      );
    }

    const payload = {
      type,
      customSubject:
        typeof body?.customSubject === "string" ? body.customSubject : undefined,
      customHeadline:
        typeof body?.customHeadline === "string"
          ? body.customHeadline
          : undefined,
      customMessage:
        typeof body?.customMessage === "string" ? body.customMessage : undefined,
      promoCode:
        typeof body?.promoCode === "string" ? body.promoCode : undefined,
      discountBadge:
        typeof body?.discountBadge === "string" ? body.discountBadge : undefined,
      variationIndex:
        typeof body?.variationIndex === "number" &&
        Number.isFinite(body.variationIndex) &&
        body.variationIndex >= 0
          ? Math.floor(body.variationIndex)
          : undefined,
    };

    if (action === "preview") {
      const rendered = await renderCampaignPreview(payload);
      return NextResponse.json({ success: true, preview: rendered });
    }

    if (action === "test") {
      const testRecipientEmail =
        typeof body?.testRecipientEmail === "string"
          ? body.testRecipientEmail.trim()
          : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testRecipientEmail)) {
        return NextResponse.json(
          { error: "Ange en giltig e-postadress för testutskick" },
          { status: 400 }
        );
      }

      const result = await sendMarketingCampaign({
        ...payload,
        createdBy: session.email,
        testRecipientEmail,
      });
      return NextResponse.json({ success: result.sentCount > 0, result });
    }

    if (action === "send") {
      const result = await sendMarketingCampaign({
        ...payload,
        createdBy: session.email,
      });
      return NextResponse.json({ success: true, result });
    }

    return NextResponse.json(
      { error: "Ogiltig åtgärd (använd preview, test eller send)" },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/admin/emails error:", error);
    return NextResponse.json(
      { error: "E-poståtgärden misslyckades" },
      { status: 500 }
    );
  }
}
