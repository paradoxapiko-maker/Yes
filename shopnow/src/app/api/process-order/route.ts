import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/db";
import { ensureOrderSchema, getOrderByIdentifier } from "@/lib/orders";
import { createDeliveryForOrder } from "@/lib/deliveries";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { sendOrderRecommendationsIfEligible } from "@/lib/emailMarketing";
import { recordCouponRedemption } from "@/lib/coupons";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-11-18.endive",
});

async function getOrCreateCustomerUser(email: string, name: string | null) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db.execute({
    sql: `SELECT id FROM users WHERE lower(email) = ?`,
    args: [normalizedEmail],
  });
  if (existing.rows.length > 0) {
    return existing.rows[0].id as string;
  }

  const id = crypto.randomUUID();
  try {
    await db.execute({
      sql: `INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, 'USER')`,
      args: [id, name, normalizedEmail],
    });
  } catch {
    const retry = await db.execute({
      sql: `SELECT id FROM users WHERE lower(email) = ?`,
      args: [normalizedEmail],
    });
    if (retry.rows.length > 0) return retry.rows[0].id as string;
    throw new Error("Kunde inte skapa kundanvändare");
  }
  return id;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId } = body;

    if (!sessionId || typeof sessionId !== "string") {
      return NextResponse.json(
        { error: "Ingen betalningssession angiven" },
        { status: 400 }
      );
    }

    // Hämta Stripe session
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return NextResponse.json(
        { error: "Betalningen har inte genomförts" },
        { status: 400 }
      );
    }

    // Kontrollera om order redan skapats för denna session
    const existingOrder = await db.execute({
      sql: `SELECT user_id, order_number, total, customer_email, customer_name FROM orders WHERE payment_intent_id = ?`,
      args: [session.payment_intent as string],
    });

    if (existingOrder.rows.length > 0) {
      const order = existingOrder.rows[0];
      const existingOrderNumber = order.order_number as string;
      const existingEmail = order.customer_email as string;
      const existingCustomerName = order.customer_name as string;
      if (existingEmail) {
        try {
          await sendOrderRecommendationsIfEligible({
            orderNumber: existingOrderNumber,
            userId: (order.user_id as string) || null,
            email: existingEmail,
            customerName: existingCustomerName,
            stripeSessionId: session.id,
            paymentIntentId: (session.payment_intent as string) || null,
          });
        } catch (recError) {
          console.error("Post-order recommendation email error:", recError);
        }
      }
      return NextResponse.json({
        orderNumber: existingOrderNumber,
        total: Number(order.total),
        email: existingEmail,
        customerName: existingCustomerName,
      });
    }

    // Hämta metadata från session
    const metadata = session.metadata!;
    const firstName = metadata.firstName;
    const lastName = metadata.lastName;
    const email = session.customer_email || session.customer_details?.email;
    const phone = metadata.phone || null;
    const street = metadata.street;
    const zip = metadata.zip;
    const city = metadata.city;
    const country = metadata.country;
    const shippingMethod = metadata.shippingMethod;
    const items = JSON.parse(metadata.items) as Array<{
      productId: string;
      quantity: number;
    }>;

    if (!email) {
      return NextResponse.json(
        { error: "E-postadress saknas i betalningsinformationen" },
        { status: 400 }
      );
    }

    // Hämta produkter från databas
    const productIds = [...new Set(items.map((item) => item.productId))];
    const placeholders = productIds.map(() => "?").join(",");
    const productsResult = await db.execute({
      sql: `SELECT id, name, price, stock, is_active FROM products WHERE id IN (${placeholders})`,
      args: productIds,
    });

    const productMap = new Map(
      productsResult.rows.map((row) => [
        row.id as string,
        {
          name: row.name as string,
          price: Number(row.price),
          stock: Number(row.stock),
          isActive: Number(row.is_active),
        },
      ])
    );

    const quantities = new Map<string, number>();
    for (const item of items) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    // Validera lager (igen, säkerheten först)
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

    // Hämta produktbilder
    const imagesResult = await db.execute({
      sql: `SELECT product_id, url FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
      args: productIds,
    });
    const imageMap = new Map<string, string>();
    for (const row of imagesResult.rows) {
      const pid = row.product_id as string;
      if (!imageMap.has(pid)) imageMap.set(pid, row.url as string);
    }

    // Beräkna belopp (Stripe ger oss totalen i ören)
    const total = session.amount_total! / 100;
    const subtotal = [...quantities.entries()].reduce(
      (sum, [productId, quantity]) => sum + productMap.get(productId)!.price * quantity,
      0
    );
    const couponCode = metadata.couponCode?.trim() || null;
    const couponDeductionSek = Number(metadata.couponDeductionSek ?? 0) || 0;
    const shipping = Math.max(0, total + couponDeductionSek - subtotal);

    await ensureOrderSchema();

    const customerName = `${firstName} ${lastName}`.trim();
    const orderUserId = await getOrCreateCustomerUser(email, customerName);

    const orderId = crypto.randomUUID();
    const orderNumber = `SN-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const statements = [
      {
        sql: `INSERT INTO orders (
          id, order_number, user_id, status, payment_status,
          subtotal, shipping, total,
          customer_email, customer_name, customer_phone,
          shipping_street, shipping_zip, shipping_city, shipping_country,
          payment_method, payment_intent_id
        ) VALUES (?, ?, ?, 'CONFIRMED', 'PAID', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stripe', ?)`,
        args: [
          orderId,
          orderNumber,
          orderUserId,
          subtotal,
          shipping,
          total,
          email.trim(),
          customerName,
          phone,
          street,
          zip,
          city,
          country,
          session.payment_intent as string,
        ],
      },
      ...[...quantities.entries()].map(([productId, quantity]) => {
        const product = productMap.get(productId)!;
        return {
          sql: `INSERT INTO order_items (id, order_id, product_id, name, image, price, quantity, total)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            crypto.randomUUID(),
            orderId,
            productId,
            product.name,
            imageMap.get(productId) ?? null,
            product.price,
            quantity,
            product.price * quantity,
          ],
        };
      }),
      ...[...quantities.entries()].map(([productId, quantity]) => ({
        sql: `UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?`,
        args: [quantity, productId],
      })),
    ];

    await db.batch(statements, "write");

    if (couponCode && couponDeductionSek > 0) {
      await recordCouponRedemption({
        code: couponCode,
        orderRef: (session.payment_intent as string) || session.id || orderNumber,
        email: email.trim(),
        subtotalSek: subtotal,
        deductedSek: couponDeductionSek,
      });
    }

    // Skapa leverans med unikt leveransnummer för orderspårning
    let deliveryNumber: string | undefined;
    try {
      const createdOrder = await getOrderByIdentifier(
        { orderId },
        { userId: orderUserId }
      );
      if (createdOrder) {
        const delivery = await createDeliveryForOrder(createdOrder);
        deliveryNumber = delivery?.delivery_number;
      }
    } catch (deliveryError) {
      console.error("Delivery creation error:", deliveryError);
    }

    // Skicka orderbekräftelse via e-post
    try {
      await sendOrderConfirmationEmail({
        to: email.trim(),
        orderNumber,
        customerName,
        total,
        deliveryNumber,
        items: [...quantities.entries()].map(([productId, quantity]) => {
          const product = productMap.get(productId)!;
          return {
            name: product.name,
            quantity,
            price: product.price,
          };
        }),
      });
    } catch (emailError) {
      // Logga fel men låt inte e-postfel stoppa orderprocessen
      console.error("Email sending error:", emailError);
    }

    // Skicka automatiskt varierade produktrekommendationer efter bekräftad beställning
    try {
      await sendOrderRecommendationsIfEligible({
        orderNumber,
        userId: orderUserId,
        email: email.trim(),
        customerName,
        stripeSessionId: session.id,
        paymentIntentId: (session.payment_intent as string) || null,
        purchasedProductIds: [...quantities.keys()],
      });
    } catch (recError) {
      console.error("Post-order recommendation email error:", recError);
    }

    const response = NextResponse.json({
      orderNumber,
      total,
      email: email.trim(),
      customerName,
    });

    const cookieOptions = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    };
    response.cookies.set("shopnow_user_id", orderUserId, cookieOptions);
    response.cookies.set("shopnow_customer_email", email.trim().toLowerCase(), cookieOptions);

    return response;
  } catch (error) {
    console.error("Process order error:", error);
    return NextResponse.json(
      { error: "Kunde inte behandla beställningen. Kontakta supporten." },
      { status: 500 }
    );
  }
}
