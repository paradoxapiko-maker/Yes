import crypto from "crypto";
import { db } from "@/lib/db";
import { getAbandonedCartDelayMinutes } from "@/lib/marketingConfig";

export type CustomerSegment =
  | "new_customers"
  | "returning_customers"
  | "purchased_customers"
  | "abandoned_cart";

export type CustomerActivityEventType =
  | "category_view"
  | "product_view"
  | "wishlist_add"
  | "cart_add"
  | "cart_update";

export interface CustomerInterestProfile {
  preferredCategorySlugs: string[];
  viewedProductIds: string[];
  purchasedCategorySlugs: string[];
  purchasedProductIds: string[];
  hasPersonalSignals: boolean;
}

export interface AbandonedCartItemSnapshot {
  product_id: string;
  name: string;
  slug?: string | null;
  price: number;
  image?: string | null;
  quantity: number;
  categoryName?: string | null;
  categorySlug?: string | null;
}

export interface AbandonedCartCandidate {
  userId: string;
  email: string;
  customerName: string | null;
  unsubscribeToken: string;
  items: AbandonedCartItemSnapshot[];
  subtotalSek: number;
  cartHash: string;
  updatedAt: string;
}

export interface CustomerSegmentClassificationInput {
  marketingOptIn: boolean;
  isUnsubscribed: boolean;
  createdAt?: string | null;
  welcomeSentAt?: string | null;
  lastLoginEmailAt?: string | null;
  lastCampaignEmailAt?: string | null;
  paidOrderCount: number;
  hasAbandonedCart: boolean;
  nowMs?: number;
}

const PERSONALIZATION_SCHEMA_VERSION = 1;
const NEW_CUSTOMER_WINDOW_MS = 14 * 24 * 60 * 60 * 1000; // 14 dagar

const globalForPersonalization = globalThis as typeof globalThis & {
  __customerPersonalizationSchemaVersion?: number;
};

/**
 * Skapar fristående tilläggstabeller för kundaktivitet och övergivna varukorgar
 * utan att påverka befintliga tabeller (users, orders, products, cart_items).
 *
 * Inputs: none.
 * Output: Promise<void>.
 * Failure modes: throws if the database connection fails.
 */
export async function ensureCustomerPersonalizationTables(): Promise<void> {
  if (
    globalForPersonalization.__customerPersonalizationSchemaVersion ===
    PERSONALIZATION_SCHEMA_VERSION
  ) {
    return;
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS customer_activity_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      product_id TEXT,
      product_slug TEXT,
      category_slug TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_customer_activity_user_created
    ON customer_activity_events (user_id, created_at DESC)
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS abandoned_cart_snapshots (
      user_id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      customer_name TEXT,
      items_json TEXT NOT NULL,
      subtotal_sek REAL NOT NULL DEFAULT 0,
      cart_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_reminded_at TEXT,
      reminded_cart_hash TEXT
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_abandoned_cart_updated
    ON abandoned_cart_snapshots (updated_at DESC)
  `);

  globalForPersonalization.__customerPersonalizationSchemaVersion =
    PERSONALIZATION_SCHEMA_VERSION;
}

/**
 * Ren klassificeringsfunktion som segmenterar en kund i en av Nowestes fyra
 * marknadsföringsgrupper — och returnerar `null` om kunden saknar samtycke
 * eller har avregistrerat sig.
 *
 * Inputs: `CustomerSegmentClassificationInput`.
 * Output: `CustomerSegment | null`.
 * Failure modes: none (pure function).
 */
export function classifyCustomerSegment(
  input: CustomerSegmentClassificationInput
): CustomerSegment | null {
  // Avregistrerade eller kunder utan giltigt samtycke inkluderas aldrig
  if (!input.marketingOptIn || input.isUnsubscribed) {
    return null;
  }

  if (input.hasAbandonedCart) {
    return "abandoned_cart";
  }

  if (input.paidOrderCount > 0) {
    return "purchased_customers";
  }

  const nowMs = input.nowMs ?? Date.now();
  const createdMs = input.createdAt ? Date.parse(input.createdAt) : Number.NaN;
  const isRecentlyRegistered =
    Number.isFinite(createdMs) && nowMs - createdMs <= NEW_CUSTOMER_WINDOW_MS;

  if (
    !input.welcomeSentAt ||
    (isRecentlyRegistered && !input.lastCampaignEmailAt && !input.lastLoginEmailAt)
  ) {
    return "new_customers";
  }

  return "returning_customers";
}

/**
 * Registrerar en lättviktig kundaktivitet (endast nödvändig produkt-/kategoridata
 * enligt GDPR-dataminimering) för personaliserade rekommendationer.
 *
 * Inputs: authenticated `userId`, `eventType`, and optional product/category identifiers.
 * Output: Promise<void>.
 * Failure modes: logs error without throwing so UI/storefront flows are never disrupted.
 */
export async function recordCustomerActivity(params: {
  userId: string;
  eventType: CustomerActivityEventType;
  productId?: string | null;
  productSlug?: string | null;
  categorySlug?: string | null;
}): Promise<void> {
  const userId = params.userId.trim();
  if (!userId) return;

  try {
    await ensureCustomerPersonalizationTables();
    await db.execute({
      sql: `
        INSERT INTO customer_activity_events
          (id, user_id, event_type, product_id, product_slug, category_slug, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        `act-${crypto.randomUUID().slice(0, 12)}`,
        userId,
        params.eventType,
        params.productId?.trim() || null,
        params.productSlug?.trim() || null,
        params.categorySlug?.trim().toLowerCase() || null,
        new Date().toISOString(),
      ],
    });
  } catch (error) {
    console.error("recordCustomerActivity error:", error);
  }
}

/**
 * Beräknar en deterministisk hash för en kunds varukorgsinnehåll så att
 * samma övergivna varukorg aldrig triggar upprepade påminnelser.
 *
 * Inputs: `items` array.
 * Output: hex digest string.
 * Failure modes: none (pure function).
 */
export function computeCartSnapshotHash(
  items: readonly Pick<AbandonedCartItemSnapshot, "product_id" | "quantity">[]
): string {
  const canonical = [...items]
    .map((item) => `${item.product_id}:${item.quantity}`)
    .sort()
    .join("|");
  return crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 20);
}

/**
 * Sparar eller uppdaterar en inloggad kunds aktiva varukorg för automatiska
 * påminnelser om övergivna varukorgar (endast för samtyckta kunder vid utskick).
 *
 * Inputs: customer identifiers and current cart items.
 * Output: Promise<void>.
 * Failure modes: logs error without throwing.
 */
export async function upsertAbandonedCartSnapshot(params: {
  userId: string;
  email: string;
  customerName?: string | null;
  items: readonly AbandonedCartItemSnapshot[];
}): Promise<void> {
  const userId = params.userId.trim();
  const email = params.email.trim().toLowerCase();
  if (!userId || !email) return;

  try {
    await ensureCustomerPersonalizationTables();

    if (!params.items || params.items.length === 0) {
      await clearAbandonedCartSnapshot(userId);
      return;
    }

    const sanitizedItems = params.items.slice(0, 12).map((item) => ({
      product_id: String(item.product_id),
      name: String(item.name).slice(0, 180),
      slug: item.slug ? String(item.slug) : null,
      price: Number(item.price) || 0,
      image: item.image && /^https?:\/\//i.test(item.image) ? item.image : null,
      quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
      categoryName: item.categoryName ? String(item.categoryName) : null,
      categorySlug: item.categorySlug ? String(item.categorySlug) : null,
    }));

    const subtotalSek = sanitizedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const cartHash = computeCartSnapshotHash(sanitizedItems);
    const nowIso = new Date().toISOString();

    await db.execute({
      sql: `
        INSERT INTO abandoned_cart_snapshots
          (user_id, email, customer_name, items_json, subtotal_sek, cart_hash, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          email = excluded.email,
          customer_name = COALESCE(excluded.customer_name, abandoned_cart_snapshots.customer_name),
          items_json = excluded.items_json,
          subtotal_sek = excluded.subtotal_sek,
          cart_hash = excluded.cart_hash,
          updated_at = excluded.updated_at
      `,
      args: [
        userId,
        email,
        params.customerName?.trim() || null,
        JSON.stringify(sanitizedItems),
        subtotalSek,
        cartHash,
        nowIso,
      ],
    });
  } catch (error) {
    console.error("upsertAbandonedCartSnapshot error:", error);
  }
}

/**
 * Rensar kundens sparade varukorgssnapshot (t.ex. när varukorgen töms eller köp genomförs).
 *
 * Inputs: `userId`.
 * Output: Promise<void>.
 * Failure modes: logs error without throwing.
 */
export async function clearAbandonedCartSnapshot(
  userId: string
): Promise<void> {
  const cleanId = userId.trim();
  if (!cleanId) return;
  try {
    await ensureCustomerPersonalizationTables();
    await db.execute({
      sql: `DELETE FROM abandoned_cart_snapshots WHERE user_id = ?`,
      args: [cleanId],
    });
  } catch (error) {
    console.error("clearAbandonedCartSnapshot error:", error);
  }
}

/**
 * Bygger en kunds intresseprofil utifrån besökta kategorier, visade/sparade produkter
 * och tidigare genomförda köp. Returnerar `hasPersonalSignals: false` om tillräcklig
 * kunddata saknas så att rekommendationsmotorn kan falla tillbaka på populära produkter.
 *
 * Inputs: `{ userId, email }`.
 * Output: `CustomerInterestProfile`.
 * Failure modes: returns empty profile on database error.
 */
export async function getCustomerInterestProfile(params: {
  userId?: string | null;
  email?: string | null;
}): Promise<CustomerInterestProfile> {
  const empty: CustomerInterestProfile = {
    preferredCategorySlugs: [],
    viewedProductIds: [],
    purchasedCategorySlugs: [],
    purchasedProductIds: [],
    hasPersonalSignals: false,
  };

  const userId = params.userId?.trim() || null;
  const email = params.email?.trim().toLowerCase() || null;
  if (!userId && !email) return empty;

  try {
    await ensureCustomerPersonalizationTables();

    const categoryScores = new Map<string, number>();
    const viewedProductIds: string[] = [];
    const purchasedCategorySlugs = new Set<string>();
    const purchasedProductIds = new Set<string>();

    if (userId) {
      const actRes = await db.execute({
        sql: `
          SELECT event_type, product_id, category_slug
          FROM customer_activity_events
          WHERE user_id = ?
          ORDER BY created_at DESC
          LIMIT 60
        `,
        args: [userId],
      });

      for (const row of actRes.rows) {
        const eventType = String(row.event_type ?? "");
        const weight =
          eventType === "cart_add" || eventType === "wishlist_add"
            ? 4
            : eventType === "product_view"
              ? 2
              : 1;

        const catSlug =
          typeof row.category_slug === "string" && row.category_slug.trim()
            ? row.category_slug.trim().toLowerCase()
            : null;
        if (catSlug) {
          categoryScores.set(catSlug, (categoryScores.get(catSlug) ?? 0) + weight);
        }

        const pid =
          typeof row.product_id === "string" && row.product_id.trim()
            ? row.product_id.trim()
            : null;
        if (pid && !viewedProductIds.includes(pid)) {
          viewedProductIds.push(pid);
        }
      }
    }

    // Hämta tidigare köp & köpta kategorier från orders + order_items
    const orderFilter =
      userId && email
        ? "(o.user_id = ? OR lower(o.customer_email) = ?)"
        : userId
          ? "o.user_id = ?"
          : "lower(o.customer_email) = ?";
    const orderArgs = userId && email ? [userId, email] : [userId || email!];

    const orderRes = await db
      .execute({
        sql: `
          SELECT oi.product_id, c.slug AS category_slug
          FROM order_items oi
          INNER JOIN orders o ON o.id = oi.order_id
          LEFT JOIN products p ON p.id = oi.product_id
          LEFT JOIN categories c ON c.id = p.category_id
          WHERE ${orderFilter}
          ORDER BY o.created_at DESC
          LIMIT 40
        `,
        args: orderArgs,
      })
      .catch(() => ({ rows: [] as Record<string, unknown>[] }));

    for (const row of orderRes.rows) {
      const pid =
        typeof row.product_id === "string" && row.product_id.trim()
          ? row.product_id.trim()
          : null;
      if (pid) purchasedProductIds.add(pid);

      const catSlug =
        typeof row.category_slug === "string" && row.category_slug.trim()
          ? row.category_slug.trim().toLowerCase()
          : null;
      if (catSlug) {
        purchasedCategorySlugs.add(catSlug);
        categoryScores.set(catSlug, (categoryScores.get(catSlug) ?? 0) + 3);
      }
    }

    const preferredCategorySlugs = [...categoryScores.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([slug]) => slug)
      .slice(0, 6);

    const hasPersonalSignals =
      preferredCategorySlugs.length > 0 ||
      viewedProductIds.length > 0 ||
      purchasedProductIds.size > 0;

    return {
      preferredCategorySlugs,
      viewedProductIds: viewedProductIds.slice(0, 20),
      purchasedCategorySlugs: [...purchasedCategorySlugs],
      purchasedProductIds: [...purchasedProductIds],
      hasPersonalSignals,
    };
  } catch (error) {
    console.error("getCustomerInterestProfile error:", error);
    return empty;
  }
}

/**
 * Hämtar samtyckta kunder med övergivna varukorgar som är redo för en påminnelse.
 * Exkluderar alltid avregistrerade kunder, kunder utan samtycke, varukorgar som
 * redan fått påminnelse för samma innehåll, samt kunder som genomfört ett köp
 * efter att varukorgen uppdaterades.
 *
 * Inputs: optional `nowMs` and `delayMinutes`.
 * Output: `AbandonedCartCandidate[]`.
 * Failure modes: returns `[]` on error.
 */
export async function getAbandonedCartCandidates(options?: {
  nowMs?: number;
  delayMinutes?: number;
}): Promise<AbandonedCartCandidate[]> {
  try {
    await ensureCustomerPersonalizationTables();
    const nowMs = options?.nowMs ?? Date.now();
    const delayMinutes = options?.delayMinutes ?? getAbandonedCartDelayMinutes();
    const cutoffIso = new Date(nowMs - delayMinutes * 60 * 1000).toISOString();

    const res = await db.execute({
      sql: `
        SELECT
          s.user_id,
          COALESCE(u.email, p.email, s.email) AS email,
          COALESCE(p.customer_name, u.name, s.customer_name) AS customer_name,
          p.unsubscribe_token,
          s.items_json,
          s.subtotal_sek,
          s.cart_hash,
          s.updated_at,
          s.last_reminded_at,
          s.reminded_cart_hash,
          (
            SELECT MAX(o.created_at)
            FROM orders o
            WHERE o.user_id = s.user_id
              AND upper(COALESCE(o.payment_status, '')) = 'PAID'
          ) AS last_paid_order_at
        FROM abandoned_cart_snapshots s
        INNER JOIN email_marketing_preferences p ON p.user_id = s.user_id
        INNER JOIN users u ON u.id = s.user_id
        WHERE p.marketing_opt_in = 1
          AND p.unsubscribed_at IS NULL
          AND s.updated_at <= ?
          AND (s.reminded_cart_hash IS NULL OR s.reminded_cart_hash != s.cart_hash)
        ORDER BY s.updated_at ASC
        LIMIT 50
      `,
      args: [cutoffIso],
    });

    const candidates: AbandonedCartCandidate[] = [];
    for (const row of res.rows) {
      const updatedAt = String(row.updated_at ?? "");
      const lastPaidOrderAt =
        typeof row.last_paid_order_at === "string"
          ? row.last_paid_order_at
          : null;

      // Hoppa över om kunden redan betalat en order efter att varukorgen sparades
      if (
        lastPaidOrderAt &&
        Date.parse(lastPaidOrderAt) >= Date.parse(updatedAt)
      ) {
        continue;
      }

      let items: AbandonedCartItemSnapshot[] = [];
      try {
        const parsed = JSON.parse(String(row.items_json ?? "[]"));
        if (Array.isArray(parsed)) {
          items = parsed as AbandonedCartItemSnapshot[];
        }
      } catch {
        items = [];
      }

      if (items.length === 0) continue;

      candidates.push({
        userId: String(row.user_id ?? ""),
        email: String(row.email ?? "").trim().toLowerCase(),
        customerName:
          typeof row.customer_name === "string" && row.customer_name.trim()
            ? row.customer_name.trim()
            : null,
        unsubscribeToken: String(row.unsubscribe_token ?? ""),
        items,
        subtotalSek: Number(row.subtotal_sek ?? 0) || 0,
        cartHash: String(row.cart_hash ?? ""),
        updatedAt,
      });
    }

    return candidates;
  } catch (error) {
    console.error("getAbandonedCartCandidates error:", error);
    return [];
  }
}

/**
 * Markerar att en övergiven varukorg har påmints så samma varukorg inte triggar dubbla mejl.
 *
 * Inputs: `userId`, `cartHash`, optional `nowMs`.
 * Output: Promise<void>.
 * Failure modes: logs error without throwing.
 */
export async function markAbandonedCartReminded(
  userId: string,
  cartHash: string,
  nowMs = Date.now()
): Promise<void> {
  try {
    await ensureCustomerPersonalizationTables();
    await db.execute({
      sql: `
        UPDATE abandoned_cart_snapshots
        SET last_reminded_at = ?, reminded_cart_hash = ?
        WHERE user_id = ?
      `,
      args: [new Date(nowMs).toISOString(), cartHash, userId],
    });
  } catch (error) {
    console.error("markAbandonedCartReminded error:", error);
  }
}

export interface CustomerSegmentCounts {
  new_customers: number;
  returning_customers: number;
  purchased_customers: number;
  abandoned_cart: number;
  unsubscribed_excluded: number;
}

/**
 * Beräknar aktuell fördelning över Nowestes fyra kundsegment (samt antal exkluderade
 * avregistrerade kunder) för adminpanel och kampanjöversikt.
 *
 * Inputs: optional `nowMs`.
 * Output: `CustomerSegmentCounts`.
 * Failure modes: returns zeroed counts on database failure.
 */
export async function getCustomerSegmentCounts(
  nowMs = Date.now()
): Promise<CustomerSegmentCounts> {
  const counts: CustomerSegmentCounts = {
    new_customers: 0,
    returning_customers: 0,
    purchased_customers: 0,
    abandoned_cart: 0,
    unsubscribed_excluded: 0,
  };

  try {
    await ensureCustomerPersonalizationTables();
    const res = await db.execute(`
      SELECT
        p.user_id,
        p.marketing_opt_in,
        p.unsubscribed_at,
        p.created_at,
        p.welcome_sent_at,
        p.last_login_email_at,
        p.last_campaign_email_at,
        COALESCE((
          SELECT COUNT(*)
          FROM orders o
          WHERE o.user_id = p.user_id
            AND upper(COALESCE(o.payment_status, '')) = 'PAID'
        ), 0) AS paid_order_count,
        EXISTS(
          SELECT 1
          FROM abandoned_cart_snapshots s
          WHERE s.user_id = p.user_id
            AND s.subtotal_sek > 0
        ) AS has_abandoned_cart
      FROM email_marketing_preferences p
      INNER JOIN users u ON u.id = p.user_id
    `);

    for (const row of res.rows) {
      const optIn = Number(row.marketing_opt_in ?? 0) === 1;
      const isUnsubscribed = Boolean(row.unsubscribed_at);
      if (!optIn || isUnsubscribed) {
        if (isUnsubscribed) counts.unsubscribed_excluded += 1;
        continue;
      }

      const segment = classifyCustomerSegment({
        marketingOptIn: optIn,
        isUnsubscribed,
        createdAt: typeof row.created_at === "string" ? row.created_at : null,
        welcomeSentAt:
          typeof row.welcome_sent_at === "string" ? row.welcome_sent_at : null,
        lastLoginEmailAt:
          typeof row.last_login_email_at === "string"
            ? row.last_login_email_at
            : null,
        lastCampaignEmailAt:
          typeof row.last_campaign_email_at === "string"
            ? row.last_campaign_email_at
            : null,
        paidOrderCount: Number(row.paid_order_count ?? 0) || 0,
        hasAbandonedCart: Number(row.has_abandoned_cart ?? 0) === 1,
        nowMs,
      });

      if (segment) {
        counts[segment] += 1;
      }
    }
  } catch (error) {
    console.error("getCustomerSegmentCounts error:", error);
  }

  return counts;
}
