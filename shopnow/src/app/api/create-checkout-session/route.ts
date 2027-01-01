import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/db";
import { validateCouponCode } from "@/lib/coupons";
import { syncCouponsFromExternalSources } from "@/lib/couponSync";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-11-18.endive",
});

const FREE_SHIPPING_THRESHOLD = 299;

const SHIPPING_METHODS: Record<string, number> = {
  standard: 49,
  express: 129,
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      email,
      firstName,
      lastName,
      phone,
      street,
      zip,
      city,
      country,
      shippingMethod = "standard",
      couponCode,
      items,
    } = body ?? {};

    // Validering
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Varukorgen är tom" },
        { status: 400 }
      );
    }

    const normalizedItems = items.map((item: { product_id?: unknown; quantity?: unknown; color?: unknown; size?: unknown }) => ({
      productId: String(item?.product_id ?? ""),
      quantity: Number(item?.quantity),
      color: item?.color ? String(item.color) : null,
      size: item?.size ? String(item.size) : null,
    }));

    if (
      normalizedItems.some(
        (item) => !item.productId || !Number.isInteger(item.quantity) || item.quantity <= 0
      )
    ) {
      return NextResponse.json(
        { error: "Ogiltiga artiklar i varukorgen" },
        { status: 400 }
      );
    }

    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Ange en giltig e-postadress" },
        { status: 400 }
      );
    }

    const requiredStrings: Record<string, unknown> = {
      firstName,
      lastName,
      street,
      zip,
      city,
      country,
    };
    if (Object.values(requiredStrings).some((v) => typeof v !== "string" || !(v as string).trim())) {
      return NextResponse.json(
        { error: "Fyll i alla obligatoriska fält" },
        { status: 400 }
      );
    }

    const shippingCost = SHIPPING_METHODS[shippingMethod];
    if (shippingCost === undefined) {
      return NextResponse.json(
        { error: "Välj ett fraktsätt" },
        { status: 400 }
      );
    }

    // Hämta produkter från databas
    const productIds = [...new Set(normalizedItems.map((item) => item.productId))];
    const placeholders = productIds.map(() => "?").join(",");
    const productsResult = await db.execute({
      sql: `
        SELECT p.id, p.name, p.slug, p.price, p.stock, p.is_active, c.slug AS category_slug
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.id IN (${placeholders})
      `,
      args: productIds,
    });

    const productMap = new Map(
      productsResult.rows.map((row) => [
        row.id as string,
        {
          name: row.name as string,
          slug: row.slug as string,
          price: Number(row.price),
          stock: Number(row.stock),
          isActive: Number(row.is_active),
          categorySlug:
            typeof row.category_slug === "string" ? row.category_slug : null,
        },
      ])
    );

    const quantities = new Map<string, number>();
    for (const item of normalizedItems) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    // Validera lager
    for (const [productId, quantity] of quantities) {
      const product = productMap.get(productId);
      if (!product || product.isActive !== 1) {
        return NextResponse.json(
          { error: "En eller flera produkter kunde inte hittas" },
          { status: 404 }
        );
      }
      if (product.stock < quantity) {
        return NextResponse.json(
          { error: `Otillräckligt lager för ${product.name}` },
          { status: 409 }
        );
      }
    }

    // Beräkna totalt
    const subtotal = [...quantities.entries()].reduce(
      (sum, [productId, quantity]) => sum + productMap.get(productId)!.price * quantity,
      0
    );

    // Testprodukten (1 kr) har alltid fri frakt – endast om varukorgen
    // uteslutande innehåller denna produkt.
    const TEST_PRODUCT_SLUG = "testprodukt-1kr";
    const onlyTestProduct = [...quantities.keys()].every(
      (productId) => productMap.get(productId)?.slug === TEST_PRODUCT_SLUG
    );
    const shipping = onlyTestProduct
      ? 0
      : shippingMethod === "express" || subtotal < FREE_SHIPPING_THRESHOLD
        ? SHIPPING_METHODS[shippingMethod]
        : 0;

    // Skapa Stripe line items
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      ...[...quantities.entries()].map(([productId, quantity]) => {
        const product = productMap.get(productId)!;
        return {
          price_data: {
            currency: "sek",
            product_data: {
              name: product.name,
            },
            unit_amount: Math.round(product.price * 100), // Stripe använder ören
          },
          quantity,
        };
      }),
    ];

    // Lägg till frakt som en line item om det kostar
    if (shipping > 0) {
      lineItems.push({
        price_data: {
          currency: "sek",
          product_data: {
            name: shippingMethod === "express" ? "Expressfrakt (1-2 arbetsdagar)" : "Standardfrakt (2-4 arbetsdagar)",
          },
          unit_amount: Math.round(shipping * 100),
        },
        quantity: 1,
      });
    }

    // Validera valfri rabattkupong om kunden angett en kod (påverkar inte betalflödet utan kupong)
    let appliedCoupon: {
      code: string;
      discountPercent: number;
      deductedSek: number;
    } | null = null;
    let stripeDiscounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;

    if (typeof couponCode === "string" && couponCode.trim()) {
      const cartItemsForCoupon = [...quantities.keys()].map((productId) => ({
        productId,
        categorySlug: productMap.get(productId)?.categorySlug ?? null,
      }));
      let validation = await validateCouponCode({
        code: couponCode,
        subtotalSek: subtotal,
        email: email.trim(),
        cartItems: cartItemsForCoupon,
      });
      if (!validation.valid && validation.errorCode === "NOT_FOUND") {
        const syncRes = await syncCouponsFromExternalSources().catch(() => null);
        if (syncRes && (syncRes.totalCreated > 0 || syncRes.totalUpdated > 0)) {
          validation = await validateCouponCode({
            code: couponCode,
            subtotalSek: subtotal,
            email: email.trim(),
            cartItems: cartItemsForCoupon,
          });
        }
      }
      if (!validation.valid || !validation.coupon) {
        return NextResponse.json(
          { error: validation.error || "Ogiltig rabattkod" },
          { status: 400 }
        );
      }

      if (validation.coupon.deductedSek > 0) {
        const stripeCoupon = await stripe.coupons.create({
          amount_off: Math.round(validation.coupon.deductedSek * 100),
          currency: "sek",
          duration: "once",
          name: `${validation.coupon.discountPercent}% rabatt (${validation.coupon.code})`,
        });
        stripeDiscounts = [{ coupon: stripeCoupon.id }];
        appliedCoupon = {
          code: validation.coupon.code,
          discountPercent: validation.coupon.discountPercent,
          deductedSek: validation.coupon.deductedSek,
        };
      }
    }

    // Skapa Stripe Checkout Session
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      line_items: lineItems,
      ...(stripeDiscounts ? { discounts: stripeDiscounts } : {}),
      mode: "payment",
      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout`,
      customer_email: email.trim(),
      metadata: {
        firstName: (firstName as string).trim(),
        lastName: (lastName as string).trim(),
        phone: typeof phone === "string" ? phone.trim() : "",
        street: (street as string).trim(),
        zip: (zip as string).trim(),
        city: (city as string).trim(),
        country: (country as string).trim(),
        shippingMethod,
        ...(appliedCoupon
          ? {
              couponCode: appliedCoupon.code,
              couponDiscountPercent: String(appliedCoupon.discountPercent),
              couponDeductionSek: String(appliedCoupon.deductedSek),
            }
          : {}),
        items: JSON.stringify(normalizedItems),
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json(
      { error: "Kunde inte skapa betalningssession. Försök igen." },
      { status: 500 }
    );
  }
}
