import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDeliveriesForCustomer } from "@/lib/deliveries";
import type { CustomerIdentity } from "@/lib/orders";

export async function GET(request: NextRequest) {
  try {
    const store = await cookies();
    const identity: CustomerIdentity = {
      userId: store.get("shopnow_user_id")?.value ?? null,
      email: store.get("shopnow_customer_email")?.value ?? null,
    };

    // Tillåt även explicit identitet via query-parametrar för backwards-kompatibilitet
    const queryUserId = request.nextUrl.searchParams.get("userId");
    const queryEmail = request.nextUrl.searchParams.get("email");
    if (!identity.userId && !identity.email && (queryUserId || queryEmail)) {
      identity.userId = queryUserId;
      identity.email = queryEmail?.toLowerCase() ?? null;
    }

    if (!identity.userId && !identity.email) {
      return NextResponse.json(
        { error: "Inte inloggad" },
        { status: 401 }
      );
    }

    const deliveries = await getDeliveriesForCustomer(identity);
    return NextResponse.json({ deliveries });
  } catch (error) {
    console.error("Deliveries API error:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta leveranser" },
      { status: 500 }
    );
  }
}
