import { NextRequest, NextResponse } from "next/server";
import {
  DELIVERY_STATUSES,
  getDeliveryByNumber,
  updateDeliveryStatus,
} from "@/lib/deliveries";
import type { DeliveryStatus } from "@/types";

/**
 * Uppdaterar leveransstatus via leveransnummer.
 * Används t.ex. av admin/transportör för att driva orderspårningen.
 * Ändringen sparas direkt i Turso och visas automatiskt för kunden.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const deliveryNumber =
      typeof body?.deliveryNumber === "string" ? body.deliveryNumber.trim() : "";
    const status = body?.status as DeliveryStatus;

    if (!deliveryNumber) {
      return NextResponse.json(
        { error: "Leveransnummer saknas" },
        { status: 400 }
      );
    }
    if (!DELIVERY_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Ogiltig leveransstatus" },
        { status: 400 }
      );
    }

    const existing = await getDeliveryByNumber(deliveryNumber);
    if (!existing) {
      return NextResponse.json(
        { error: "Leveransen hittades inte" },
        { status: 404 }
      );
    }

    const delivery = await updateDeliveryStatus(deliveryNumber, {
      status,
      description: typeof body?.description === "string" ? body.description : null,
      location: typeof body?.location === "string" ? body.location : null,
      trackingNumber:
        typeof body?.trackingNumber === "string" ? body.trackingNumber : null,
      carrier: typeof body?.carrier === "string" ? body.carrier : null,
      estimatedDelivery:
        typeof body?.estimatedDelivery === "string" ? body.estimatedDelivery : null,
    });

    return NextResponse.json({ delivery });
  } catch (error) {
    console.error("Delivery status update error:", error);
    
    // Check for validation errors
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes("Kan inte gå tillbaka") || errorMessage.includes("Kan inte hoppa över")) {
      return NextResponse.json(
        { error: errorMessage },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Kunde inte uppdatera leveransstatus" },
      { status: 500 }
    );
  }
}
