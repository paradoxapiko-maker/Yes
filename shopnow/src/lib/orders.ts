import { db } from "@/lib/db";
import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderTrackingEvent,
  OrderWithItems,
  PaymentMethod,
  PaymentStatus,
} from "@/types";

const ORDER_EXTRA_COLUMNS = [
  "customer_email TEXT",
  "customer_name TEXT",
  "customer_phone TEXT",
  "shipping_street TEXT",
  "shipping_zip TEXT",
  "shipping_city TEXT",
  "shipping_country TEXT",
  "payment_method TEXT",
  "tracking_number TEXT",
  "carrier TEXT",
  "tracking_url TEXT",
  "estimated_delivery TEXT",
  "shipped_at TEXT",
  "delivered_at TEXT",
  "delivery_status TEXT",
  "stripe_session_id TEXT",
  "payment_intent_id TEXT",
];

let ensureOrderSchemaPromise: Promise<void> | null = null;

export function ensureOrderSchema() {
  ensureOrderSchemaPromise ??= (async () => {
    for (const column of ORDER_EXTRA_COLUMNS) {
      try {
        await db.execute(`ALTER TABLE orders ADD COLUMN ${column}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!/duplicate column/i.test(message)) throw error;
      }
    }
  })();
  return ensureOrderSchemaPromise;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function mapOrder(row: Record<string, unknown>): Order {
  return {
    id: row.id as string,
    order_number: row.order_number as string,
    user_id: row.user_id as string,
    status: row.status as OrderStatus,
    payment_status: row.payment_status as PaymentStatus,
    subtotal: asNumber(row.subtotal),
    shipping: asNumber(row.shipping),
    total: asNumber(row.total),
    customer_email: asString(row.customer_email),
    customer_name: asString(row.customer_name),
    customer_phone: asString(row.customer_phone),
    shipping_street: asString(row.shipping_street),
    shipping_zip: asString(row.shipping_zip),
    shipping_city: asString(row.shipping_city),
    shipping_country: asString(row.shipping_country),
    payment_method: asString(row.payment_method) as PaymentMethod | null,
    tracking_number: asString(row.tracking_number),
    carrier: asString(row.carrier),
    tracking_url: asString(row.tracking_url),
    estimated_delivery: asString(row.estimated_delivery),
    shipped_at: asString(row.shipped_at),
    delivered_at: asString(row.delivered_at),
    delivery_status: asString(row.delivery_status),
    stripe_session_id: asString(row.stripe_session_id),
    payment_intent_id: asString(row.payment_intent_id),
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

function mapOrderItem(row: Record<string, unknown>): OrderItem {
  return {
    id: row.id as string,
    order_id: row.order_id as string,
    product_id: row.product_id as string,
    name: row.name as string,
    image: asString(row.image_url) ?? asString(row.image),
    price: asNumber(row.price),
    quantity: Number(row.quantity) || 0,
    total: asNumber(row.total),
    product_slug: asString(row.product_slug),
    color: asString(row.color),
    size: asString(row.size),
  };
}

async function attachItems(orders: Order[]): Promise<OrderWithItems[]> {
  if (orders.length === 0) return [];

  const orderIds = orders.map((order) => order.id);
  const placeholders = orderIds.map(() => "?").join(",");
  const itemsResult = await db.execute({
    sql: `
      SELECT
        oi.id,
        oi.order_id,
        oi.product_id,
        oi.name,
        COALESCE(
          oi.image,
          (SELECT pi.url FROM product_images pi WHERE pi.product_id = oi.product_id ORDER BY pi.sort_order ASC LIMIT 1)
        ) AS image_url,
        oi.price,
        oi.quantity,
        oi.total,
        p.slug AS product_slug,
        p.color,
        p.size
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id IN (${placeholders})
      ORDER BY oi.id ASC
    `,
    args: orderIds,
  });

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const row of itemsResult.rows as unknown as Record<string, unknown>[]) {
    const item = mapOrderItem(row);
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) ?? [],
  }));
}

export interface CustomerIdentity {
  userId?: string | null;
  email?: string | null;
}

function identityWhere(identity: CustomerIdentity) {
  const conditions: string[] = [];
  const args: string[] = [];

  if (identity.userId) {
    conditions.push("user_id = ?");
    args.push(identity.userId);
  }
  if (identity.email) {
    conditions.push("customer_email = ?");
    args.push(identity.email.toLowerCase());
  }

  return { where: conditions.length > 0 ? `(${conditions.join(" OR ")})` : null, args };
}

export async function getOrdersForCustomer(
  identity: CustomerIdentity,
  status?: OrderStatus | null
): Promise<OrderWithItems[]> {
  await ensureOrderSchema();
  const { where, args } = identityWhere(identity);
  if (!where) return [];

  const statusFilter = status ? " AND status = ?" : "";
  const queryArgs = status ? [...args, status] : args;

  const result = await db.execute({
    sql: `
      SELECT *
      FROM orders
      WHERE ${where}${statusFilter}
      ORDER BY created_at DESC
      LIMIT 100
    `,
    args: queryArgs,
  });

  const orders = (result.rows as unknown as Record<string, unknown>[]).map(mapOrder);
  return attachItems(orders);
}

export async function getOrderForCustomer(
  orderId: string,
  identity: CustomerIdentity
): Promise<OrderWithItems | null> {
  await ensureOrderSchema();
  const { where, args } = identityWhere(identity);
  if (!where) return null;

  const result = await db.execute({
    sql: `
      SELECT *
      FROM orders
      WHERE id = ? AND ${where}
      LIMIT 1
    `,
    args: [orderId, ...args],
  });

  if (result.rows.length === 0) return null;
  const [order] = await attachItems([(result.rows[0] as unknown as Record<string, unknown>)].map(mapOrder));
  return order ?? null;
}

export async function getOrderByIdentifier(
  identifier: { orderId?: string | null; orderNumber?: string | null },
  identity: CustomerIdentity
): Promise<OrderWithItems | null> {
  await ensureOrderSchema();
  const { where, args } = identityWhere(identity);
  if (!where) return null;

  const orderClause = identifier.orderId
    ? "id = ?"
    : identifier.orderNumber
      ? "order_number = ?"
      : null;
  const identifierValue = identifier.orderId ?? identifier.orderNumber;
  if (!orderClause || !identifierValue) return null;

  const result = await db.execute({
    sql: `
      SELECT *
      FROM orders
      WHERE ${orderClause} AND ${where}
      LIMIT 1
    `,
    args: [identifierValue, ...args],
  });

  if (result.rows.length === 0) return null;
  const [order] = await attachItems([(result.rows[0] as unknown as Record<string, unknown>)].map(mapOrder));
  return order ?? null;
}

export function parseDbDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const normalized = value.includes("T") ? value : value.replace(" ", "T") + "Z";
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatSwedishDate(value: string | null | undefined): string {
  const date = parseDbDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("sv-SE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatSwedishDateTime(value: string | null | undefined): string {
  const date = parseDbDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("sv-SE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getOrderStatusLabel(order: Pick<Order, "status" | "payment_status">): string {
  if (order.status === "PENDING" && order.payment_status === "UNPAID") {
    return "Väntar på betalning";
  }

  const labels: Record<OrderStatus, string> = {
    PENDING: "Behandlas",
    CONFIRMED: "Bekräftad",
    PROCESSING: "Behandlas",
    SHIPPED: "Skickad",
    DELIVERED: "Levererad",
    CANCELLED: "Avbruten",
  };

  return labels[order.status] ?? order.status;
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  const labels: Record<PaymentStatus, string> = {
    UNPAID: "Obetald",
    PAID: "Betald",
    REFUNDED: "Återbetald",
  };
  return labels[status] ?? status;
}

export function getPaymentMethodLabel(method: PaymentMethod | null): string {
  const labels: Record<PaymentMethod, string> = {
    card: "Kortbetalning",
    klarna: "Klarna",
    swish: "Swish",
    paypal: "PayPal",
  };
  return method ? labels[method] ?? method : "—";
}

export function getCarrierLabel(carrier: string | null): string {
  if (!carrier) return "PostNord";
  if (/postnord/i.test(carrier)) return "PostNord";
  if (/dhl/i.test(carrier)) return "DHL";
  if (/bring/i.test(carrier)) return "Bring";
  return carrier;
}

export function getTrackingUrl(order: Pick<Order, "tracking_number" | "carrier" | "tracking_url">): string | null {
  if (order.tracking_url) return order.tracking_url;
  if (!order.tracking_number) return null;

  const carrier = getCarrierLabel(order.carrier).toLowerCase();
  const number = encodeURIComponent(order.tracking_number);

  if (carrier.includes("dhl")) {
    return `https://www.dhl.com/se-en/home/tracking/tracking-express.html?submit=1&tracking-id=${number}`;
  }
  if (carrier.includes("bring")) {
    return `https://www.bring.no/sporing/${number}`;
  }
  return `https://tracking.postnord.com/tracking.html?id=${number}`;
}

export function buildTrackingTimeline(order: Order): OrderTrackingEvent[] {
  if (order.status === "CANCELLED") {
    return [
      {
        key: "received",
        title: "Order mottagen",
        description: "Din beställning registrerades i systemet.",
        date: order.created_at,
        done: true,
      },
      {
        key: "cancelled",
        title: "Order avbruten",
        description: "Beställningen avbröts innan den skickades.",
        date: order.updated_at,
        done: true,
      },
    ];
  }

  const shippedDate = order.shipped_at ?? (order.status === "SHIPPED" || order.status === "DELIVERED" ? order.updated_at : null);
  const deliveredDate = order.delivered_at ?? (order.status === "DELIVERED" ? order.updated_at : null);

  return [
    {
      key: "received",
      title: "Order mottagen",
      description: "Vi har tagit emot din beställning.",
      date: order.created_at,
      done: true,
    },
    {
      key: "processing",
      title: "Order behandlas",
      description:
        order.payment_status === "UNPAID"
          ? "Betalningen behöver slutföras innan ordern kan behandlas."
          : "Vi plockar och kontrollerar dina artiklar.",
      date: order.status !== "PENDING" ? order.updated_at : null,
      done: order.status !== "PENDING",
    },
    {
      key: "shipped",
      title: "Paket skickat",
      description: order.tracking_number
        ? `Spårningsnummer: ${order.tracking_number}`
        : "Spårningsnummer genereras när paketet lämnar lagret.",
      date: shippedDate,
      location: order.carrier ? getCarrierLabel(order.carrier) : null,
      done: order.status === "SHIPPED" || order.status === "DELIVERED",
    },
    {
      key: "delivered",
      title: "Levererad",
      description: "Paketet har levererats till dig.",
      date: deliveredDate,
      done: order.status === "DELIVERED",
    },
  ];
}
