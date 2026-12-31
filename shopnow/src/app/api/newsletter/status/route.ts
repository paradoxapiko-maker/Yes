import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getNewsletterEmailDiagnostics } from "@/lib/newsletter";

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

export async function GET(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const diagnostics = await getNewsletterEmailDiagnostics();
    return NextResponse.json({ success: true, ...diagnostics });
  } catch (error) {
    console.error("GET /api/newsletter/status error:", error);
    return NextResponse.json(
      { success: false, error: "Kunde inte hämta e-postdiagnostik." },
      { status: 500 }
    );
  }
}
