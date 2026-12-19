import { db } from "@/lib/db";
import {
  getOrdersForCustomer,
  getTrackingUrl,
  type CustomerIdentity,
} from "@/lib/orders";
import type {
  Delivery,
  DeliveryEvent,
  DeliveryItem,
  DeliveryStatus,
  DeliveryTimelineStep,
  DeliveryWithDetails,
  Order,
  OrderStatus,
  OrderWithItems,
} from "@/types";

export const DELIVERY_STATUSES: DeliveryStatus[] = [
  "ORDER_RECEIVED",
  "PAYMENT_CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  ORDER_RECEIVED: "Beställning mottagen",
  PAYMENT_CONFIRMED: "Betalning bekräftad",
  PROCESSING: "Beställningen behandlas",
  SHIPPED: "Paketet har skickats",
  IN_TRANSIT: "Paketet är under transport",
  OUT_FOR_DELIVERY: "Paketet är ute för leverans",
  DELIVERED: "Levererat",
  CANCELLED: "Beställningen avbröts",
};

const STATUS_ORDER: DeliveryStatus[] = [
  "ORDER_RECEIVED",
  "PAYMENT_CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const ORDER_STATUS_FOR_DELIVERY: Record<DeliveryStatus, OrderStatus> = {
  ORDER_RECEIVED: "PENDING",
  PAYMENT_CONFIRMED: "PROCESSING",
  PROCESSING: "PROCESSING",
  SHIPPED: "SHIPPED",
  IN_TRANSIT: "SHIPPED",
  OUT_FOR_DELIVERY: "SHIPPED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
};

let ensureDeliverySchemaPromise: Promise<void> | null = null;

export function ensureDeliverySchema() {
  ensureDeliverySchemaPromise ??= (async () => {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS deliveries (
        id TEXT PRIMARY KEY,
        delivery_number TEXT UNIQUE NOT NULL,
        order_id TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'ORDER_RECEIVED',
        carrier TEXT,
        tracking_number TEXT,
        tracking_url TEXT,
        estimated_delivery TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      )
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS delivery_items (
        id TEXT PRIMARY KEY,
        delivery_id TEXT NOT NULL,
        order_item_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        name TEXT NOT NULL,
        image TEXT,
        price REAL NOT NULL,
        quantity INTEGER NOT NULL,
        FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
        FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE
      )
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS delivery_events (
        id TEXT PRIMARY KEY,
        delivery_id TEXT NOT NULL,
        status TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        location TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE
      )
    `);
    await db.execute(
      `CREATE INDEX IF NOT EXISTS idx_delivery_events_delivery ON delivery_events(delivery_id)`
    );
    const oiCols = await db.execute(`PRAGMA table_info(order_items)`);
    if (oiCols.rows.length > 0 && !oiCols.rows.some((r) => r.name === "sku")) {
      await db.execute(`ALTER TABLE order_items ADD COLUMN sku TEXT`);
    }
  })();
  return ensureDeliverySchemaPromise;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function mapDelivery(row: Record<string, unknown>): Delivery {
  return {
    id: row.id as string,
    delivery_number: row.delivery_number as string,
    order_id: row.order_id as string,
    status: row.status as DeliveryStatus,
    carrier: asString(row.carrier),
    tracking_number: asString(row.tracking_number),
    tracking_url: asString(row.tracking_url),
    estimated_delivery: asString(row.estimated_delivery),
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

function mapDeliveryItem(row: Record<string, unknown>): DeliveryItem {
  return {
    id: row.id as string,
    delivery_id: row.delivery_id as string,
    order_item_id: row.order_item_id as string,
    product_id: row.product_id as string,
    name: row.name as string,
    image: asString(row.image),
    price: asNumber(row.price),
    quantity: Number(row.quantity) || 0,
    product_slug: asString(row.product_slug),
    color: asString(row.color),
    size: asString(row.size),
  };
}

function mapDeliveryEvent(row: Record<string, unknown>): DeliveryEvent {
  return {
    id: row.id as string,
    delivery_id: row.delivery_id as string,
    status: row.status as DeliveryStatus,
    title: row.title as string,
    description: asString(row.description),
    location: asString(row.location),
    created_at: row.created_at as string,
  };
}

function generateDeliveryNumber(): string {
  const time = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `DLV-${time}-${random}`;
}

function initialStatusForOrder(order: Order): DeliveryStatus {
  if (order.status === "CANCELLED") return "CANCELLED";
  if (order.status === "DELIVERED") return "DELIVERED";
  if (order.status === "SHIPPED") return "SHIPPED";
  if (order.status === "PROCESSING") return "PROCESSING";
  if (order.status === "CONFIRMED") return "PAYMENT_CONFIRMED";
  
  // For PENDING orders, check payment status
  if (order.status === "PENDING") {
    if (order.payment_status === "PAID") {
      return "PAYMENT_CONFIRMED";
    }
    return "ORDER_RECEIVED";
  }
  
  // Default fallback
  return "PROCESSING";
}

async function insertDeliveryEvent(
  deliveryId: string,
  status: DeliveryStatus,
  options: { title?: string; description?: string | null; location?: string | null; date?: string | null } = {}
) {
  await db.execute({
    sql: `INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
          VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))`,
    args: [
      crypto.randomUUID(),
      deliveryId,
      status,
      options.title ?? DELIVERY_STATUS_LABELS[status],
      options.description ?? null,
      options.location ?? null,
      options.date ?? null,
    ],
  });
}

/**
 * Skapar en leverans (med unikt leveransnummer) för en order om den inte
 * redan finns. Idempotent – säker att anropa flera gånger.
 */
export async function createDeliveryForOrder(
  order: OrderWithItems
): Promise<Delivery | null> {
  await ensureDeliverySchema();

  const existing = await db.execute({
    sql: `SELECT * FROM deliveries WHERE order_id = ? LIMIT 1`,
    args: [order.id],
  });
  if (existing.rows.length > 0) {
    return mapDelivery(existing.rows[0] as unknown as Record<string, unknown>);
  }

  const status = initialStatusForOrder(order);
  const deliveryId = crypto.randomUUID();
  let assignedDeliveryNumber = "";

  for (let attempt = 0; attempt < 5; attempt++) {
    const deliveryNumber = generateDeliveryNumber();
    try {
      await db.execute({
        sql: `INSERT INTO deliveries (id, delivery_number, order_id, status, carrier, tracking_number, tracking_url, estimated_delivery, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
        args: [
          deliveryId,
          deliveryNumber,
          order.id,
          status,
          order.carrier,
          order.tracking_number,
          order.tracking_url ?? getTrackingUrl(order),
          order.estimated_delivery,
          order.created_at,
        ],
      });
      assignedDeliveryNumber = deliveryNumber;
      break;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/unique/i.test(message) || attempt === 4) throw error;
    }
  }

  for (let i = 0; i < order.items.length; i++) {
    const item = order.items[i];
    await db.execute({
      sql: `INSERT INTO delivery_items (id, delivery_id, order_item_id, product_id, name, image, price, quantity)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(),
        deliveryId,
        item.id,
        item.product_id,
        item.name,
        item.image,
        item.price,
        item.quantity,
      ],
    });
    if (assignedDeliveryNumber) {
      const itemSku =
        order.items.length === 1
          ? assignedDeliveryNumber
          : `${assignedDeliveryNumber}-${i + 1}`;
      await db.execute({
        sql: `UPDATE order_items SET sku = ? WHERE id = ? AND (sku IS NULL OR sku = '')`,
        args: [itemSku, item.id],
      });
    }
  }

  await insertDeliveryEvent(deliveryId, "ORDER_RECEIVED", {
    description: "Vi har tagit emot din beställning.",
    date: order.created_at,
  });
  if (order.payment_status === "PAID") {
    await insertDeliveryEvent(deliveryId, "PAYMENT_CONFIRMED", {
      description: "Din betalning har bekräftats.",
      date: order.created_at,
    });
  }
  if (status !== "ORDER_RECEIVED" && status !== "PAYMENT_CONFIRMED") {
    const reached = STATUS_ORDER.indexOf(status);
    for (const step of STATUS_ORDER.slice(2, reached + 1)) {
      const date =
        step === "DELIVERED"
          ? (order.delivered_at ?? order.updated_at)
          : step === "SHIPPED" || step === "IN_TRANSIT" || step === "OUT_FOR_DELIVERY"
            ? (order.shipped_at ?? order.updated_at)
            : order.updated_at;
      await insertDeliveryEvent(deliveryId, step, {
        description:
          step === "SHIPPED" && order.tracking_number
            ? `Spårningsnummer: ${order.tracking_number}`
            : null,
        location: order.carrier ?? null,
        date,
      });
    }
  }

  const created = await db.execute({
    sql: `SELECT * FROM deliveries WHERE id = ? LIMIT 1`,
    args: [deliveryId],
  });
  return mapDelivery(created.rows[0] as unknown as Record<string, unknown>);
}

export function buildDeliveryTimeline(
  delivery: Delivery,
  events: DeliveryEvent[]
): DeliveryTimelineStep[] {
  if (delivery.status === "CANCELLED") {
    return [
      {
        key: "ORDER_RECEIVED",
        title: DELIVERY_STATUS_LABELS.ORDER_RECEIVED,
        description: "Vi har tagit emot din beställning.",
        date: delivery.created_at,
        location: null,
        done: true,
        current: false,
      },
      {
        key: "CANCELLED",
        title: DELIVERY_STATUS_LABELS.CANCELLED,
        description: "Beställningen avbröts innan leverans.",
        date: delivery.updated_at,
        location: null,
        done: true,
        current: true,
      },
    ];
  }

  const currentIndex = STATUS_ORDER.indexOf(delivery.status);
  const latestEventByStatus = new Map<DeliveryStatus, DeliveryEvent>();
  for (const event of events) {
    latestEventByStatus.set(event.status, event);
  }

  return STATUS_ORDER.map((key, index) => {
    const event = latestEventByStatus.get(key);
    const done = index <= currentIndex && currentIndex !== -1;
    return {
      key,
      title: event?.title ?? DELIVERY_STATUS_LABELS[key],
      description: event?.description ?? null,
      date: event?.created_at ?? null,
      location: event?.location ?? null,
      done,
      current: index === currentIndex,
    };
  });
}

export interface UpdateDeliveryStatusInput {
  status: DeliveryStatus;
  description?: string | null;
  location?: string | null;
  trackingNumber?: string | null;
  carrier?: string | null;
  estimatedDelivery?: string | null;
}

export async function updateDeliveryStatus(
  deliveryNumber: string,
  input: UpdateDeliveryStatusInput
): Promise<Delivery | null> {
  await ensureDeliverySchema();

  const result = await db.execute({
    sql: `SELECT * FROM deliveries WHERE delivery_number = ? LIMIT 1`,
    args: [deliveryNumber],
  });
  if (result.rows.length === 0) return null;

  const delivery = mapDelivery(result.rows[0] as unknown as Record<string, unknown>);
  const now = new Date().toISOString();

  const carrier = input.carrier ?? delivery.carrier;
  const trackingNumber = input.trackingNumber ?? delivery.tracking_number;
  const trackingUrl = getTrackingUrl({
    tracking_number: trackingNumber,
    carrier,
    tracking_url: delivery.tracking_url,
  });
  const estimatedDelivery = input.estimatedDelivery ?? delivery.estimated_delivery;
  const shippedAt =
    (["SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"].includes(input.status) &&
     ["ORDER_RECEIVED", "PAYMENT_CONFIRMED", "PROCESSING"].includes(delivery.status))
      ? now
      : null;
  const deliveredAt = input.status === "DELIVERED" ? now : null;

  await db.execute({
    sql: `UPDATE deliveries SET
            status = ?,
            carrier = ?,
            tracking_number = ?,
            tracking_url = ?,
            estimated_delivery = ?,
            updated_at = datetime('now')
          WHERE id = ?`,
    args: [
      input.status,
      carrier,
      trackingNumber,
      trackingUrl,
      estimatedDelivery,
      delivery.id,
    ],
  });

  await insertDeliveryEvent(delivery.id, input.status, {
    description: input.description ?? null,
    location: input.location ?? null,
  });

  // Validate status transition - don't allow skipping steps or going backwards
  const currentIndex = STATUS_ORDER.indexOf(delivery.status);
  const newIndex = STATUS_ORDER.indexOf(input.status);
  
  if (currentIndex !== -1 && newIndex !== -1) {
    // Don't allow going backwards unless to CANCELLED
    if (newIndex < currentIndex && input.status !== "CANCELLED") {
      throw new Error("Kan inte gå tillbaka till tidigare status");
    }
    
    // Don't allow skipping more than one step (except to CANCELLED or DELIVERED)
    if (newIndex > currentIndex + 1 && input.status !== "CANCELLED" && input.status !== "DELIVERED") {
      throw new Error("Kan inte hoppa över steg i leveransprocessen");
    }
  }

  const orderStatus = ORDER_STATUS_FOR_DELIVERY[input.status];
  if (orderStatus) {
    await db.execute({
      sql: `UPDATE orders SET
              status = ?,
              carrier = ?,
              tracking_number = ?,
              tracking_url = ?,
              estimated_delivery = ?,
              shipped_at = COALESCE(shipped_at, ?),
              delivered_at = COALESCE(delivered_at, ?),
              updated_at = datetime('now')
            WHERE id = ?`,
      args: [
        orderStatus,
        carrier,
        trackingNumber,
        trackingUrl,
        estimatedDelivery,
        shippedAt,
        deliveredAt,
        delivery.order_id,
      ],
    });
  }

  const updated = await db.execute({
    sql: `SELECT * FROM deliveries WHERE id = ? LIMIT 1`,
    args: [delivery.id],
  });
  return mapDelivery(updated.rows[0] as unknown as Record<string, unknown>);
}

export async function getDeliveryByNumber(
  deliveryNumber: string
): Promise<Delivery | null> {
  await ensureDeliverySchema();
  const code = deliveryNumber.trim();
  const result = await db.execute({
    sql: `SELECT * FROM deliveries
          WHERE UPPER(delivery_number) = UPPER(?)
             OR order_id IN (SELECT order_id FROM order_items WHERE UPPER(sku) = UPPER(?))
          LIMIT 1`,
    args: [code, code],
  });
  if (result.rows.length === 0) return null;
  return mapDelivery(result.rows[0] as unknown as Record<string, unknown>);
}

/**
 * Synkroniserar spårningsnummer från `orders` → `deliveries` om någon kör
 * `UPDATE orders SET tracking_number = '...'` direkt i SQL Console.
 */
async function syncTrackingFromOrder(
  delivery: Delivery,
  orderTrackingNumber: string | null,
  orderCarrier: string | null
): Promise<void> {
  const incoming = orderTrackingNumber?.trim() || null;
  if (!incoming || incoming === delivery.tracking_number) return;

  const carrier = orderCarrier?.trim() || delivery.carrier;
  const trackingUrl = getTrackingUrl({
    tracking_number: incoming,
    carrier,
    tracking_url: null,
  });

  await db.execute({
    sql: `UPDATE deliveries
          SET tracking_number = ?, carrier = ?, tracking_url = ?, updated_at = datetime('now')
          WHERE id = ?`,
    args: [incoming, carrier, trackingUrl, delivery.id],
  });
  await db.execute({
    sql: `UPDATE orders SET tracking_url = ? WHERE id = ?`,
    args: [trackingUrl, delivery.order_id],
  });
  delivery.tracking_number = incoming;
  delivery.carrier = carrier;
  delivery.tracking_url = trackingUrl;
}

export interface DeliveryLookupOrder {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total: number;
  customer_name: string | null;
  customer_email: string | null;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  created_at: string;
}

export interface DeliveryLookupResult {
  delivery: Delivery;
  status_label: string;
  order: DeliveryLookupOrder | null;
  items: DeliveryItem[];
}

/**
 * Slår upp en leverans via artikel-/leveransnummer (t.ex. DLV-MXF5G9XE-W7CA)
 * tillsammans med kopplad order och exakt vilka beställda produkter som ingår.
 */
export async function getDeliveryDetailsByNumber(
  deliveryNumber: string
): Promise<DeliveryLookupResult | null> {
  const delivery = await getDeliveryByNumber(deliveryNumber);
  if (!delivery) return null;

  const [orderResult, itemsResult] = await Promise.all([
    db.execute({
      sql: `SELECT id, order_number, status, payment_status, total, customer_name, customer_email, carrier, tracking_number, tracking_url, created_at
            FROM orders WHERE id = ? LIMIT 1`,
      args: [delivery.order_id],
    }),
    db.execute({
      sql: `SELECT di.*, p.slug AS product_slug, p.color, p.size
            FROM delivery_items di
            LEFT JOIN products p ON p.id = di.product_id
            WHERE di.delivery_id = ?
            ORDER BY di.id ASC`,
      args: [delivery.id],
    }),
  ]);

  const orderRow = orderResult.rows[0] as unknown as Record<string, unknown> | undefined;
  const order: DeliveryLookupOrder | null = orderRow
    ? {
        id: orderRow.id as string,
        order_number: orderRow.order_number as string,
        status: orderRow.status as string,
        payment_status: orderRow.payment_status as string,
        total: asNumber(orderRow.total),
        customer_name: asString(orderRow.customer_name),
        customer_email: asString(orderRow.customer_email),
        carrier: asString(orderRow.carrier),
        tracking_number: asString(orderRow.tracking_number),
        tracking_url: asString(orderRow.tracking_url),
        created_at: orderRow.created_at as string,
      }
    : null;

  const items = (itemsResult.rows as unknown as Record<string, unknown>[]).map(
    mapDeliveryItem
  );

  if (order) {
    await syncTrackingFromOrder(delivery, order.tracking_number, order.carrier);
    order.tracking_url = delivery.tracking_url;
  }

  return {
    delivery,
    status_label: DELIVERY_STATUS_LABELS[delivery.status] ?? delivery.status,
    order,
    items,
  };
}

export interface LinkDeliveryReferenceInput {
  deliveryNumber: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  orderNumber?: string | null;
}

export type LinkDeliveryReferenceResponse =
  | { ok: true; data: DeliveryLookupResult; message: string }
  | { ok: false; error: string; status: number };

/**
 * Kopplar ett spårningsnummer och/eller ett befintligt ordernummer (t.ex. SN-...)
 * till den leverans som identifierats via artikel-/leveransnummer (t.ex. DLV-...).
 */
export async function linkDeliveryReference(
  input: LinkDeliveryReferenceInput
): Promise<LinkDeliveryReferenceResponse> {
  await ensureDeliverySchema();

  const deliveryNumber = input.deliveryNumber.trim();
  const trackingNumber = input.trackingNumber?.trim() || null;
  const carrierInput = input.carrier?.trim() || null;
  const orderNumber = input.orderNumber?.trim() || null;

  if (!deliveryNumber) {
    return { ok: false, error: "Ange ett artikel-/leveransnummer (DLV-...).", status: 400 };
  }
  if (!trackingNumber && !orderNumber) {
    return {
      ok: false,
      error: "Ange antingen ett spårningsnummer eller ett ordernummer.",
      status: 400,
    };
  }

  const delivery = await getDeliveryByNumber(deliveryNumber);
  if (!delivery) {
    return {
      ok: false,
      error: `Ingen leverans hittades med numret "${deliveryNumber}".`,
      status: 404,
    };
  }

  let activeOrderId = delivery.order_id;
  const updates: string[] = [];

  if (orderNumber) {
    const orderRes = await db.execute({
      sql: `SELECT id, order_number FROM orders WHERE UPPER(order_number) = UPPER(?) LIMIT 1`,
      args: [orderNumber],
    });
    if (orderRes.rows.length === 0) {
      return {
        ok: false,
        error: `Ordernumret "${orderNumber}" hittades inte i databasen.`,
        status: 404,
      };
    }

    const targetOrderId = orderRes.rows[0].id as string;
    const targetOrderNumber = orderRes.rows[0].order_number as string;

    if (targetOrderId !== delivery.order_id) {
      const conflict = await db.execute({
        sql: `SELECT delivery_number FROM deliveries WHERE order_id = ? AND id != ? LIMIT 1`,
        args: [targetOrderId, delivery.id],
      });
      if (conflict.rows.length > 0) {
        return {
          ok: false,
          error: `Order ${targetOrderNumber} är redan kopplad till leverans ${conflict.rows[0].delivery_number as string}.`,
          status: 409,
        };
      }

      await db.execute({
        sql: `UPDATE deliveries SET order_id = ?, updated_at = datetime('now') WHERE id = ?`,
        args: [targetOrderId, delivery.id],
      });

      // Synkronisera delivery_items med den nya orderns orderrader
      await db.execute({
        sql: `DELETE FROM delivery_items WHERE delivery_id = ?`,
        args: [delivery.id],
      });
      const orderItems = await db.execute({
        sql: `SELECT id, product_id, name, image, price, quantity FROM order_items WHERE order_id = ?`,
        args: [targetOrderId],
      });
      for (const row of orderItems.rows) {
        await db.execute({
          sql: `INSERT INTO delivery_items (id, delivery_id, order_item_id, product_id, name, image, price, quantity)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            crypto.randomUUID(),
            delivery.id,
            row.id as string,
            row.product_id as string,
            row.name as string,
            (row.image as string | null) ?? null,
            asNumber(row.price),
            Number(row.quantity) || 1,
          ],
        });
      }

      await insertDeliveryEvent(delivery.id, delivery.status, {
        title: "Leverans omkopplad",
        description: `Kopplad till order ${targetOrderNumber}.`,
      });

      activeOrderId = targetOrderId;
      updates.push(`kopplad till order ${targetOrderNumber}`);
    } else {
      updates.push(`redan kopplad till order ${targetOrderNumber}`);
    }
  }

  if (trackingNumber) {
    const carrier = carrierInput || delivery.carrier;
    const trackingUrl = getTrackingUrl({
      tracking_number: trackingNumber,
      carrier,
      tracking_url: null,
    });

    await db.execute({
      sql: `UPDATE deliveries
            SET tracking_number = ?, carrier = ?, tracking_url = ?, updated_at = datetime('now')
            WHERE id = ?`,
      args: [trackingNumber, carrier, trackingUrl, delivery.id],
    });

    await db.execute({
      sql: `UPDATE orders
            SET tracking_number = ?, carrier = ?, tracking_url = ?, updated_at = datetime('now')
            WHERE id = ?`,
      args: [trackingNumber, carrier, trackingUrl, activeOrderId],
    });

    await insertDeliveryEvent(delivery.id, delivery.status, {
      title: "Spårningsnummer uppdaterat",
      description: `Spårningsnummer: ${trackingNumber}${carrier ? ` (${carrier})` : ""}`,
      location: carrier ?? null,
    });

    updates.push(`spårningsnummer ${trackingNumber} sparat`);
  }

  const updated = await getDeliveryDetailsByNumber(delivery.delivery_number);
  if (!updated) {
    return { ok: false, error: "Kunde inte läsa tillbaka uppdaterad leverans.", status: 500 };
  }

  return {
    ok: true,
    data: updated,
    message: `${delivery.delivery_number} har uppdaterats (${updates.join(", ")}).`,
  };
}

/**
 * Hämtar alla leveranser för en kund (via orders-identitet).
 * Skapar automatiskt leverans för eventuella äldre ordrar som saknar en.
 */
export async function getDeliveriesForCustomer(
  identity: CustomerIdentity
): Promise<DeliveryWithDetails[]> {
  await ensureDeliverySchema();

  const orders = await getOrdersForCustomer(identity);
  for (const order of orders) {
    await createDeliveryForOrder(order);
  }

  const orderIds = orders.map((order) => order.id);
  if (orderIds.length === 0) return [];

  const placeholders = orderIds.map(() => "?").join(",");
  const deliveriesResult = await db.execute({
    sql: `SELECT * FROM deliveries WHERE order_id IN (${placeholders}) ORDER BY created_at DESC`,
    args: orderIds,
  });
  const deliveries = (deliveriesResult.rows as unknown as Record<string, unknown>[]).map(mapDelivery);
  if (deliveries.length === 0) return [];

  const deliveryIds = deliveries.map((d) => d.id);
  const dp = deliveryIds.map(() => "?").join(",");

  const itemsResult = await db.execute({
    sql: `
      SELECT di.*, p.slug AS product_slug, p.color, p.size
      FROM delivery_items di
      LEFT JOIN products p ON p.id = di.product_id
      WHERE di.delivery_id IN (${dp})
      ORDER BY di.id ASC
    `,
    args: deliveryIds,
  });
  const itemsByDelivery = new Map<string, DeliveryItem[]>();
  for (const row of itemsResult.rows as unknown as Record<string, unknown>[]) {
    const item = mapDeliveryItem(row);
    const list = itemsByDelivery.get(item.delivery_id) ?? [];
    list.push(item);
    itemsByDelivery.set(item.delivery_id, list);
  }

  const eventsResult = await db.execute({
    sql: `SELECT * FROM delivery_events WHERE delivery_id IN (${dp}) ORDER BY created_at ASC`,
    args: deliveryIds,
  });
  const eventsByDelivery = new Map<string, DeliveryEvent[]>();
  for (const row of eventsResult.rows as unknown as Record<string, unknown>[]) {
    const event = mapDeliveryEvent(row);
    const list = eventsByDelivery.get(event.delivery_id) ?? [];
    list.push(event);
    eventsByDelivery.set(event.delivery_id, list);
  }

  const orderById = new Map<string, Order>(orders.map((o) => [o.id, o]));

  // Sync delivery status from orders.delivery_status (set via SQL Console)
  const labelToStatus = new Map<string, DeliveryStatus>(
    (Object.entries(DELIVERY_STATUS_LABELS) as [DeliveryStatus, string][]).map(([k, v]) => [v.toLowerCase(), k])
  );

  const result = [];
  for (const delivery of deliveries) {
    const order = orderById.get(delivery.order_id)!;
    const dbLabel = order.delivery_status?.trim().toLowerCase();
    const mapped = dbLabel ? labelToStatus.get(dbLabel) : undefined;
    if (mapped && mapped !== delivery.status) {
      await db.execute({
        sql: `UPDATE deliveries SET status = ?, updated_at = datetime('now') WHERE id = ?`,
        args: [mapped, delivery.id],
      });
      await insertDeliveryEvent(delivery.id, mapped, { description: null });
      delivery.status = mapped;
    }
    await syncTrackingFromOrder(delivery, order.tracking_number, order.carrier);
    const events = eventsByDelivery.get(delivery.id) ?? [];
    result.push({
      ...delivery,
      order,
      items: itemsByDelivery.get(delivery.id) ?? [],
      events,
      timeline: buildDeliveryTimeline(delivery, events),
    });
  }
  return result;
}
