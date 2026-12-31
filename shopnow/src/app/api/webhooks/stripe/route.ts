import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/db";
import { ensureOrderSchema } from "@/lib/orders";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { sendOrderRecommendationsIfEligible } from "@/lib/emailMarketing";
import { recordCouponRedemption } from "@/lib/coupons";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-11-18.endive",
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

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
    const body = await request.text();
    const signature = request.headers.get("stripe-signature");

    if (!signature) {
      return NextResponse.json(
        { error: "Missing stripe-signature header" },
        { status: 400 }
      );
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 }
      );
    }

    // Hantera checkout.session.completed
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      // Hämta metadata
      const {
        firstName,
        lastName,
        email: metadataEmail,
        phone,
        street,
        zip,
        city,
        country,
        shippingMethod,
        couponCode,
        couponDeductionSek: rawCouponDeductionSek,
        items: itemsJson,
      } = session.metadata || {};

      const email =
        metadataEmail ||
        session.customer_email ||
        session.customer_details?.email ||
        "";

      if (!email || !itemsJson) {
        console.error("Missing required metadata in session:", session.id);
        return NextResponse.json(
          { error: "Missing metadata" },
          { status: 400 }
        );
      }

      const rawItems: Array<{
        productId?: string;
        product_id?: string;
        quantity: number;
        color?: string | null;
        size?: string | null;
      }> = JSON.parse(itemsJson);
      const items = rawItems
        .map((item) => ({
          product_id: String(item.productId ?? item.product_id ?? ""),
          quantity: Number(item.quantity),
          color: item.color ?? null,
          size: item.size ?? null,
        }))
        .filter((item) => item.product_id && Number.isFinite(item.quantity) && item.quantity > 0);

      if (items.length === 0) {
        console.error("No valid items in webhook metadata:", session.id);
        return NextResponse.json(
          { error: "No valid items" },
          { status: 400 }
        );
      }

      // Hämta produktinformation
      const productIds: string[] = [
        ...new Set(items.map((item) => item.product_id)),
      ];
      const placeholders = productIds.map(() => "?").join(",");
      const productsResult = await db.execute({
        sql: `SELECT id, name, slug, price FROM products WHERE id IN (${placeholders})`,
        args: productIds,
      });

      const productMap = new Map(
        productsResult.rows.map((row) => [
          row.id as string,
          {
            name: row.name as string,
            slug: row.slug as string,
            price: Number(row.price),
          },
        ])
      );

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

      // Räkna ut summor och gruppera items efter produkt, färg och storlek
      const itemGroups = new Map<string, { 
        productId: string; 
        quantity: number;
        color?: string | null;
        size?: string | null;
      }>();
      
      for (const item of items) {
        // Skapa unik nyckel för varje kombination av produkt, färg och storlek
        const groupKey = `${item.product_id}|${item.color || ''}|${item.size || ''}`;
        const existing = itemGroups.get(groupKey);
        
        if (existing) {
          existing.quantity += Number(item.quantity);
        } else {
          itemGroups.set(groupKey, {
            productId: item.product_id,
            quantity: Number(item.quantity),
            color: item.color,
            size: item.size,
          });
        }
      }
      
      // Räkna totala kvantiteter per produkt (för lageruppdatering)
      const quantities = new Map<string, number>();
      for (const group of itemGroups.values()) {
        quantities.set(
          group.productId,
          (quantities.get(group.productId) ?? 0) + group.quantity
        );
      }

      const subtotal = Array.from(itemGroups.values()).reduce(
        (sum, group) =>
          sum + productMap.get(group.productId)!.price * group.quantity,
        0
      );

      const FREE_SHIPPING_THRESHOLD = 299;
      const TEST_PRODUCT_SLUG = "testprodukt-1kr";
      const onlyTestProduct = [...quantities.keys()].every(
        (productId) => productMap.get(productId)?.slug === TEST_PRODUCT_SLUG
      );
      let shipping = 0;
      if (onlyTestProduct) {
        shipping = 0;
      } else if (shippingMethod === "express") {
        shipping = 129;
      } else if (subtotal < FREE_SHIPPING_THRESHOLD) {
        shipping = 49;
      }

      const couponDeductionSek = Math.max(
        0,
        Number(rawCouponDeductionSek ?? 0) || 0
      );
      const total =
        typeof session.amount_total === "number" &&
        Number.isFinite(session.amount_total)
          ? session.amount_total / 100
          : Math.max(0, subtotal - couponDeductionSek) + shipping;

      await ensureOrderSchema();

      // Skapa eller hämta användare
      const customerName = `${firstName} ${lastName}`.trim();
      const orderUserId = await getOrCreateCustomerUser(email, customerName);

      const orderId = crypto.randomUUID();
      const orderNumber = `SN-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;

      // Skapa order i databasen
      const statements = [
        {
          sql: `INSERT INTO orders (
            id, order_number, user_id, status, payment_status,
            subtotal, shipping, total,
            customer_email, customer_name, customer_phone,
            shipping_street, shipping_zip, shipping_city, shipping_country,
            payment_method, stripe_session_id
          ) VALUES (?, ?, ?, 'CONFIRMED', 'PAID', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'card', ?)`,
          args: [
            orderId,
            orderNumber,
            orderUserId,
            subtotal,
            shipping,
            total,
            email.trim(),
            customerName,
            phone || null,
            street.trim(),
            zip.trim(),
            city.trim(),
            country.trim(),
            session.id,
          ],
        },
        ...Array.from(itemGroups.values()).map((group) => {
          const product = productMap.get(group.productId)!;
          return {
            sql: `INSERT INTO order_items (id, order_id, product_id, name, image, price, quantity, total, color, size)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
              crypto.randomUUID(),
              orderId,
              group.productId,
              product.name,
              imageMap.get(group.productId) ?? null,
              product.price,
              group.quantity,
              product.price * group.quantity,
              group.color ?? null,
              group.size ?? null,
            ],
          };
        }),
        ...[...quantities.entries()].map(([productId, quantity]) => ({
          sql: `UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?`,
          args: [quantity, productId],
        })),
      ];

      await db.batch(statements, "write");

      if (couponCode?.trim() && couponDeductionSek > 0) {
        await recordCouponRedemption({
          code: couponCode.trim(),
          orderRef:
            (typeof session.payment_intent === "string"
              ? session.payment_intent
              : null) ||
            session.id ||
            orderNumber,
          email: email.trim(),
          subtotalSek: subtotal,
          deductedSek: couponDeductionSek,
        });
      }

      console.log("Order created successfully:", orderNumber);
      
      // Skicka orderbekräftelse via e-post
      try {
        await sendOrderConfirmationEmail({
          to: email.trim(),
          orderNumber,
          customerName,
          total,
          items: Array.from(itemGroups.values()).map((group) => {
            const product = productMap.get(group.productId)!;
            return {
              name: product.name,
              quantity: group.quantity,
              price: product.price,
            };
          }),
        });
      } catch (emailError) {
        // Logga fel men låt inte e-postfel stoppa webhook-processen
        console.error("Email sending error in webhook:", emailError);
      }

      // Skicka automatiskt varierade produktrekommendationer efter bekräftad beställning
      try {
        await sendOrderRecommendationsIfEligible({
          orderNumber,
          userId: orderUserId,
          email: email.trim(),
          customerName,
          stripeSessionId: session.id,
          paymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
          purchasedProductIds: [...quantities.keys()],
        });
      } catch (recError) {
        console.error("Post-order recommendation email error in webhook:", recError);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}
