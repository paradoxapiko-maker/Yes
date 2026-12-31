import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { retryFailedConfirmationEmails } from "@/lib/newsletter";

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

async function handleRetry(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let subscriberId: string | undefined;
    let limit: number | undefined;

    if (request.method === "POST") {
      const body = (await request.json().catch(() => ({}))) as {
        subscriberId?: string;
        limit?: number;
      };
      if (typeof body.subscriberId === "string" && body.subscriberId.trim()) {
        subscriberId = body.subscriberId.trim();
      }
      if (typeof body.limit === "number") {
        limit = body.limit;
      }
    } else {
      const idParam = request.nextUrl.searchParams.get("subscriberId")?.trim();
      const limitParam = request.nextUrl.searchParams.get("limit");
      if (idParam) subscriberId = idParam;
      if (limitParam) {
        const parsed = Number.parseInt(limitParam, 10);
        if (!Number.isNaN(parsed)) limit = parsed;
      }
    }

    const result = await retryFailedConfirmationEmails({ subscriberId, limit });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Newsletter retry error:", error);
    return NextResponse.json(
      { success: false, error: "Kunde inte skicka om bekräftelsemejl." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleRetry(request);
}

export async function POST(request: NextRequest) {
  return handleRetry(request);
}
