import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { linkDeliveryReference } from "@/lib/deliveries";

export const dynamic = "force-dynamic";

async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return Boolean(
    store.get("shopnow_user_id")?.value ||
      store.get("shopnow_customer_email")?.value
  );
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Inte inloggad" }, { status: 401 });
    }

    const body = await request.json();
    const deliveryNumber =
      typeof body?.deliveryNumber === "string" ? body.deliveryNumber : "";
    const trackingNumber =
      typeof body?.trackingNumber === "string" ? body.trackingNumber : null;
    const carrier = typeof body?.carrier === "string" ? body.carrier : null;
    const orderNumber =
      typeof body?.orderNumber === "string" ? body.orderNumber : null;

    const result = await linkDeliveryReference({
      deliveryNumber,
      trackingNumber,
      carrier,
      orderNumber,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { data: result.data, message: result.message },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Admin delivery link error:", error);
    return NextResponse.json(
      { error: "Kunde inte koppla leveransen." },
      { status: 500 }
    );
  }
}
