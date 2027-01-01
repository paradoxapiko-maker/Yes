import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { sendOrderRecommendationsIfEligible } from "@/lib/emailMarketing";
import { ensureOrderSchema } from "@/lib/orders";

const FREE_SHIPPING_THRESHOLD = 299;

const SHIPPING_METHODS: Record<string, number> = {
  standard: 49,
  express: 129,
};

const PAYMENT_METHODS = ["card", "klarna", "swish", "paypal"] as const;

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
    const {
      email,
      firstName,
      lastName,
      phone,
      street,
      zip,
      city,
      country,
      paymentMethod,
      shippingMethod = "standard",
      userId,
      items,
    } = body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Varukorgen är tom" },
        { status: 400 }
      );
    }

    const normalizedItems = items.map((item: { product_id?: unknown; quantity?: unknown }) => ({
      productId: String(item?.product_id ?? ""),
      quantity: Number(item?.quantity),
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

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Välj en betalningsmetod" },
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

    const productIds = [...new Set(normalizedItems.map((item) => item.productId))];
    const placeholders = productIds.map(() => "?").join(",");
    const productsResult = await db.execute({
      sql: `SELECT id, name, slug, price, stock, is_active FROM products WHERE id IN (${placeholders})`,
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
        },
      ])
    );

    const quantities = new Map<string, number>();
    for (const item of normalizedItems) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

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

    const subtotal = [...quantities.entries()].reduce(
      (sum, [productId, quantity]) => sum + productMap.get(productId)!.price * quantity,
      0
    );
    // Testprodukten (1 kr) har fri frakt endast när varukorgen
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
    const total = subtotal + shipping;

    const imagesResult = await db.execute({
      sql: `SELECT product_id, url FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
      args: productIds,
    });
    const imageMap = new Map<string, string>();
    for (const row of imagesResult.rows) {
      const pid = row.product_id as string;
      if (!imageMap.has(pid)) imageMap.set(pid, row.url as string);
    }

    await ensureOrderSchema();

    const customerName = `${firstName} ${lastName}`.trim();
    let orderUserId: string;
    if (userId && typeof userId === "string") {
      const user = await db.execute({
        sql: `SELECT id FROM users WHERE id = ?`,
        args: [userId],
      });
      if (user.rows.length === 0) {
        return NextResponse.json({ error: "Användaren hittades inte" }, { status: 401 });
      }
      orderUserId = userId;
    } else {
      orderUserId = await getOrCreateCustomerUser(email, customerName);
    }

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
          payment_method
        ) VALUES (?, ?, ?, 'PENDING', 'UNPAID', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          orderId,
          orderNumber,
          orderUserId,
          subtotal,
          shipping,
          total,
          email.trim(),
          customerName,
          typeof phone === "string" ? phone.trim() : null,
          (street as string).trim(),
          (zip as string).trim(),
          (city as string).trim(),
          (country as string).trim(),
          paymentMethod,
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

    // Skicka orderbekräftelse direkt (får inte blockera/krascha utcheckningen vid e-postfel)
    try {
      await sendOrderConfirmationEmail({
        to: email.trim(),
        orderNumber,
        customerName,
        total,
        items: [...quantities.entries()].map(([productId, quantity]) => {
          const product = productMap.get(productId)!;
          return {
            name: product.name,
            quantity,
            price: product.price,
          };
        }),
      });
    } catch (emailErr) {
      console.error("Checkout order confirmation email failed:", emailErr);
    }

    // Skicka även post-purchase-rekommendationer om kunden samtyckt till marknadsföring
    void sendOrderRecommendationsIfEligible({
      orderNumber,
      userId: orderUserId,
      email: email.trim().toLowerCase(),
      customerName,
      purchasedProductIds: [...quantities.keys()],
    }).catch((recErr) => {
      console.error("Checkout post-purchase email failed:", recErr);
    });

    const response = NextResponse.json(
      { success: true, orderId, orderNumber, total },
      { status: 201 }
    );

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
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Något gick fel vid beställningen. Försök igen." },
      { status: 500 }
    );
  }
}
