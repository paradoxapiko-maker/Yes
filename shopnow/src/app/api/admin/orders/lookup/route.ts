import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDeliveryDetailsByNumber } from "@/lib/deliveries";

export const dynamic = "force-dynamic";

async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return Boolean(
    store.get("shopnow_user_id")?.value ||
      store.get("shopnow_customer_email")?.value
  );
}

export async function GET(request: NextRequest) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Inte inloggad" }, { status: 401 });
    }

    const code = request.nextUrl.searchParams.get("code")?.trim() ?? "";
    if (!code) {
      return NextResponse.json(
        { error: "Ange ett artikel-/leveransnummer (t.ex. DLV-MXF5G9XE-W7CA)." },
        { status: 400 }
      );
    }

    const data = await getDeliveryDetailsByNumber(code);
    if (!data) {
      return NextResponse.json(
        { error: `Ingen leverans hittades med numret "${code}".` },
        { status: 404 }
      );
    }

    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin delivery lookup error:", error);
    return NextResponse.json(
      { error: "Kunde inte slå upp leveransen." },
      { status: 500 }
    );
  }
}
