import { NextRequest, NextResponse } from "next/server";
import { validateCouponCode } from "@/lib/coupons";
import { syncCouponsFromExternalSources } from "@/lib/couponSync";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const code = typeof body?.code === "string" ? body.code : "";
    const subtotal = Number(body?.subtotal ?? 0);
    const email = typeof body?.email === "string" ? body.email : null;
    const allowEmptyCartPreview = Boolean(body?.allowEmptyCartPreview);
    const cartItems = Array.isArray(body?.cartItems)
      ? body.cartItems.map(
          (item: { productId?: unknown; product_id?: unknown; categorySlug?: unknown }) => ({
            productId:
              typeof item?.productId === "string"
                ? item.productId
                : typeof item?.product_id === "string"
                  ? item.product_id
                  : null,
            categorySlug:
              typeof item?.categorySlug === "string" ? item.categorySlug : null,
          })
        )
      : undefined;

    let result = await validateCouponCode({
      code,
      subtotalSek: subtotal,
      email,
      cartItems,
      allowEmptyCartPreview,
    });

    // Om koden inte hittades lokalt, gör en snabb synk från Doxa/API/XML och prova igen
    if (!result.valid && result.errorCode === "NOT_FOUND" && code.trim()) {
      const syncRes = await syncCouponsFromExternalSources().catch(() => null);
      if (syncRes && (syncRes.totalCreated > 0 || syncRes.totalUpdated > 0)) {
        result = await validateCouponCode({
          code,
          subtotalSek: subtotal,
          email,
          cartItems,
          allowEmptyCartPreview,
        });
      }
    }

    if (!result.valid) {
      return NextResponse.json(
        {
          valid: false,
          error: result.error || "Ogiltig rabattkod.",
          errorCode: result.errorCode,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      coupon: result.coupon,
    });
  } catch (error) {
    console.error("POST /api/coupons/validate error:", error);
    return NextResponse.json(
      { valid: false, error: "Kunde inte kontrollera rabattkoden just nu." },
      { status: 500 }
    );
  }
}
