import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getBrevoWebhookSecret } from "@/lib/marketingConfig";
import { ensureEmailMarketingTables } from "@/lib/emailMarketing";

export const dynamic = "force-dynamic";

const UNSUBSCRIBE_EVENTS = new Set([
  "unsubscribed",
  "unsubscribe",
  "spam",
  "complaint",
  "hard_bounce",
  "blocked",
  "invalid_email",
]);

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorizedBrevoWebhook(request: NextRequest): boolean {
  const expectedSecret = getBrevoWebhookSecret();
  if (!expectedSecret) {
    return false;
  }

  const headerSecret = request.headers.get("x-brevo-webhook-secret")?.trim();
  if (headerSecret && timingSafeMatch(headerSecret, expectedSecret)) {
    return true;
  }

  const authHeader = request.headers.get("authorization")?.trim();
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && timingSafeMatch(token, expectedSecret)) {
      return true;
    }
  }

  const querySecret = request.nextUrl.searchParams.get("secret")?.trim();
  if (querySecret && timingSafeMatch(querySecret, expectedSecret)) {
    return true;
  }

  return false;
}

async function ensureBrevoWebhookTable(): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS brevo_webhook_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      email TEXT NOT NULL,
      message_id TEXT,
      reason TEXT,
      payload_json TEXT,
      received_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
}

/**
 * Säker webhook-mottagare för Brevo-händelser (avregistrering, spam-anmälan,
 * hard bounce, leverans, öppning och klick).
 *
 * Vid avregistrering/spam/hard_bounce uppdateras kundens samtycke omedelbart
 * så att inga fler marknadsföringsmejl någonsin skickas.
 */
export async function POST(request: NextRequest) {
  if (!isAuthorizedBrevoWebhook(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rawBody = await request.json();
    const events = Array.isArray(rawBody) ? rawBody : [rawBody];

    await ensureEmailMarketingTables();
    await ensureBrevoWebhookTable();

    let processed = 0;
    let unsubscribedCount = 0;
    const nowIso = new Date().toISOString();

    for (const item of events) {
      if (!item || typeof item !== "object") continue;
      const record = item as Record<string, unknown>;
      const eventType = String(record.event ?? "").trim().toLowerCase();
      const email = String(record.email ?? "").trim().toLowerCase();
      if (!eventType || !email) continue;

      const messageId =
        typeof record["message-id"] === "string"
          ? record["message-id"]
          : typeof record.messageId === "string"
            ? record.messageId
            : null;
      const reason =
        typeof record.reason === "string" ? record.reason.slice(0, 300) : null;

      await db.execute({
        sql: `
          INSERT INTO brevo_webhook_events
            (id, event_type, email, message_id, reason, payload_json, received_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          `bwh-${crypto.randomUUID().slice(0, 12)}`,
          eventType,
          email,
          messageId,
          reason,
          JSON.stringify({
            event: eventType,
            email,
            messageId,
            reason,
            tag: record.tag ?? record.tags ?? null,
          }),
          nowIso,
        ],
      });

      if (UNSUBSCRIBE_EVENTS.has(eventType)) {
        await db.execute({
          sql: `
            UPDATE email_marketing_preferences
            SET marketing_opt_in = 0,
                consent_source = 'unsubscribe',
                unsubscribed_at = COALESCE(unsubscribed_at, ?),
                updated_at = ?
            WHERE lower(email) = ?
          `,
          args: [nowIso, nowIso, email],
        });

        await db
          .execute({
            sql: `
              UPDATE newsletter_subscribers
              SET status = 'unsubscribed', updated_at = ?
              WHERE channel = 'email' AND normalized_value = ?
            `,
            args: [nowIso, email],
          })
          .catch(() => {
            // newsletter_subscribers kanske inte finns i alla miljöer
          });

        unsubscribedCount += 1;
      }

      processed += 1;
    }

    return NextResponse.json({
      success: true,
      processed,
      unsubscribedCount,
    });
  } catch (error) {
    console.error("POST /api/webhooks/brevo error:", error);
    return NextResponse.json(
      { error: "Kunde inte behandla Brevo-webhook" },
      { status: 500 }
    );
  }
}
