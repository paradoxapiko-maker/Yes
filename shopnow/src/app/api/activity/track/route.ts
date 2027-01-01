import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  clearAbandonedCartSnapshot,
  recordCustomerActivity,
  upsertAbandonedCartSnapshot,
  type AbandonedCartItemSnapshot,
  type CustomerActivityEventType,
} from "@/lib/customerPersonalization";

export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = new Set<CustomerActivityEventType>([
  "category_view",
  "product_view",
  "wishlist_add",
  "cart_add",
  "cart_update",
]);

/**
 * Lättviktig endpoint för att registrera besökta kategorier, visade produkter
 * och varukorgssnapshot för inloggade kunder (GDPR-dataminimering: lagrar inget
 * för anonyma besökare utan konto).
 */
export async function POST(request: NextRequest) {
  try {
    const store = await cookies();
    const userId = store.get("shopnow_user_id")?.value?.trim();
    const email = store.get("shopnow_customer_email")?.value?.trim().toLowerCase();

    if (!userId) {
      return NextResponse.json({ tracked: false, reason: "anonymous" });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Ogiltig förfrågan" }, { status: 400 });
    }

    const action = String(body.action ?? body.eventType ?? "").trim();

    if (action === "cart_clear") {
      await clearAbandonedCartSnapshot(userId);
      return NextResponse.json({ tracked: true, action: "cart_clear" });
    }

    if (action === "cart_snapshot") {
      const items = Array.isArray(body.items)
        ? (body.items as AbandonedCartItemSnapshot[])
        : [];
      if (email) {
        await upsertAbandonedCartSnapshot({
          userId,
          email,
          customerName:
            typeof body.customerName === "string" ? body.customerName : null,
          items,
        });
      }
      return NextResponse.json({
        tracked: Boolean(email),
        action: "cart_snapshot",
        itemCount: items.length,
      });
    }

    if (!ALLOWED_EVENTS.has(action as CustomerActivityEventType)) {
      return NextResponse.json(
        { error: "Okänd händelsetyp" },
        { status: 400 }
      );
    }

    await recordCustomerActivity({
      userId,
      eventType: action as CustomerActivityEventType,
      productId: typeof body.productId === "string" ? body.productId : null,
      productSlug:
        typeof body.productSlug === "string" ? body.productSlug : null,
      categorySlug:
        typeof body.categorySlug === "string" ? body.categorySlug : null,
    });

    return NextResponse.json({ tracked: true, eventType: action });
  } catch (error) {
    console.error("POST /api/activity/track error:", error);
    return NextResponse.json({ tracked: false }, { status: 200 });
  }
}
