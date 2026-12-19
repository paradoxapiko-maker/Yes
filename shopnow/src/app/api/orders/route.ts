import { NextRequest, NextResponse } from "next/server";
import {
  ensureOrderSchema,
  getOrderByIdentifier,
  getOrdersForCustomer,
} from "@/lib/orders";
import type { OrderStatus } from "@/types";

const ORDER_STATUSES = new Set<OrderStatus>([
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

function identityFromRequest(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("userId");
  const email = request.nextUrl.searchParams.get("email");
  return {
    userId: userId?.trim() || null,
    email: email?.trim().toLowerCase() || null,
  };
}

export async function GET(request: NextRequest) {
  try {
    await ensureOrderSchema();

    const identity = identityFromRequest(request);
    if (!identity.userId && !identity.email) {
      return NextResponse.json(
        { error: "Ange e-postadress eller användar-ID" },
        { status: 401 }
      );
    }

    const orderId = request.nextUrl.searchParams.get("orderId");
    const orderNumber = request.nextUrl.searchParams.get("orderNumber");
    const statusParam = request.nextUrl.searchParams.get("status");
    const status = statusParam && ORDER_STATUSES.has(statusParam as OrderStatus)
      ? (statusParam as OrderStatus)
      : null;

    if (orderId || orderNumber) {
      const order = await getOrderByIdentifier(
        { orderId, orderNumber },
        identity
      );
      if (!order) {
        return NextResponse.json(
          { error: "Beställningen hittades inte" },
          { status: 404 }
        );
      }
      return NextResponse.json({ order });
    }

    const orders = await getOrdersForCustomer(identity, status);
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Orders API error:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta beställningar" },
      { status: 500 }
    );
  }
}
