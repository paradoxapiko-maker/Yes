import crypto from "crypto";
import { db } from "@/lib/db";
import {
  DEFAULT_PROMO_MESSAGES,
  type PromoMessage,
  type PromoMessageInput,
} from "@/lib/promoDefaults";

export { DEFAULT_PROMO_MESSAGES, type PromoMessage, type PromoMessageInput };

const PROMO_CACHE_TTL_MS = 60 * 1000;

const globalForPromo = globalThis as typeof globalThis & {
  __promoTableReady?: boolean;
  __promoActiveCache?: { data: PromoMessage[]; expiresAt: number } | null;
};

/**
 * Invalidates the in-memory cache of active promotional messages.
 *
 * Inputs: none.
 * Output: void.
 * Failure modes: none.
 */
export function invalidatePromoCache(): void {
  globalForPromo.__promoActiveCache = null;
}

async function ensurePromoTable(): Promise<void> {
  if (globalForPromo.__promoTableReady) return;

  await db.execute(`
    CREATE TABLE IF NOT EXISTS promo_messages (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      badge TEXT,
      href TEXT,
      bg_color TEXT NOT NULL DEFAULT '#111111',
      text_color TEXT NOT NULL DEFAULT '#ffffff',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const countResult = await db.execute(
    `SELECT COUNT(*) as total FROM promo_messages`
  );
  const total = Number(countResult.rows[0]?.total ?? 0);

  if (total === 0) {
    const now = new Date().toISOString();
    for (const msg of DEFAULT_PROMO_MESSAGES) {
      await db.execute({
        sql: `
          INSERT OR IGNORE INTO promo_messages
            (id, text, badge, href, bg_color, text_color, sort_order, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          msg.id,
          msg.text,
          msg.badge,
          msg.href,
          msg.bg_color,
          msg.text_color,
          msg.sort_order,
          msg.is_active,
          now,
          now,
        ],
      });
    }
  }

  globalForPromo.__promoTableReady = true;
}

function mapRow(row: Record<string, unknown>): PromoMessage {
  return {
    id: String(row.id ?? ""),
    text: String(row.text ?? ""),
    badge:
      typeof row.badge === "string" && row.badge.trim()
        ? row.badge.trim()
        : null,
    href:
      typeof row.href === "string" && row.href.trim() ? row.href.trim() : null,
    bg_color:
      typeof row.bg_color === "string" && /^#[0-9a-fA-F]{3,8}$/.test(row.bg_color.trim())
        ? row.bg_color.trim()
        : "#111111",
    text_color:
      typeof row.text_color === "string" &&
      /^#[0-9a-fA-F]{3,8}$/.test(row.text_color.trim())
        ? row.text_color.trim()
        : "#ffffff",
    sort_order: Number(row.sort_order ?? 0),
    is_active: Number(row.is_active ?? 1) ? 1 : 0,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

function sanitizeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Fetches promotional header messages from Turso (with 60s in-memory cache for active messages).
 *
 * Inputs: `includeInactive` (boolean) — set true for admin views.
 * Output: ordered `PromoMessage[]`.
 * Failure modes: falls back to `DEFAULT_PROMO_MESSAGES` if the database is unreachable.
 */
export async function getPromoMessages(
  includeInactive = false
): Promise<PromoMessage[]> {
  if (!includeInactive) {
    const cached = globalForPromo.__promoActiveCache;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  try {
    await ensurePromoTable();
    const sql = includeInactive
      ? `SELECT * FROM promo_messages ORDER BY sort_order ASC, created_at ASC`
      : `SELECT * FROM promo_messages WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC`;

    const result = await db.execute(sql);
    const messages = result.rows.map((r) =>
      mapRow(r as unknown as Record<string, unknown>)
    );

    if (!includeInactive) {
      globalForPromo.__promoActiveCache = {
        data: messages,
        expiresAt: Date.now() + PROMO_CACHE_TTL_MS,
      };
    }

    return messages;
  } catch (error) {
    console.error("Failed to load promo messages:", error);
    return includeInactive ? DEFAULT_PROMO_MESSAGES : DEFAULT_PROMO_MESSAGES;
  }
}

/**
 * Creates a new promotional header message.
 *
 * Inputs: `input` (`PromoMessageInput`).
 * Output: created `PromoMessage`.
 * Failure modes: throws if `text` is empty or database write fails.
 */
export async function createPromoMessage(
  input: PromoMessageInput
): Promise<PromoMessage> {
  const text = input.text?.trim() ?? "";
  if (!text) {
    throw new Error("Meddelandetext krävs.");
  }

  await ensurePromoTable();
  const id = `promo-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const badge = input.badge?.trim() || null;
  const href = sanitizeHref(input.href);
  const bgColor = sanitizeColor(input.bg_color, "#111111");
  const textColor = sanitizeColor(input.text_color, "#ffffff");
  const sortOrder = Number.isFinite(Number(input.sort_order))
    ? Number(input.sort_order)
    : 10;
  const isActive =
    input.is_active === undefined ? 1 : input.is_active ? 1 : 0;

  await db.execute({
    sql: `
      INSERT INTO promo_messages
        (id, text, badge, href, bg_color, text_color, sort_order, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      id,
      text,
      badge,
      href,
      bgColor,
      textColor,
      sortOrder,
      isActive,
      now,
      now,
    ],
  });

  invalidatePromoCache();

  return {
    id,
    text,
    badge,
    href,
    bg_color: bgColor,
    text_color: textColor,
    sort_order: sortOrder,
    is_active: isActive,
    created_at: now,
    updated_at: now,
  };
}

/**
 * Updates an existing promotional header message by ID.
 *
 * Inputs: `id` (string), `input` (partial `PromoMessageInput`).
 * Output: updated `PromoMessage` or `null` if not found.
 * Failure modes: throws on invalid input or database error.
 */
export async function updatePromoMessage(
  id: string,
  input: Partial<PromoMessageInput>
): Promise<PromoMessage | null> {
  await ensurePromoTable();
  const existingResult = await db.execute({
    sql: `SELECT * FROM promo_messages WHERE id = ? LIMIT 1`,
    args: [id],
  });
  if (existingResult.rows.length === 0) return null;

  const current = mapRow(
    existingResult.rows[0] as unknown as Record<string, unknown>
  );
  const text =
    input.text !== undefined ? input.text.trim() : current.text;
  if (!text) {
    throw new Error("Meddelandetext kan inte vara tom.");
  }

  const badge =
    input.badge !== undefined
      ? input.badge?.trim() || null
      : current.badge;
  const href =
    input.href !== undefined ? sanitizeHref(input.href) : current.href;
  const bgColor =
    input.bg_color !== undefined
      ? sanitizeColor(input.bg_color, current.bg_color)
      : current.bg_color;
  const textColor =
    input.text_color !== undefined
      ? sanitizeColor(input.text_color, current.text_color)
      : current.text_color;
  const sortOrder =
    input.sort_order !== undefined && Number.isFinite(Number(input.sort_order))
      ? Number(input.sort_order)
      : current.sort_order;
  const isActive =
    input.is_active !== undefined
      ? input.is_active
        ? 1
        : 0
      : current.is_active;
  const now = new Date().toISOString();

  await db.execute({
    sql: `
      UPDATE promo_messages
      SET text = ?, badge = ?, href = ?, bg_color = ?, text_color = ?,
          sort_order = ?, is_active = ?, updated_at = ?
      WHERE id = ?
    `,
    args: [
      text,
      badge,
      href,
      bgColor,
      textColor,
      sortOrder,
      isActive,
      now,
      id,
    ],
  });

  invalidatePromoCache();

  return {
    ...current,
    text,
    badge,
    href,
    bg_color: bgColor,
    text_color: textColor,
    sort_order: sortOrder,
    is_active: isActive,
    updated_at: now,
  };
}

/**
 * Deletes a promotional header message by ID.
 *
 * Inputs: `id` (string).
 * Output: `true` if a row was deleted, `false` otherwise.
 * Failure modes: throws on database error.
 */
export async function deletePromoMessage(id: string): Promise<boolean> {
  await ensurePromoTable();
  const res = await db.execute({
    sql: `DELETE FROM promo_messages WHERE id = ?`,
    args: [id],
  });
  invalidatePromoCache();
  return (res.rowsAffected ?? 0) > 0;
}
