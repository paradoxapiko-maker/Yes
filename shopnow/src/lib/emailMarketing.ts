import crypto from "crypto";
import { db } from "@/lib/db";
import {
  getAppUrl,
  getEmailFrom,
  isEmailProviderConfigured,
  sendRawEmail,
} from "@/lib/email";
import {
  getBrevoConfigStatus,
  type BrevoTransportMethod,
} from "@/lib/brevoNewsletter";
import {
  renderAutomatedEmail,
  type AutomatedEmailType,
  type EmailCouponOffer,
  type EmailProductCard,
} from "@/lib/emailTemplates";
import {
  COUPON_AUTOMATION_INTERVAL_MS,
  COUPON_TIERS,
  COUPON_WELCOME_DELAY_MS,
  createDiscountCoupon,
  ensureCouponTables,
  getActiveSyncedCoupons,
  getRecentCoupons,
  pickNextCouponTier,
  type CouponTierPercent,
  type DiscountCouponRecord,
} from "@/lib/coupons";
import { syncCouponsFromExternalSources } from "@/lib/couponSync";
import {
  pickCouponShowcaseImage,
  pickVariedCouponProfile,
  pickVariedWelcomeOfferSet,
} from "@/lib/couponVisuals";
import {
  ensureEmailProductHistoryTable,
  fetchEligibleEmailCatalog,
  getPopularProductOrderCounts,
  getVerifiedDiscountInfo,
  loadEmailHistorySnapshot,
  recordEmailProductHistory,
  selectEmailRecommendations,
  type EmailContentTheme,
  type EmailLayoutVariant,
  type SelectRecommendationsResult,
} from "@/lib/emailRecommendations";

const LOGIN_EMAIL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // Max 1 medlemsmejl per 7 dagar vid inloggning
export const WELCOME_EMAIL_DELAY_MINUTES = 1;
export const WELCOME_EMAIL_DELAY_SECONDS = 60;
export const WELCOME_EMAIL_DELAY_MS = WELCOME_EMAIL_DELAY_MINUTES * 60 * 1000; // Exakt 1 minut efter välkomstmejlet
const EMAIL_MARKETING_SCHEMA_VERSION = 4;

function toEmailCouponOffer(record: DiscountCouponRecord): EmailCouponOffer {
  return {
    code: record.code,
    discountPercent: record.discount_percent,
    maxDeductionSek: record.max_deduction_sek,
    expiresAt: record.expires_at,
    campaignLabel: record.campaign_label,
    categoryLabel: record.category_label,
    imageUrl: record.image_url,
    offerUrl: record.offer_url,
    visualTheme: record.visual_theme,
    minOrderSek: record.min_order_sek,
    termsText: record.terms_text,
    updatedAt: record.updated_at,
  };
}

const globalForEmailMarketing = globalThis as typeof globalThis & {
  __emailMarketingSchemaVersion?: number;
};

/**
 * Skapar helt fristående tilläggstabeller för marknadsföringsgodkännande,
 * kampanjer, produkthistorik och utskicksloggar — utan att ändra befintliga
 * tabeller (users, orders, products).
 *
 * Inputs: none.
 * Output: Promise<void>.
 * Failure modes: throws if the database connection fails.
 */
export async function ensureEmailMarketingTables(): Promise<void> {
  if (
    globalForEmailMarketing.__emailMarketingSchemaVersion ===
    EMAIL_MARKETING_SCHEMA_VERSION
  ) {
    return;
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS email_marketing_preferences (
      user_id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      customer_name TEXT,
      marketing_opt_in INTEGER NOT NULL DEFAULT 0,
      consent_source TEXT,
      consented_at TEXT,
      unsubscribed_at TEXT,
      welcome_sent_at TEXT,
      registration_confirmed_at TEXT,
      last_login_email_at TEXT,
      last_campaign_email_at TEXT,
      last_coupon_email_at TEXT,
      last_coupon_tier INTEGER,
      coupon_campaign_step INTEGER NOT NULL DEFAULT 0,
      unsubscribe_token TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const prefInfo = await db.execute(
    `PRAGMA table_info(email_marketing_preferences)`
  );
  const existingPrefCols = new Set(
    prefInfo.rows.map((r) => String(r.name ?? "").toLowerCase())
  );
  const extraPrefCols: Array<[string, string]> = [
    ["registration_confirmed_at", "registration_confirmed_at TEXT"],
    ["last_coupon_email_at", "last_coupon_email_at TEXT"],
    ["last_coupon_tier", "last_coupon_tier INTEGER"],
    [
      "coupon_campaign_step",
      "coupon_campaign_step INTEGER NOT NULL DEFAULT 0",
    ],
  ];
  for (const [colName, colDef] of extraPrefCols) {
    if (!existingPrefCols.has(colName)) {
      await db.execute(
        `ALTER TABLE email_marketing_preferences ADD COLUMN ${colDef}`
      );
    }
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS email_campaigns (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      subject TEXT NOT NULL,
      headline TEXT,
      message TEXT,
      promo_code TEXT,
      discount_badge TEXT,
      content_theme TEXT,
      requested_type TEXT,
      layout_variant TEXT,
      copy_variant TEXT,
      has_real_discounts INTEGER NOT NULL DEFAULT 0,
      discount_fallback INTEGER NOT NULL DEFAULT 0,
      product_slugs_json TEXT,
      recipient_count INTEGER NOT NULL DEFAULT 0,
      sent_count INTEGER NOT NULL DEFAULT 0,
      failed_count INTEGER NOT NULL DEFAULT 0,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Lägg säkert till nya kolumner på befintliga databaser
  const info = await db.execute(`PRAGMA table_info(email_campaigns)`);
  const existingCols = new Set(
    info.rows.map((r) => String(r.name ?? "").toLowerCase())
  );
  const extraCampaignCols: Array<[string, string]> = [
    ["content_theme", "content_theme TEXT"],
    ["requested_type", "requested_type TEXT"],
    ["layout_variant", "layout_variant TEXT"],
    ["copy_variant", "copy_variant TEXT"],
    ["has_real_discounts", "has_real_discounts INTEGER NOT NULL DEFAULT 0"],
    ["discount_fallback", "discount_fallback INTEGER NOT NULL DEFAULT 0"],
    ["product_slugs_json", "product_slugs_json TEXT"],
  ];
  for (const [colName, colDef] of extraCampaignCols) {
    if (!existingCols.has(colName)) {
      await db.execute(`ALTER TABLE email_campaigns ADD COLUMN ${colDef}`);
    }
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS email_send_logs (
      id TEXT PRIMARY KEY,
      campaign_id TEXT,
      user_id TEXT,
      email TEXT NOT NULL,
      type TEXT NOT NULL,
      subject TEXT NOT NULL,
      status TEXT NOT NULL,
      provider_id TEXT,
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS order_recommendation_emails (
      id TEXT PRIMARY KEY,
      order_ref TEXT NOT NULL UNIQUE,
      order_number TEXT,
      stripe_session_id TEXT,
      payment_intent_id TEXT,
      user_id TEXT,
      email TEXT NOT NULL,
      theme TEXT,
      layout_variant TEXT,
      status TEXT NOT NULL,
      reason TEXT,
      provider_id TEXT,
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      sent_at TEXT
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_order_rec_order_number
    ON order_recommendation_emails (order_number)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_order_rec_stripe_session
    ON order_recommendation_emails (stripe_session_id)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_order_rec_payment_intent
    ON order_recommendation_emails (payment_intent_id)
  `);

  await ensureEmailProductHistoryTable();
  await ensureCouponTables();

  globalForEmailMarketing.__emailMarketingSchemaVersion =
    EMAIL_MARKETING_SCHEMA_VERSION;
}

export interface MarketingPreferenceRecord {
  user_id: string;
  email: string;
  customer_name: string | null;
  marketing_opt_in: number;
  consent_source: string | null;
  consented_at: string | null;
  unsubscribed_at: string | null;
  welcome_sent_at: string | null;
  registration_confirmed_at: string | null;
  last_login_email_at: string | null;
  last_campaign_email_at: string | null;
  last_coupon_email_at: string | null;
  last_coupon_tier: number | null;
  coupon_campaign_step: number;
  unsubscribe_token: string;
  created_at: string;
  updated_at: string;
}

function mapPreferenceRow(
  row: Record<string, unknown>
): MarketingPreferenceRecord {
  const rawTier = Number(row.last_coupon_tier);
  return {
    user_id: String(row.user_id ?? ""),
    email: String(row.email ?? ""),
    customer_name:
      typeof row.customer_name === "string" && row.customer_name.trim()
        ? row.customer_name.trim()
        : null,
    marketing_opt_in: Number(row.marketing_opt_in ?? 0) === 1 ? 1 : 0,
    consent_source:
      typeof row.consent_source === "string" ? row.consent_source : null,
    consented_at:
      typeof row.consented_at === "string" ? row.consented_at : null,
    unsubscribed_at:
      typeof row.unsubscribed_at === "string" ? row.unsubscribed_at : null,
    welcome_sent_at:
      typeof row.welcome_sent_at === "string" ? row.welcome_sent_at : null,
    registration_confirmed_at:
      typeof row.registration_confirmed_at === "string"
        ? row.registration_confirmed_at
        : null,
    last_login_email_at:
      typeof row.last_login_email_at === "string"
        ? row.last_login_email_at
        : null,
    last_campaign_email_at:
      typeof row.last_campaign_email_at === "string"
        ? row.last_campaign_email_at
        : null,
    last_coupon_email_at:
      typeof row.last_coupon_email_at === "string"
        ? row.last_coupon_email_at
        : null,
    last_coupon_tier:
      Number.isFinite(rawTier) && rawTier > 0 ? rawTier : null,
    coupon_campaign_step: Number(row.coupon_campaign_step ?? 0) || 0,
    unsubscribe_token: String(row.unsubscribe_token ?? ""),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

function buildUnsubscribeUrl(token: string): string {
  return `${getAppUrl()}/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
}

async function logEmailSend(entry: {
  campaignId?: string | null;
  userId?: string | null;
  email: string;
  type: AutomatedEmailType;
  subject: string;
  status: "sent" | "failed" | "skipped";
  providerId?: string | null;
  errorMessage?: string | null;
}): Promise<void> {
  try {
    await ensureEmailMarketingTables();
    await db.execute({
      sql: `
        INSERT INTO email_send_logs
          (id, campaign_id, user_id, email, type, subject, status, provider_id, error_message, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        `elog-${crypto.randomUUID().slice(0, 12)}`,
        entry.campaignId ?? null,
        entry.userId ?? null,
        entry.email.toLowerCase(),
        entry.type,
        entry.subject,
        entry.status,
        entry.providerId ?? null,
        entry.errorMessage ?? null,
        new Date().toISOString(),
      ],
    });
  } catch (err) {
    console.error("Failed to write email_send_logs:", err);
  }
}

/**
 * Sparar eller uppdaterar marknadsföringssamtycke för en registrerad användare.
 */
export async function setUserMarketingConsent(params: {
  userId: string;
  email: string;
  name?: string | null;
  optIn: boolean;
  source: "register" | "account" | "footer" | "admin";
}): Promise<MarketingPreferenceRecord> {
  await ensureEmailMarketingTables();
  const normalizedEmail = params.email.trim().toLowerCase();
  const now = new Date().toISOString();

  const existingRes = await db.execute({
    sql: `SELECT * FROM email_marketing_preferences WHERE user_id = ? LIMIT 1`,
    args: [params.userId],
  });

  if (existingRes.rows.length === 0) {
    const token = crypto.randomBytes(24).toString("hex");
    await db.execute({
      sql: `
        INSERT INTO email_marketing_preferences
          (user_id, email, customer_name, marketing_opt_in, consent_source, consented_at, unsubscribed_at, unsubscribe_token, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        params.userId,
        normalizedEmail,
        params.name?.trim() || null,
        params.optIn ? 1 : 0,
        params.source,
        params.optIn ? now : null,
        params.optIn ? null : now,
        token,
        now,
        now,
      ],
    });
  } else {
    await db.execute({
      sql: `
        UPDATE email_marketing_preferences
        SET email = ?,
            customer_name = COALESCE(?, customer_name),
            marketing_opt_in = ?,
            consent_source = ?,
            consented_at = CASE WHEN ? = 1 THEN COALESCE(consented_at, ?) ELSE consented_at END,
            unsubscribed_at = CASE WHEN ? = 1 THEN NULL ELSE ? END,
            updated_at = ?
        WHERE user_id = ?
      `,
      args: [
        normalizedEmail,
        params.name?.trim() || null,
        params.optIn ? 1 : 0,
        params.source,
        params.optIn ? 1 : 0,
        now,
        params.optIn ? 1 : 0,
        now,
        now,
        params.userId,
      ],
    });
  }

  const updated = await db.execute({
    sql: `SELECT * FROM email_marketing_preferences WHERE user_id = ? LIMIT 1`,
    args: [params.userId],
  });
  return mapPreferenceRow(
    updated.rows[0] as unknown as Record<string, unknown>
  );
}

/**
 * Hämtar en registrerad användares marknadsföringsinställning.
 */
export async function getUserMarketingPreference(params: {
  userId?: string | null;
  email?: string | null;
}): Promise<MarketingPreferenceRecord | null> {
  await ensureEmailMarketingTables();

  if (params.userId) {
    const res = await db.execute({
      sql: `SELECT * FROM email_marketing_preferences WHERE user_id = ? LIMIT 1`,
      args: [params.userId],
    });
    if (res.rows.length > 0) {
      return mapPreferenceRow(res.rows[0] as unknown as Record<string, unknown>);
    }
  }

  if (params.email) {
    const res = await db.execute({
      sql: `SELECT * FROM email_marketing_preferences WHERE lower(email) = ? LIMIT 1`,
      args: [params.email.trim().toLowerCase()],
    });
    if (res.rows.length > 0) {
      return mapPreferenceRow(res.rows[0] as unknown as Record<string, unknown>);
    }
  }

  return null;
}

/**
 * 1-klicks avregistrering från samtliga marknadsföringsmejl via säker token.
 */
export async function unsubscribeByToken(
  token: string
): Promise<{ success: boolean; email?: string }> {
  await ensureEmailMarketingTables();
  const clean = token.trim();
  if (!clean) return { success: false };

  const found = await db.execute({
    sql: `SELECT user_id, email FROM email_marketing_preferences WHERE unsubscribe_token = ? LIMIT 1`,
    args: [clean],
  });
  if (found.rows.length === 0) return { success: false };

  const now = new Date().toISOString();
  await db.execute({
    sql: `
      UPDATE email_marketing_preferences
      SET marketing_opt_in = 0,
          consent_source = 'unsubscribe',
          unsubscribed_at = ?,
          updated_at = ?
      WHERE unsubscribe_token = ?
    `,
    args: [now, now, clean],
  });

  return { success: true, email: String(found.rows[0].email ?? "") };
}

async function buildSelectionForEmail(params: {
  type: AutomatedEmailType;
  recipientKey: string;
  desiredCount: number;
  promoCode?: string;
  discountBadge?: string;
  preferVariationIndex?: number;
  excludeProductIds?: ReadonlySet<string>;
}): Promise<SelectRecommendationsResult> {
  const [catalog, popularCounts, history] = await Promise.all([
    fetchEligibleEmailCatalog(400),
    getPopularProductOrderCounts(),
    loadEmailHistorySnapshot(params.recipientKey),
  ]);

  return selectEmailRecommendations({
    requestedType: params.type,
    catalog,
    popularCounts,
    history,
    desiredCount: params.desiredCount,
    promoCode: params.promoCode,
    discountBadge: params.discountBadge,
    preferVariationIndex: params.preferVariationIndex,
    excludeProductIds: params.excludeProductIds,
  });
}

function toEmailCardsFromSelection(
  selection: SelectRecommendationsResult
): EmailProductCard[] {
  return selection.products.map((p) => ({
    name: p.name,
    slug: p.slug,
    price: p.price,
    compare_price: p.compare_price,
    imageUrl: p.imageUrl,
    categoryName: p.categoryName,
    isDiscounted: p.isDiscounted,
    discountPercent: p.discountPercent,
    badgeLabel: p.badgeLabel,
  }));
}

function resolveUseSelectionCopy(type: AutomatedEmailType): boolean {
  return (
    type === "auto" ||
    type === "recommendations" ||
    type === "popular" ||
    type === "new_arrivals" ||
    type === "promotions"
  );
}

function buildRenderOptionsFromSelection(params: {
  type: AutomatedEmailType;
  selection: SelectRecommendationsResult;
  customerName?: string | null;
  customerEmail: string;
  unsubscribeUrl: string;
  appUrl: string;
  customSubject?: string;
  customHeadline?: string;
  customMessage?: string;
  promoCode?: string;
  discountBadge?: string;
  couponOffer?: EmailCouponOffer;
  bonusCouponOffer?: EmailCouponOffer;
  orderNumber?: string;
}) {
  const { selection, type } = params;
  const useCopy = resolveUseSelectionCopy(type);
  const effectivePromo = selection.promoCodeToShow ?? undefined;

  return {
    type,
    customerName: params.customerName,
    customerEmail: params.customerEmail,
    unsubscribeUrl: params.unsubscribeUrl,
    appUrl: params.appUrl,
    contentTheme: selection.resolvedTheme,
    layoutVariant: selection.layoutVariant,
    showDiscounts: selection.showDiscounts,
    customSubject:
      params.customSubject?.trim() ||
      (useCopy ? selection.copyVariant.subject : undefined),
    customHeadline:
      params.customHeadline?.trim() ||
      (useCopy ? selection.copyVariant.heroTitle : undefined),
    customMessage:
      params.customMessage?.trim() ||
      (useCopy ? selection.copyVariant.intro : undefined),
    preheader: useCopy ? selection.copyVariant.preheader : undefined,
    heroBg: useCopy ? selection.copyVariant.heroBg : undefined,
    heroTag: useCopy ? selection.copyVariant.heroTag : undefined,
    sectionTitle: useCopy ? selection.copyVariant.sectionTitle : undefined,
    ctaLabel: useCopy ? selection.copyVariant.ctaLabel : undefined,
    ctaUrl: useCopy
      ? `${params.appUrl}${selection.copyVariant.ctaPath}`
      : undefined,
    promoCode: effectivePromo,
    discountBadge: params.discountBadge,
    couponOffer: params.couponOffer,
    bonusCouponOffer: params.bonusCouponOffer,
    orderNumber: params.orderNumber,
    products:
      type === "registration_confirmation"
        ? []
        : toEmailCardsFromSelection(selection),
  };
}

/**
 * Hämtar enbart REGISTRERADE användare (INNER JOIN users) som uttryckligen
 * godkänt marknadsföring (marketing_opt_in = 1 AND unsubscribed_at IS NULL).
 */
export async function getConsentedRegisteredCustomers(): Promise<
  MarketingPreferenceRecord[]
> {
  await ensureEmailMarketingTables();
  const res = await db.execute(`
    SELECT p.*, COALESCE(p.customer_name, u.name) AS resolved_name, u.email AS user_email
    FROM email_marketing_preferences p
    INNER JOIN users u ON u.id = p.user_id
    WHERE p.marketing_opt_in = 1
      AND p.unsubscribed_at IS NULL
    ORDER BY p.updated_at DESC
  `);

  return res.rows.map((r) => {
    const raw = r as unknown as Record<string, unknown>;
    const pref = mapPreferenceRow(raw);
    return {
      ...pref,
      email: String(raw.user_email ?? pref.email),
      customer_name:
        typeof raw.resolved_name === "string" && raw.resolved_name.trim()
          ? raw.resolved_name.trim()
          : pref.customer_name,
    };
  });
}

/**
 * Skickar automatisk transaktionell registreringsbekräftelse direkt när ett konto skapas.
 * Atomisk reservation via `registration_confirmed_at` säkerställer att mejlet aldrig skickas dubbelt.
 */
export async function sendRegistrationConfirmationEmail(params: {
  userId: string;
  email: string;
  name?: string | null;
  welcomeOfferPending?: boolean;
}): Promise<{ sent: boolean; reason?: string }> {
  let claimedTimestamp: string | null = null;
  try {
    await ensureEmailMarketingTables();
    const pref = await getUserMarketingPreference({ userId: params.userId });
    if (pref?.registration_confirmed_at) {
      return { sent: false, reason: "already_sent" };
    }

    if (pref) {
      const claimIso = new Date().toISOString();
      const claimRes = await db.execute({
        sql: `
          UPDATE email_marketing_preferences
          SET registration_confirmed_at = ?, updated_at = ?
          WHERE user_id = ? AND registration_confirmed_at IS NULL
        `,
        args: [claimIso, claimIso, params.userId],
      });
      if ((claimRes.rowsAffected ?? 0) === 0) {
        return { sent: false, reason: "already_sent" };
      }
      claimedTimestamp = claimIso;
    }

    const targetEmail = (pref?.email || params.email).trim().toLowerCase();
    const appUrl = getAppUrl();
    const welcomeOfferPending =
      params.welcomeOfferPending ??
      Boolean(pref && pref.marketing_opt_in === 1 && !pref.unsubscribed_at);
    const rendered = renderAutomatedEmail({
      type: "registration_confirmation",
      customerName: params.name ?? pref?.customer_name,
      customerEmail: targetEmail,
      unsubscribeUrl: `${appUrl}/account`,
      appUrl,
      welcomeOfferPending,
      products: [],
    });

    const result = await sendRawEmail({
      to: targetEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      tags: ["registration-confirmation"],
    });

    await logEmailSend({
      userId: params.userId,
      email: targetEmail,
      type: "registration_confirmation",
      subject: rendered.subject,
      status: result.success ? "sent" : "failed",
      providerId: result.id,
      errorMessage: result.error,
    });

    if (!result.success && claimedTimestamp) {
      await db.execute({
        sql: `
          UPDATE email_marketing_preferences
          SET registration_confirmed_at = NULL, updated_at = ?
          WHERE user_id = ? AND registration_confirmed_at = ?
        `,
        args: [new Date().toISOString(), params.userId, claimedTimestamp],
      });
    }

    return { sent: result.success, reason: result.error };
  } catch (error) {
    if (claimedTimestamp) {
      await db
        .execute({
          sql: `
            UPDATE email_marketing_preferences
            SET registration_confirmed_at = NULL, updated_at = ?
            WHERE user_id = ? AND registration_confirmed_at = ?
          `,
          args: [new Date().toISOString(), params.userId, claimedTimestamp],
        })
        .catch(() => {});
    }
    console.error("sendRegistrationConfirmationEmail error:", error);
    return { sent: false, reason: "exception" };
  }
}

/**
 * Automatiskt erbjudande- och rabattkupongmejl 1 minut efter registreringsbekräftelsen —
 * skickas ENDAST om kunden är registrerad och har godkänt marknadsföring.
 * För nyregistrerade kunder (`consent_source = 'register'`) krävs att
 * registreringsbekräftelsen redan har skickats så ordningen alltid hålls.
 * Atomisk reservation via `welcome_sent_at` förhindrar dubbla utskick.
 * Schemaläggs automatiskt via Brevos `scheduledAt` (1 minut efter registrering) och
 * inkluderar personliga rabattkuponger (15 % välkomstkupong + 20 % snabbstartskupong)
 * samt utvalda produktrekommendationer.
 */
export async function sendWelcomeEmailIfConsented(params: {
  userId: string;
  email: string;
  name?: string | null;
  scheduledAt?: string;
  delayMs?: number;
  nowMs?: number;
}): Promise<{
  sent: boolean;
  reason?: string;
  couponCode?: string;
  bonusCouponCode?: string;
  scheduledAt?: string;
}> {
  let claimedTimestamp: string | null = null;
  let claimedUserId: string | null = null;
  try {
    const pref = await getUserMarketingPreference({ userId: params.userId });
    if (!pref || pref.marketing_opt_in !== 1 || pref.unsubscribed_at) {
      return { sent: false, reason: "no_consent" };
    }
    if (pref.welcome_sent_at) {
      return { sent: false, reason: "already_sent" };
    }
    if (pref.consent_source === "register" && !pref.registration_confirmed_at) {
      return { sent: false, reason: "registration_confirmation_pending" };
    }

    const nowMs = params.nowMs ?? Date.now();
    const claimIso = new Date(nowMs).toISOString();
    const claimRes = await db.execute({
      sql: `
        UPDATE email_marketing_preferences
        SET welcome_sent_at = ?, updated_at = ?
        WHERE user_id = ?
          AND marketing_opt_in = 1
          AND unsubscribed_at IS NULL
          AND welcome_sent_at IS NULL
      `,
      args: [claimIso, claimIso, pref.user_id],
    });
    if ((claimRes.rowsAffected ?? 0) === 0) {
      return { sent: false, reason: "already_sent" };
    }
    claimedTimestamp = claimIso;
    claimedUserId = pref.user_id;

    const [catalog, syncedCoupons] = await Promise.all([
      fetchEligibleEmailCatalog(200).catch(() => []),
      syncCouponsFromExternalSources({ nowMs })
        .then(() => getActiveSyncedCoupons(nowMs, 4))
        .catch(() => []),
    ]);

    const offerSet = pickVariedWelcomeOfferSet(pref.user_id);
    const primaryImageUrl = pickCouponShowcaseImage({
      catalog,
      profile: offerSet.primaryProfile,
    });
    const usedImages = new Set<string>(primaryImageUrl ? [primaryImageUrl] : []);
    const bonusImageUrl = pickCouponShowcaseImage({
      catalog,
      profile: offerSet.bonusProfile,
      excludeUrls: usedImages,
    });

    const welcomeCoupon = await createDiscountCoupon({
      tierPercent: offerSet.primaryTier,
      userId: pref.user_id,
      email: pref.email,
      campaignLabel: `${offerSet.primaryProfile.kickerLabel} · ${offerSet.primaryTier} %`,
      source: "welcome",
      validHours: 168,
      maxUses: 1,
      codePrefix: "VALKOMMEN",
      categorySlug: offerSet.primaryProfile.categorySlug,
      categoryLabel: offerSet.primaryProfile.categoryLabel,
      imageUrl: primaryImageUrl,
      offerUrl: offerSet.primaryProfile.offerPath,
      visualTheme: offerSet.primaryProfile.theme,
      nowMs,
    });

    const syncedBonus = syncedCoupons.find(
      (c) =>
        c.code !== welcomeCoupon.code &&
        c.discount_percent !== welcomeCoupon.discount_percent
    );

    const bonusCoupon =
      syncedBonus ??
      (await createDiscountCoupon({
        tierPercent: offerSet.bonusTier,
        userId: pref.user_id,
        email: pref.email,
        campaignLabel: `${offerSet.bonusProfile.kickerLabel} · ${offerSet.bonusTier} %`,
        source: "welcome",
        validHours: 48,
        maxUses: 1,
        codePrefix: "START",
        categorySlug: offerSet.bonusProfile.categorySlug,
        categoryLabel: offerSet.bonusProfile.categoryLabel,
        imageUrl: bonusImageUrl,
        offerUrl: offerSet.bonusProfile.offerPath,
        visualTheme: offerSet.bonusProfile.theme,
        nowMs,
      }));

    const couponOffer = toEmailCouponOffer(welcomeCoupon);
    const bonusCouponOffer = toEmailCouponOffer(bonusCoupon);

    const selection = await buildSelectionForEmail({
      type: "welcome",
      recipientKey: pref.user_id,
      desiredCount: 4,
    });
    const unsubscribeUrl = buildUnsubscribeUrl(pref.unsubscribe_token);
    const rendered = renderAutomatedEmail(
      buildRenderOptionsFromSelection({
        type: "welcome",
        selection,
        customerName: params.name ?? pref.customer_name,
        customerEmail: pref.email,
        unsubscribeUrl,
        appUrl: getAppUrl(),
        couponOffer,
        bonusCouponOffer,
      })
    );

    const resolvedScheduledAt =
      params.scheduledAt?.trim() ||
      (typeof params.delayMs === "number" &&
      Number.isFinite(params.delayMs) &&
      params.delayMs > 0
        ? new Date(nowMs + params.delayMs).toISOString()
        : undefined);

    const result = await sendRawEmail({
      to: pref.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      tags: ["welcome-offer-coupons"],
      scheduledAt: resolvedScheduledAt,
    });

    await logEmailSend({
      userId: pref.user_id,
      email: pref.email,
      type: "welcome",
      subject: rendered.subject,
      status: result.success ? "sent" : "failed",
      providerId: result.id,
      errorMessage: result.error,
    });

    if (result.success) {
      await recordEmailProductHistory({
        recipientKey: pref.user_id,
        theme: selection.resolvedTheme,
        layoutVariant: selection.layoutVariant,
        copyVariant: selection.copyVariant.key,
        products: selection.products,
        promoCode: welcomeCoupon.code,
      });
    } else if (claimedTimestamp && claimedUserId) {
      await db.execute({
        sql: `
          UPDATE email_marketing_preferences
          SET welcome_sent_at = NULL, updated_at = ?
          WHERE user_id = ? AND welcome_sent_at = ?
        `,
        args: [new Date().toISOString(), claimedUserId, claimedTimestamp],
      });
    }

    return {
      sent: result.success,
      reason: result.error,
      couponCode: result.success ? welcomeCoupon.code : undefined,
      bonusCouponCode: result.success ? bonusCoupon.code : undefined,
      scheduledAt: result.success
        ? result.scheduledAt ?? resolvedScheduledAt
        : undefined,
    };
  } catch (error) {
    if (claimedTimestamp && claimedUserId) {
      await db
        .execute({
          sql: `
            UPDATE email_marketing_preferences
            SET welcome_sent_at = NULL, updated_at = ?
            WHERE user_id = ? AND welcome_sent_at = ?
          `,
          args: [new Date().toISOString(), claimedUserId, claimedTimestamp],
        })
        .catch(() => {});
    }
    console.error("sendWelcomeEmailIfConsented error:", error);
    return { sent: false, reason: "exception" };
  }
}

/**
 * Kör hela utskickssekvensen efter registrering i strikt ordning:
 * 1. Registreringsbekräftelse (skickas omedelbart)
 * 2. Välkomsterbjudande med rabattkuponger (schemaläggs automatiskt via Brevo
 *    exakt 1 minut efter registreringsbekräftelsen vid samtycke)
 */
export async function runPostRegistrationEmailSequence(params: {
  userId: string;
  email: string;
  name?: string | null;
  sendWelcome: boolean;
  welcomeDelayMs?: number;
  nowMs?: number;
}): Promise<{
  confirmation: { sent: boolean; reason?: string };
  welcome: {
    sent: boolean;
    reason?: string;
    couponCode?: string;
    bonusCouponCode?: string;
    scheduledAt?: string;
  } | null;
}> {
  const confirmation = await sendRegistrationConfirmationEmail({
    userId: params.userId,
    email: params.email,
    name: params.name,
    welcomeOfferPending: params.sendWelcome,
  });

  const confirmationCompleted =
    confirmation.sent || confirmation.reason === "already_sent";

  if (!params.sendWelcome || !confirmationCompleted) {
    return { confirmation, welcome: null };
  }

  const delayMs =
    typeof params.welcomeDelayMs === "number" &&
    Number.isFinite(params.welcomeDelayMs) &&
    params.welcomeDelayMs >= 0
      ? params.welcomeDelayMs
      : WELCOME_EMAIL_DELAY_MS;

  const welcome = await sendWelcomeEmailIfConsented({
    userId: params.userId,
    email: params.email,
    name: params.name,
    delayMs,
    nowMs: params.nowMs,
  });

  return { confirmation, welcome };
}

/**
 * Skickar relevant medlemsmeddelande till kunder som registrerat konto och loggat in —
 * ENDAST vid godkänd marknadsföring och med 7 dagars automatisk cooldown så kunden inte spammas.
 */
export async function sendLoginMemberEmailIfConsented(params: {
  userId: string;
  email: string;
  name?: string | null;
}): Promise<{ sent: boolean; reason?: string }> {
  try {
    const pref = await getUserMarketingPreference({ userId: params.userId });
    if (!pref || pref.marketing_opt_in !== 1 || pref.unsubscribed_at) {
      return { sent: false, reason: "no_consent" };
    }
    if (!pref.welcome_sent_at) {
      return { sent: false, reason: "welcome_pending" };
    }

    // Skicka inte om välkomstmejl eller tidigare inloggningsmejl skickades nyligen (7 dagar)
    const now = Date.now();
    const recentTimestamps = [pref.welcome_sent_at, pref.last_login_email_at]
      .filter((t): t is string => Boolean(t))
      .map((t) => new Date(t).getTime())
      .filter((ms) => !Number.isNaN(ms));

    if (
      recentTimestamps.some((ms) => now - ms < LOGIN_EMAIL_COOLDOWN_MS)
    ) {
      return { sent: false, reason: "cooldown" };
    }

    const selection = await buildSelectionForEmail({
      type: "login_member",
      recipientKey: pref.user_id,
      desiredCount: 4,
    });
    const unsubscribeUrl = buildUnsubscribeUrl(pref.unsubscribe_token);
    const rendered = renderAutomatedEmail(
      buildRenderOptionsFromSelection({
        type: "login_member",
        selection,
        customerName: params.name ?? pref.customer_name,
        customerEmail: pref.email,
        unsubscribeUrl,
        appUrl: getAppUrl(),
      })
    );

    const result = await sendRawEmail({
      to: pref.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    await logEmailSend({
      userId: pref.user_id,
      email: pref.email,
      type: "login_member",
      subject: rendered.subject,
      status: result.success ? "sent" : "failed",
      providerId: result.id,
      errorMessage: result.error,
    });

    if (result.success) {
      const iso = new Date().toISOString();
      await Promise.all([
        db.execute({
          sql: `UPDATE email_marketing_preferences SET last_login_email_at = ?, updated_at = ? WHERE user_id = ?`,
          args: [iso, iso, pref.user_id],
        }),
        recordEmailProductHistory({
          recipientKey: pref.user_id,
          theme: selection.resolvedTheme,
          layoutVariant: selection.layoutVariant,
          copyVariant: selection.copyVariant.key,
          products: selection.products,
        }),
      ]);
    }

    return { sent: result.success, reason: result.error };
  } catch (error) {
    console.error("sendLoginMemberEmailIfConsented error:", error);
    return { sent: false, reason: "exception" };
  }
}

async function ensureUnsubscribeTokenForCustomer(params: {
  userId?: string | null;
  email: string;
  customerName?: string | null;
}): Promise<string> {
  const existing = await getUserMarketingPreference({
    userId: params.userId,
    email: params.email,
  });
  if (existing?.unsubscribe_token) {
    return existing.unsubscribe_token;
  }

  const token = crypto.randomBytes(24).toString("hex");
  const normalizedEmail = params.email.trim().toLowerCase();
  const userKey = params.userId?.trim() || `guest:${normalizedEmail}`;
  const now = new Date().toISOString();

  await db.execute({
    sql: `
      INSERT OR IGNORE INTO email_marketing_preferences
        (user_id, email, customer_name, marketing_opt_in, consent_source, consented_at, unsubscribed_at, unsubscribe_token, created_at, updated_at)
      VALUES (?, ?, ?, 0, NULL, NULL, NULL, ?, ?, ?)
    `,
    args: [
      userKey,
      normalizedEmail,
      params.customerName?.trim() || null,
      token,
      now,
      now,
    ],
  });

  const resolved = await getUserMarketingPreference({
    userId: userKey,
    email: normalizedEmail,
  });
  return resolved?.unsubscribe_token || token;
}

async function isCustomerExplicitlyUnsubscribed(params: {
  userId?: string | null;
  email: string;
}): Promise<boolean> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const pref = await getUserMarketingPreference({
    userId: params.userId,
    email: normalizedEmail,
  });

  if (
    pref &&
    pref.marketing_opt_in === 0 &&
    (pref.consent_source === "unsubscribe" || pref.consent_source === "account")
  ) {
    return true;
  }

  try {
    const nlRes = await db.execute({
      sql: `
        SELECT status
        FROM newsletter_subscribers
        WHERE channel = 'email' AND normalized_value = ?
        LIMIT 1
      `,
      args: [normalizedEmail],
    });
    if (
      nlRes.rows.length > 0 &&
      String(nlRes.rows[0].status ?? "").toLowerCase() === "unsubscribed"
    ) {
      return true;
    }
  } catch {
    // Om tabellen newsletter_subscribers inte finns ännu ignoreras kontrollen säkert
  }

  return false;
}

export interface OrderRecommendationsInput {
  orderNumber: string;
  userId?: string | null;
  email: string;
  customerName?: string | null;
  stripeSessionId?: string | null;
  paymentIntentId?: string | null;
  purchasedProductIds?: readonly string[];
}

export interface OrderRecommendationsResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
}

/**
 * Skickar automatiskt ett varierat produktrekommendationsmejl via Brevo efter
 * en bekräftad/betald beställning.
 *
 * - Deduplicerar per ordernummer, Stripe session och payment_intent så mejlet
 *   skickas högst en gång även om både webhook och process-order körs.
 * - Respekterar uttrycklig avregistrering i både `email_marketing_preferences`
 *   och `newsletter_subscribers`.
 * - Exkluderar produkterna kunden precis köpte och inkluderar 1-klicks avregistrering.
 *
 * Inputs: `OrderRecommendationsInput`.
 * Output: `OrderRecommendationsResult`.
 * Failure modes: fångar fel internt och kastar aldrig så att orderflödet inte störs.
 */
export async function sendOrderRecommendationsIfEligible(
  params: OrderRecommendationsInput
): Promise<OrderRecommendationsResult> {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { sent: false, skipped: true, reason: "invalid_email" };
  }

  const orderNumber = params.orderNumber.trim();
  const stripeSessionId = params.stripeSessionId?.trim() || null;
  const paymentIntentId = params.paymentIntentId?.trim() || null;
  const orderRef = paymentIntentId || stripeSessionId || orderNumber;
  if (!orderRef) {
    return { sent: false, skipped: true, reason: "missing_order_ref" };
  }

  try {
    await ensureEmailMarketingTables();

    // Kontrollera om utskick redan gjorts/påbörjats för samma order
    const checkClauses: string[] = ["order_ref = ?"];
    const checkArgs: string[] = [orderRef];
    if (orderNumber) {
      checkClauses.push("order_number = ?");
      checkArgs.push(orderNumber);
    }
    if (stripeSessionId) {
      checkClauses.push("stripe_session_id = ?");
      checkArgs.push(stripeSessionId);
    }
    if (paymentIntentId) {
      checkClauses.push("payment_intent_id = ?");
      checkArgs.push(paymentIntentId);
    }

    const existing = await db.execute({
      sql: `
        SELECT id, status
        FROM order_recommendation_emails
        WHERE (${checkClauses.join(" OR ")})
          AND status IN ('sending', 'sent', 'skipped')
        LIMIT 1
      `,
      args: checkArgs,
    });
    if (existing.rows.length > 0) {
      return { sent: false, skipped: true, reason: "already_processed" };
    }

    // Respektera uttrycklig avregistrering
    const unsubscribed = await isCustomerExplicitlyUnsubscribed({
      userId: params.userId,
      email: normalizedEmail,
    });

    const recordId = `orec-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    if (unsubscribed) {
      await db.execute({
        sql: `
          INSERT OR IGNORE INTO order_recommendation_emails
            (id, order_ref, order_number, stripe_session_id, payment_intent_id, user_id, email, status, reason, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'skipped', 'unsubscribed', ?)
        `,
        args: [
          recordId,
          orderRef,
          orderNumber || null,
          stripeSessionId,
          paymentIntentId,
          params.userId ?? null,
          normalizedEmail,
          now,
        ],
      });
      return { sent: false, skipped: true, reason: "unsubscribed" };
    }

    // Om ett tidigare försök misslyckades tillfälligt, tillåt ett nytt försök
    await db.execute({
      sql: `DELETE FROM order_recommendation_emails WHERE order_ref = ? AND status = 'failed'`,
      args: [orderRef],
    });

    // Atomisk reservation så samtidiga webhook + process-order inte skickar dubbelt
    const insertRes = await db.execute({
      sql: `
        INSERT OR IGNORE INTO order_recommendation_emails
          (id, order_ref, order_number, stripe_session_id, payment_intent_id, user_id, email, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'sending', ?)
      `,
      args: [
        recordId,
        orderRef,
        orderNumber || null,
        stripeSessionId,
        paymentIntentId,
        params.userId ?? null,
        normalizedEmail,
        now,
      ],
    });
    if ((insertRes.rowsAffected ?? 0) === 0) {
      return { sent: false, skipped: true, reason: "already_reserved" };
    }

    const recipientKey = params.userId?.trim() || normalizedEmail;
    const excludeProductIds = new Set(
      (params.purchasedProductIds ?? []).filter(Boolean)
    );

    const selection = await buildSelectionForEmail({
      type: "post_purchase",
      recipientKey,
      desiredCount: 4,
      excludeProductIds,
    });

    if (selection.products.length === 0) {
      await db.execute({
        sql: `
          UPDATE order_recommendation_emails
          SET status = 'skipped', reason = 'no_products', theme = ?, layout_variant = ?
          WHERE id = ?
        `,
        args: [selection.resolvedTheme, selection.layoutVariant, recordId],
      });
      return { sent: false, skipped: true, reason: "no_products" };
    }

    const unsubscribeToken = await ensureUnsubscribeTokenForCustomer({
      userId: params.userId,
      email: normalizedEmail,
      customerName: params.customerName,
    });
    const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeToken);

    const rendered = renderAutomatedEmail(
      buildRenderOptionsFromSelection({
        type: "post_purchase",
        selection,
        customerName: params.customerName,
        customerEmail: normalizedEmail,
        unsubscribeUrl,
        appUrl: getAppUrl(),
        orderNumber: orderNumber || undefined,
      })
    );

    const result = await sendRawEmail({
      to: normalizedEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    await logEmailSend({
      userId: params.userId ?? null,
      email: normalizedEmail,
      type: "post_purchase",
      subject: rendered.subject,
      status: result.success ? "sent" : "failed",
      providerId: result.id,
      errorMessage: result.error,
    });

    if (result.success) {
      const sentAt = new Date().toISOString();
      await Promise.all([
        db.execute({
          sql: `
            UPDATE order_recommendation_emails
            SET status = 'sent',
                theme = ?,
                layout_variant = ?,
                provider_id = ?,
                error_message = NULL,
                sent_at = ?
            WHERE id = ?
          `,
          args: [
            selection.resolvedTheme,
            selection.layoutVariant,
            result.id ?? null,
            sentAt,
            recordId,
          ],
        }),
        recordEmailProductHistory({
          recipientKey,
          theme: selection.resolvedTheme,
          layoutVariant: selection.layoutVariant,
          copyVariant: selection.copyVariant.key,
          products: selection.products,
        }),
      ]);
      return { sent: true };
    }

    await db.execute({
      sql: `
        UPDATE order_recommendation_emails
        SET status = 'failed',
            theme = ?,
            layout_variant = ?,
            error_message = ?
        WHERE id = ?
      `,
      args: [
        selection.resolvedTheme,
        selection.layoutVariant,
        result.error ?? "Okänt utskicksfel",
        recordId,
      ],
    });
    return { sent: false, reason: "send_failed", error: result.error };
  } catch (error) {
    console.error("sendOrderRecommendationsIfEligible error:", error);
    return {
      sent: false,
      reason: "exception",
      error: error instanceof Error ? error.message : "Okänt fel",
    };
  }
}

export interface CampaignDispatchInput {
  type: AutomatedEmailType;
  customSubject?: string;
  customHeadline?: string;
  customMessage?: string;
  promoCode?: string;
  discountBadge?: string;
  variationIndex?: number;
  createdBy?: string | null;
  /** Om satt: skicka endast ett testutskick till denna registrerade e-postadress */
  testRecipientEmail?: string | null;
}

export interface CampaignSelectionMeta {
  requestedType: AutomatedEmailType;
  resolvedTheme: EmailContentTheme;
  layoutVariant: EmailLayoutVariant;
  copyVariantKey: string;
  showDiscounts: boolean;
  discountFallback: boolean;
  fallbackReason: SelectRecommendationsResult["fallbackReason"];
  verifiedDiscountCount: number;
  maxDiscountPercent: number | null;
  productCount: number;
  productSlugs: string[];
}

export interface CampaignDispatchResult {
  campaignId: string | null;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  errors: string[];
  selection: CampaignSelectionMeta;
}

function buildSelectionMeta(
  selection: SelectRecommendationsResult
): CampaignSelectionMeta {
  return {
    requestedType: selection.requestedType,
    resolvedTheme: selection.resolvedTheme,
    layoutVariant: selection.layoutVariant,
    copyVariantKey: selection.copyVariant.key,
    showDiscounts: selection.showDiscounts,
    discountFallback: selection.discountFallback,
    fallbackReason: selection.fallbackReason,
    verifiedDiscountCount: selection.verifiedDiscountCount,
    maxDiscountPercent: selection.maxDiscountPercent,
    productCount: selection.products.length,
    productSlugs: selection.products.map((p) => p.slug),
  };
}

interface CouponCampaignCopy {
  subject: string;
  headline: string;
  message: string;
  campaignLabel: string;
}

const COUPON_CAMPAIGN_VARIANTS: Record<CouponTierPercent, CouponCampaignCopy[]> = {
  15: [
    {
      subject: "15 % rabattkupong (−2 kr) – Utvalda favoriter hos Noweste",
      headline: "15 % RABATT JUST NU",
      message: "Klicka på kupongen för direkt rabatt i butiken.",
      campaignLabel: "BLIXTKUPONG · 15 %",
    },
    {
      subject: "Din 15 % medlemskupong (−2 kr) hos Noweste",
      headline: "MEDLEMSBONUS: 15 % RABATT",
      message: "Aktivera koden direkt med ett klick.",
      campaignLabel: "MEDLEMSKUPONG · 15 %",
    },
  ],
  20: [
    {
      subject: "20 % rabattkupong (−3 kr) – Tidsbegränsat erbjudande",
      headline: "20 % RABATT JUST NU",
      message: "Klicka på kupongbilden och shoppa med 20 % rabatt.",
      campaignLabel: "KAMPANJKUPONG · 20 %",
    },
    {
      subject: "20 % rabatt (−3 kr) + nya favoriter hos Noweste",
      headline: "20 % EXKLUSIV KUPONG",
      message: "Direkt avdrag i kundvagnen och kassan.",
      campaignLabel: "EXKLUSIV KUPONG · 20 %",
    },
  ],
  30: [
    {
      subject: "30 % rabattkupong (−4 kr) – Bara i 24 timmar",
      headline: "SUPERKUPONG: 30 % RABATT",
      message: "Tidsbegränsad 30 % kupong — aktivera med ett klick.",
      campaignLabel: "SUPERKUPONG · 30 %",
    },
    {
      subject: "30 % VIP-kupong (−4 kr) upplåst hos Noweste",
      headline: "30 % VIP-KUPONG",
      message: "Klicka direkt på kupongen för att lösa in i butiken.",
      campaignLabel: "VIP-KUPONG · 30 %",
    },
  ],
  40: [
    {
      subject: "40 % rabattkupong (−6 kr) – Högsta rabattnivån just nu",
      headline: "MEGA-KUPONG: 40 % RABATT",
      message: "Vår högsta rabattnivå — gäller i 24 timmar.",
      campaignLabel: "MEGA-KUPONG · 40 %",
    },
    {
      subject: "VIP-släpp: 40 % rabattkupong (−6 kr) hos Noweste",
      headline: "40 % VIP-SLÄPP",
      message: "Aktivera kupongen med ett klick och handla direkt.",
      campaignLabel: "VIP-SLÄPP · 40 %",
    },
  ],
};

export function pickCouponCampaignCopy(
  tierPercent: CouponTierPercent,
  stepIndex: number
): CouponCampaignCopy {
  const pool = COUPON_CAMPAIGN_VARIANTS[tierPercent] ?? COUPON_CAMPAIGN_VARIANTS[15];
  const idx = Math.abs(Math.floor(stepIndex)) % pool.length;
  return pool[idx];
}

export interface SixteenHourAutomationResult {
  campaignId: string | null;
  totalConsented: number;
  eligibleCount: number;
  skippedCooldownCount: number;
  skippedUnsubscribedCount: number;
  sentCount: number;
  failedCount: number;
  couponsCreated: Array<{ email: string; code: string; discountPercent: CouponTierPercent; maxDeductionSek: number }>;
  errors: string[];
}

export type SixteenHourRecipientStage =
  | "send_registration_then_welcome"
  | "send_welcome"
  | "cooldown"
  | "send_coupon_campaign";

/**
 * Avgör vilket steg i automatiseringskedjan en samtyckt kund befinner sig i:
 * 1. Registreringsbekräftelse -> Välkomstmejl (om inget välkomstmejl eller tidigare 16h-utskick skett)
 * 2. Välkomstmejl -> 16 timmars väntetid innan första ordinarie 16h-kampanjen
 * 3. Ordinarie 16-timmars kampanjutskick enligt befintligt schema
 */
export function evaluateSixteenHourRecipientStage(
  recipient: Pick<
    MarketingPreferenceRecord,
    | "consent_source"
    | "registration_confirmed_at"
    | "welcome_sent_at"
    | "last_coupon_email_at"
  >,
  nowMs: number,
  force = false
): SixteenHourRecipientStage {
  const hasStartedCouponCampaigns = Boolean(recipient.last_coupon_email_at);

  // För nya kunder som ännu inte fått sitt välkomstmejl måste välkomstmejlet
  // (och ev. saknad registreringsbekräftelse) alltid skickas före ordinarie kampanjer.
  if (!recipient.welcome_sent_at && !hasStartedCouponCampaigns) {
    if (
      recipient.consent_source === "register" &&
      !recipient.registration_confirmed_at
    ) {
      return "send_registration_then_welcome";
    }
    return "send_welcome";
  }

  if (!force) {
    if (recipient.last_coupon_email_at) {
      const lastCouponMs = Date.parse(recipient.last_coupon_email_at);
      if (
        Number.isFinite(lastCouponMs) &&
        nowMs - lastCouponMs < COUPON_AUTOMATION_INTERVAL_MS
      ) {
        return "cooldown";
      }
    } else if (recipient.welcome_sent_at) {
      const welcomeMs = Date.parse(recipient.welcome_sent_at);
      if (
        Number.isFinite(welcomeMs) &&
        nowMs - welcomeMs < COUPON_WELCOME_DELAY_MS
      ) {
        return "cooldown";
      }
    }
  }

  return "send_coupon_campaign";
}

/**
 * Automatiserat 16-timmars kampanj- och rabattkupongflöde (inspirerat av SHEIN & Temu).
 *
 * - Skickar endast till registrerade kunder som har godkänt marknadsföring.
 * - Respekterar alltid avregistreringar i både `email_marketing_preferences` och `newsletter_subscribers`.
 * - Säkerställer strikt ordning: registreringsbekräftelse -> välkomstmejl -> 16h-kampanjer.
 * - Förhindrar dubbla utskick genom 16-timmars spärr och atomisk reservation per kund (`last_coupon_email_at`).
 * - Roterar automatiskt mellan 15 % (−2 kr), 20 % (−3 kr), 30 % (−4 kr) och 40 % (−6 kr).
 * - Skapar riktiga tidsbegränsade rabattkoder i `discount_coupons` som fungerar i kundvagn och kassa.
 */
export async function runSixteenHourCouponAutomation(options?: {
  createdBy?: string | null;
  force?: boolean;
  nowMs?: number;
}): Promise<SixteenHourAutomationResult> {
  await ensureEmailMarketingTables();
  const nowMs = options?.nowMs ?? Date.now();
  const force = Boolean(options?.force);
  const recipients = await getConsentedRegisteredCustomers();
  const appUrl = getAppUrl();

  // Synka eventuella uppdaterade kuponger & kampanjer från Doxa och API/XML-flöden
  const [catalog] = await Promise.all([
    fetchEligibleEmailCatalog(200).catch(() => []),
    syncCouponsFromExternalSources({ nowMs }).catch(() => null),
  ]);

  const campaignId = `camp16h-${crypto.randomUUID().slice(0, 10)}`;
  let eligibleCount = 0;
  let skippedCooldownCount = 0;
  let skippedUnsubscribedCount = 0;
  let sentCount = 0;
  let failedCount = 0;
  const couponsCreated: SixteenHourAutomationResult["couponsCreated"] = [];
  const errors: string[] = [];
  let sampleSubject = "Automatisk 16h rabattkupongkampanj – Noweste";
  let samplePromoCode: string | null = null;
  let sampleProductSlugs: string[] = [];

  for (const recipient of recipients) {
    const unsubscribed = await isCustomerExplicitlyUnsubscribed({
      userId: recipient.user_id,
      email: recipient.email,
    });
    if (unsubscribed) {
      skippedUnsubscribedCount++;
      continue;
    }

    const stage = evaluateSixteenHourRecipientStage(recipient, nowMs, force);

    if (stage === "send_registration_then_welcome") {
      await runPostRegistrationEmailSequence({
        userId: recipient.user_id,
        email: recipient.email,
        name: recipient.customer_name,
        sendWelcome: true,
      });
      skippedCooldownCount++;
      continue;
    }

    if (stage === "send_welcome") {
      await sendWelcomeEmailIfConsented({
        userId: recipient.user_id,
        email: recipient.email,
        name: recipient.customer_name,
      });
      skippedCooldownCount++;
      continue;
    }

    if (stage === "cooldown") {
      skippedCooldownCount++;
      continue;
    }

    // Atomisk reservation förhindrar dubbla 16h-utskick vid samtidiga körningar
    const claimIso = new Date(nowMs).toISOString();
    const claimRes = recipient.last_coupon_email_at
      ? await db.execute({
          sql: `
            UPDATE email_marketing_preferences
            SET last_coupon_email_at = ?, updated_at = ?
            WHERE user_id = ?
              AND marketing_opt_in = 1
              AND unsubscribed_at IS NULL
              AND last_coupon_email_at = ?
          `,
          args: [
            claimIso,
            claimIso,
            recipient.user_id,
            recipient.last_coupon_email_at,
          ],
        })
      : await db.execute({
          sql: `
            UPDATE email_marketing_preferences
            SET last_coupon_email_at = ?, updated_at = ?
            WHERE user_id = ?
              AND marketing_opt_in = 1
              AND unsubscribed_at IS NULL
              AND welcome_sent_at IS NOT NULL
              AND last_coupon_email_at IS NULL
          `,
          args: [claimIso, claimIso, recipient.user_id],
        });

    if ((claimRes.rowsAffected ?? 0) === 0) {
      skippedCooldownCount++;
      continue;
    }

    eligibleCount++;
    const nextTier = pickNextCouponTier(recipient.last_coupon_tier);
    const copy = pickCouponCampaignCopy(nextTier, recipient.coupon_campaign_step);
    const profile = pickVariedCouponProfile({
      seedIndex: recipient.coupon_campaign_step,
    });
    const showcaseImageUrl = pickCouponShowcaseImage({ catalog, profile });

    try {
      const coupon = await createDiscountCoupon({
        tierPercent: nextTier,
        userId: recipient.user_id,
        email: recipient.email,
        campaignId,
        campaignLabel: copy.campaignLabel,
        source: "automation_16h",
        validHours: 24,
        maxUses: 1,
        codePrefix: "NW",
        categorySlug: profile.categorySlug,
        categoryLabel: profile.categoryLabel,
        imageUrl: showcaseImageUrl,
        offerUrl: profile.offerPath,
        visualTheme: profile.theme,
        nowMs,
      });

      const couponOffer = toEmailCouponOffer(coupon);

      const selection = await buildSelectionForEmail({
        type: "coupon_campaign",
        recipientKey: recipient.user_id,
        desiredCount: 6,
        preferVariationIndex: recipient.coupon_campaign_step,
      });

      const unsubscribeUrl = buildUnsubscribeUrl(recipient.unsubscribe_token);
      const rendered = renderAutomatedEmail(
        buildRenderOptionsFromSelection({
          type: "coupon_campaign",
          selection,
          customerName: recipient.customer_name,
          customerEmail: recipient.email,
          unsubscribeUrl,
          appUrl,
          customSubject: copy.subject,
          customHeadline: copy.headline,
          customMessage: copy.message,
          couponOffer,
        })
      );

      const res = await sendRawEmail({
        to: recipient.email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });

      await logEmailSend({
        campaignId,
        userId: recipient.user_id,
        email: recipient.email,
        type: "coupon_campaign",
        subject: rendered.subject,
        status: res.success ? "sent" : "failed",
        providerId: res.id,
        errorMessage: res.error,
      });

      if (res.success) {
        sentCount++;
        sampleSubject = rendered.subject;
        samplePromoCode = coupon.code;
        sampleProductSlugs = selection.products.map((p) => p.slug);
        couponsCreated.push({
          email: recipient.email,
          code: coupon.code,
          discountPercent: coupon.discount_percent,
          maxDeductionSek: coupon.max_deduction_sek,
        });

        await Promise.all([
          db.execute({
            sql: `
              UPDATE email_marketing_preferences
              SET last_campaign_email_at = ?,
                  last_coupon_tier = ?,
                  coupon_campaign_step = coupon_campaign_step + 1,
                  updated_at = ?
              WHERE user_id = ?
            `,
            args: [claimIso, nextTier, claimIso, recipient.user_id],
          }),
          recordEmailProductHistory({
            campaignId,
            recipientKey: recipient.user_id,
            theme: selection.resolvedTheme,
            layoutVariant: selection.layoutVariant,
            copyVariant: `coupon_${nextTier}_${recipient.coupon_campaign_step % 2}`,
            products: selection.products,
            promoCode: coupon.code,
          }),
        ]);
      } else {
        failedCount++;
        if (res.error) errors.push(`${recipient.email}: ${res.error}`);
        await db.execute({
          sql: `
            UPDATE email_marketing_preferences
            SET last_coupon_email_at = ?, updated_at = ?
            WHERE user_id = ? AND last_coupon_email_at = ?
          `,
          args: [
            recipient.last_coupon_email_at,
            new Date().toISOString(),
            recipient.user_id,
            claimIso,
          ],
        });
      }
    } catch (sendErr) {
      failedCount++;
      errors.push(
        `${recipient.email}: ${sendErr instanceof Error ? sendErr.message : "Okänt fel"}`
      );
      await db
        .execute({
          sql: `
            UPDATE email_marketing_preferences
            SET last_coupon_email_at = ?, updated_at = ?
            WHERE user_id = ? AND last_coupon_email_at = ?
          `,
          args: [
            recipient.last_coupon_email_at,
            new Date().toISOString(),
            recipient.user_id,
            claimIso,
          ],
        })
        .catch(() => {});
    }
  }

  if (eligibleCount > 0) {
    await db.execute({
      sql: `
        INSERT INTO email_campaigns
          (id, type, subject, headline, message, promo_code, discount_badge, content_theme, requested_type, layout_variant, copy_variant, has_real_discounts, discount_fallback, product_slugs_json, recipient_count, sent_count, failed_count, created_by, created_at)
        VALUES (?, 'coupon_campaign', ?, NULL, NULL, ?, '16H AUTOMATION', 'discounts', 'coupon_campaign', 'grid_2col', 'automation_16h', 1, 0, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        campaignId,
        sampleSubject,
        samplePromoCode,
        JSON.stringify(sampleProductSlugs),
        eligibleCount,
        sentCount,
        failedCount,
        options?.createdBy ?? "cron_16h",
        new Date(nowMs).toISOString(),
      ],
    });
  }

  return {
    campaignId: eligibleCount > 0 ? campaignId : null,
    totalConsented: recipients.length,
    eligibleCount,
    skippedCooldownCount,
    skippedUnsubscribedCount,
    sentCount,
    failedCount,
    couponsCreated,
    errors,
  };
}

/**
 * Skickar kampanjer (auto-roterade, vanliga rekommendationer, populära produkter,
 * nya produkter, verifierade rabatter eller personliga påminnelser)
 * ENDAST till registrerade kunder som har godkänt marknadsföring.
 *
 * Inputs: `CampaignDispatchInput`.
 * Output: `CampaignDispatchResult`.
 * Failure modes: throws on database errors; individual recipient failures are captured in `errors`.
 */
export async function sendMarketingCampaign(
  input: CampaignDispatchInput
): Promise<CampaignDispatchResult> {
  await ensureEmailMarketingTables();

  const desiredCount =
    input.type === "welcome" ||
    input.type === "login_member" ||
    input.type === "post_purchase"
      ? 4
      : 6;
  const selection = await buildSelectionForEmail({
    type: input.type,
    recipientKey: "__global__",
    desiredCount,
    promoCode: input.promoCode,
    discountBadge: input.discountBadge,
    preferVariationIndex: input.variationIndex,
  });
  const selectionMeta = buildSelectionMeta(selection);
  const appUrl = getAppUrl();

  // Testutskick till en specifik e-postadress (för förhandsvisning i admin)
  if (input.testRecipientEmail?.trim()) {
    const targetEmail = input.testRecipientEmail.trim().toLowerCase();
    const previewUnsub = `${appUrl}/account`;
    let testCouponOffer: EmailCouponOffer | undefined;
    let testBonusCouponOffer: EmailCouponOffer | undefined;

    if (input.type === "coupon_campaign" || input.type === "welcome") {
      const previewCatalog = await fetchEligibleEmailCatalog(120).catch(() => []);
      const varIdx = input.variationIndex ?? 0;
      const tiers: CouponTierPercent[] = [15, 20, 30, 40];
      const welcomeSet = pickVariedWelcomeOfferSet(varIdx);
      const primaryProfile =
        input.type === "welcome"
          ? welcomeSet.primaryProfile
          : pickVariedCouponProfile({ seedIndex: varIdx });
      const tier =
        input.type === "welcome"
          ? welcomeSet.primaryTier
          : tiers[varIdx % tiers.length];
      const primaryImg = pickCouponShowcaseImage({
        catalog: previewCatalog,
        profile: primaryProfile,
      });

      const created = await createDiscountCoupon({
        tierPercent: tier,
        email: targetEmail,
        campaignLabel:
          input.type === "welcome"
            ? `${primaryProfile.kickerLabel} · ${tier} %`
            : pickCouponCampaignCopy(tier, varIdx).campaignLabel,
        source: input.type === "welcome" ? "welcome" : "manual",
        validHours: input.type === "welcome" ? 168 : 24,
        maxUses: 1,
        codePrefix: input.type === "welcome" ? "VALKOMMEN" : "NW",
        categorySlug: primaryProfile.categorySlug,
        categoryLabel: primaryProfile.categoryLabel,
        imageUrl: primaryImg,
        offerUrl: primaryProfile.offerPath,
        visualTheme: primaryProfile.theme,
      });
      testCouponOffer = toEmailCouponOffer(created);

      if (input.type === "welcome") {
        const bonusImg = pickCouponShowcaseImage({
          catalog: previewCatalog,
          profile: welcomeSet.bonusProfile,
          excludeUrls: new Set(primaryImg ? [primaryImg] : []),
        });
        const bonusCreated = await createDiscountCoupon({
          tierPercent: welcomeSet.bonusTier,
          email: targetEmail,
          campaignLabel: `${welcomeSet.bonusProfile.kickerLabel} · ${welcomeSet.bonusTier} %`,
          source: "welcome",
          validHours: 48,
          maxUses: 1,
          codePrefix: "START",
          categorySlug: welcomeSet.bonusProfile.categorySlug,
          categoryLabel: welcomeSet.bonusProfile.categoryLabel,
          imageUrl: bonusImg,
          offerUrl: welcomeSet.bonusProfile.offerPath,
          visualTheme: welcomeSet.bonusProfile.theme,
        });
        testBonusCouponOffer = toEmailCouponOffer(bonusCreated);
      }
    }

    const rendered = renderAutomatedEmail(
      buildRenderOptionsFromSelection({
        type: input.type,
        selection,
        customerName: targetEmail.split("@")[0],
        customerEmail: targetEmail,
        unsubscribeUrl: previewUnsub,
        appUrl,
        customSubject: input.customSubject,
        customHeadline: input.customHeadline,
        customMessage: input.customMessage,
        promoCode: input.promoCode,
        discountBadge: input.discountBadge,
        couponOffer: testCouponOffer,
        bonusCouponOffer: testBonusCouponOffer,
      })
    );

    const res = await sendRawEmail({
      to: targetEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      headers: {
        "List-Unsubscribe": `<${previewUnsub}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    await logEmailSend({
      email: targetEmail,
      type: input.type,
      subject: `[TEST] ${rendered.subject}`,
      status: res.success ? "sent" : "failed",
      providerId: res.id,
      errorMessage: res.error,
    });

    return {
      campaignId: null,
      recipientCount: 1,
      sentCount: res.success ? 1 : 0,
      failedCount: res.success ? 0 : 1,
      errors: res.error ? [res.error] : [],
      selection: selectionMeta,
    };
  }

  if (input.type === "coupon_campaign") {
    const autoResult = await runSixteenHourCouponAutomation({
      createdBy: input.createdBy ?? "admin",
      force: true,
    });
    return {
      campaignId: autoResult.campaignId,
      recipientCount: autoResult.eligibleCount,
      sentCount: autoResult.sentCount,
      failedCount: autoResult.failedCount,
      errors: autoResult.errors,
      selection: selectionMeta,
    };
  }

  const allConsentedRecipients = await getConsentedRegisteredCustomers();
  const isRegularCampaignType =
    input.type !== "welcome" &&
    input.type !== "registration_confirmation" &&
    input.type !== "post_purchase";
  const recipients: MarketingPreferenceRecord[] = [];
  for (const recipient of allConsentedRecipients) {
    if (
      isRegularCampaignType &&
      !recipient.welcome_sent_at &&
      !recipient.last_coupon_email_at &&
      !recipient.last_campaign_email_at
    ) {
      continue;
    }
    const unsubscribed = await isCustomerExplicitlyUnsubscribed({
      userId: recipient.user_id,
      email: recipient.email,
    });
    if (unsubscribed) {
      continue;
    }
    recipients.push(recipient);
  }
  const campaignId = `camp-${crypto.randomUUID().slice(0, 10)}`;
  const sampleRendered = renderAutomatedEmail(
    buildRenderOptionsFromSelection({
      type: input.type,
      selection,
      customerName: "Kund",
      customerEmail: "kund@noweste.com",
      unsubscribeUrl: `${appUrl}/account`,
      appUrl,
      customSubject: input.customSubject,
      customHeadline: input.customHeadline,
      customMessage: input.customMessage,
      promoCode: input.promoCode,
      discountBadge: input.discountBadge,
    })
  );

  let sentCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (const recipient of recipients) {
    const unsubscribeUrl = buildUnsubscribeUrl(recipient.unsubscribe_token);
    const rendered = renderAutomatedEmail(
      buildRenderOptionsFromSelection({
        type: input.type,
        selection,
        customerName: recipient.customer_name,
        customerEmail: recipient.email,
        unsubscribeUrl,
        appUrl,
        customSubject: input.customSubject,
        customHeadline: input.customHeadline,
        customMessage: input.customMessage,
        promoCode: input.promoCode,
        discountBadge: input.discountBadge,
      })
    );

    const res = await sendRawEmail({
      to: recipient.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    await logEmailSend({
      campaignId,
      userId: recipient.user_id,
      email: recipient.email,
      type: input.type,
      subject: rendered.subject,
      status: res.success ? "sent" : "failed",
      providerId: res.id,
      errorMessage: res.error,
    });

    if (res.success) {
      sentCount++;
      await db.execute({
        sql: `UPDATE email_marketing_preferences SET last_campaign_email_at = ?, updated_at = ? WHERE user_id = ?`,
        args: [new Date().toISOString(), new Date().toISOString(), recipient.user_id],
      });
    } else {
      failedCount++;
      if (res.error) errors.push(`${recipient.email}: ${res.error}`);
    }
  }

  await db.execute({
    sql: `
      INSERT INTO email_campaigns
        (id, type, subject, headline, message, promo_code, discount_badge, content_theme, requested_type, layout_variant, copy_variant, has_real_discounts, discount_fallback, product_slugs_json, recipient_count, sent_count, failed_count, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      campaignId,
      input.type,
      sampleRendered.subject,
      input.customHeadline?.trim() || null,
      input.customMessage?.trim() || null,
      selection.promoCodeToShow,
      input.discountBadge?.trim() || null,
      selection.resolvedTheme,
      input.type,
      selection.layoutVariant,
      selection.copyVariant.key,
      selection.showDiscounts ? 1 : 0,
      selection.discountFallback ? 1 : 0,
      JSON.stringify(selectionMeta.productSlugs),
      recipients.length,
      sentCount,
      failedCount,
      input.createdBy ?? null,
      new Date().toISOString(),
    ],
  });

  if (sentCount > 0) {
    await recordEmailProductHistory({
      campaignId,
      recipientKey: "__global__",
      theme: selection.resolvedTheme,
      layoutVariant: selection.layoutVariant,
      copyVariant: selection.copyVariant.key,
      products: selection.products,
      promoCode: selection.promoCodeToShow,
    });
  }

  return {
    campaignId,
    recipientCount: recipients.length,
    sentCount,
    failedCount,
    errors,
    selection: selectionMeta,
  };
}

/**
 * Genererar HTML-förhandsvisning för adminpanelen utan att skicka mejl
 * eller påverka antispam-/rotationshistorik.
 *
 * Inputs: campaign options excluding recipient/creator.
 * Output: rendered email (`subject`, `html`, `text`) plus `meta` selection details.
 * Failure modes: returns an email with empty product list if catalog fetch fails.
 */
export async function renderCampaignPreview(
  input: Omit<CampaignDispatchInput, "testRecipientEmail" | "createdBy">
) {
  const desiredCount =
    input.type === "welcome" ||
    input.type === "login_member" ||
    input.type === "post_purchase"
      ? 4
      : 6;
  const selection = await buildSelectionForEmail({
    type: input.type,
    recipientKey: "__global__",
    desiredCount,
    promoCode: input.promoCode,
    discountBadge: input.discountBadge,
    preferVariationIndex: input.variationIndex,
  });
  const appUrl = getAppUrl();
  let previewCouponOffer: EmailCouponOffer | undefined;
  let previewBonusCouponOffer: EmailCouponOffer | undefined;
  if (input.type === "coupon_campaign" || input.type === "welcome") {
    const previewCatalog = await fetchEligibleEmailCatalog(120).catch(() => []);
    const varIdx = input.variationIndex ?? 0;
    const tiers: CouponTierPercent[] = [15, 20, 30, 40];
    const welcomeSet = pickVariedWelcomeOfferSet(varIdx);
    const primaryProfile =
      input.type === "welcome"
        ? welcomeSet.primaryProfile
        : pickVariedCouponProfile({ seedIndex: varIdx });
    const tier =
      input.type === "welcome"
        ? welcomeSet.primaryTier
        : tiers[varIdx % tiers.length];
    const spec = COUPON_TIERS[tier];
    const primaryImg = pickCouponShowcaseImage({
      catalog: previewCatalog,
      profile: primaryProfile,
    });
    previewCouponOffer = {
      code:
        input.promoCode?.trim().toUpperCase() ||
        (input.type === "welcome"
          ? `VALKOMMEN${tier}-DEMO`
          : `NW${tier}-DEMO9`),
      discountPercent: spec.percent,
      maxDeductionSek: spec.maxDeductionSek,
      expiresAt: new Date(
        Date.now() + (input.type === "welcome" ? 168 : 24) * 60 * 60 * 1000
      ).toISOString(),
      campaignLabel:
        input.type === "welcome"
          ? `${primaryProfile.kickerLabel} · ${tier} %`
          : pickCouponCampaignCopy(tier, varIdx).campaignLabel,
      categoryLabel: primaryProfile.categoryLabel,
      imageUrl: primaryImg,
      offerUrl: primaryProfile.offerPath,
      visualTheme: primaryProfile.theme,
    };
    if (input.type === "welcome") {
      const bonusSpec = COUPON_TIERS[welcomeSet.bonusTier];
      const bonusImg = pickCouponShowcaseImage({
        catalog: previewCatalog,
        profile: welcomeSet.bonusProfile,
        excludeUrls: new Set(primaryImg ? [primaryImg] : []),
      });
      previewBonusCouponOffer = {
        code: `START${welcomeSet.bonusTier}-DEMO9`,
        discountPercent: bonusSpec.percent,
        maxDeductionSek: bonusSpec.maxDeductionSek,
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        campaignLabel: `${welcomeSet.bonusProfile.kickerLabel} · ${welcomeSet.bonusTier} %`,
        categoryLabel: welcomeSet.bonusProfile.categoryLabel,
        imageUrl: bonusImg,
        offerUrl: welcomeSet.bonusProfile.offerPath,
        visualTheme: welcomeSet.bonusProfile.theme,
      };
    }
  }

  const rendered = renderAutomatedEmail(
    buildRenderOptionsFromSelection({
      type: input.type,
      selection,
      customerName: "Anna",
      customerEmail: "anna@exempel.se",
      unsubscribeUrl: `${appUrl}/account`,
      appUrl,
      customSubject: input.customSubject,
      customHeadline: input.customHeadline,
      customMessage: input.customMessage,
      promoCode: input.promoCode,
      discountBadge: input.discountBadge,
      couponOffer: previewCouponOffer,
      bonusCouponOffer: previewBonusCouponOffer,
    })
  );

  return {
    ...rendered,
    meta: buildSelectionMeta(selection),
  };
}

function getProviderDisplayLabel(brevoTransport: BrevoTransportMethod): string {
  if (brevoTransport === "brevo_api") return "Brevo API ansluten";
  if (brevoTransport === "brevo_smtp") return "Brevo SMTP ansluten";
  if (process.env.RESEND_API_KEY) return "Resend fallback ansluten";
  return "Ej konfigurerad";
}

/**
 * Hämtar live-statistik för adminpanelen, inklusive Brevo-status,
 * antal verkliga aktiva rabatter i synligt sortiment och nästa rekommenderade tema.
 *
 * Inputs: none.
 * Output: dashboard statistics object.
 * Failure modes: throws if the database queries fail.
 */
export async function getEmailDashboardStats() {
  await ensureEmailMarketingTables();

  const brevoStatus = getBrevoConfigStatus();

  const [
    usersRes,
    consentedRes,
    campaignsRes,
    logsRes,
    catalog,
    history,
    recentCoupons,
  ] = await Promise.all([
    db.execute(`SELECT COUNT(*) as total FROM users`),
    db.execute(`
      SELECT COUNT(*) as total
      FROM email_marketing_preferences p
      INNER JOIN users u ON u.id = p.user_id
      WHERE p.marketing_opt_in = 1 AND p.unsubscribed_at IS NULL
    `),
    db.execute(`
      SELECT * FROM email_campaigns ORDER BY created_at DESC LIMIT 15
    `),
    db.execute(`
      SELECT * FROM email_send_logs ORDER BY created_at DESC LIMIT 30
    `),
    fetchEligibleEmailCatalog(400),
    loadEmailHistorySnapshot("__global__"),
    getRecentCoupons(15).catch(() => []),
  ]);

  const activeDiscountProductsCount = catalog.filter(
    (p) => getVerifiedDiscountInfo(p).isDiscounted
  ).length;
  const nextAuto = selectEmailRecommendations({
    requestedType: "auto",
    catalog,
    history,
    desiredCount: 6,
  });

  return {
    senderAddress: getEmailFrom(),
    providerConfigured: isEmailProviderConfigured(),
    brevoTransport: brevoStatus.activeTransport,
    providerLabel: getProviderDisplayLabel(brevoStatus.activeTransport),
    totalRegisteredUsers: Number(usersRes.rows[0]?.total ?? 0),
    consentedSubscribers: Number(consentedRes.rows[0]?.total ?? 0),
    totalCatalogProductsCount: catalog.length,
    activeDiscountProductsCount,
    recommendedNextTheme: nextAuto.resolvedTheme,
    recommendedNextLayout: nextAuto.layoutVariant,
    nextAutoFallbackReason: nextAuto.fallbackReason,
    sendsSinceLastDiscount: Number.isFinite(history.sendsSinceLastDiscount)
      ? history.sendsSinceLastDiscount
      : null,
    lastDiscountSentAt: history.lastDiscountSentAt,
    campaigns: campaignsRes.rows.map((r) => ({
      id: String(r.id ?? ""),
      type: String(r.type ?? ""),
      content_theme:
        typeof r.content_theme === "string" && r.content_theme
          ? r.content_theme
          : null,
      layout_variant:
        typeof r.layout_variant === "string" && r.layout_variant
          ? r.layout_variant
          : null,
      has_real_discounts: Number(r.has_real_discounts ?? 0) === 1,
      discount_fallback: Number(r.discount_fallback ?? 0) === 1,
      subject: String(r.subject ?? ""),
      promo_code: typeof r.promo_code === "string" ? r.promo_code : null,
      recipient_count: Number(r.recipient_count ?? 0),
      sent_count: Number(r.sent_count ?? 0),
      failed_count: Number(r.failed_count ?? 0),
      created_at: String(r.created_at ?? ""),
    })),
    recentCoupons: recentCoupons.map((c) => ({
      id: c.id,
      code: c.code,
      discount_percent: c.discount_percent,
      max_deduction_sek: c.max_deduction_sek,
      email: c.email,
      source: c.source,
      used_count: c.used_count,
      max_uses: c.max_uses,
      expires_at: c.expires_at,
      created_at: c.created_at,
    })),
    recentLogs: logsRes.rows.map((r) => ({
      id: String(r.id ?? ""),
      email: String(r.email ?? ""),
      type: String(r.type ?? ""),
      subject: String(r.subject ?? ""),
      status: String(r.status ?? ""),
      error_message:
        typeof r.error_message === "string" ? r.error_message : null,
      created_at: String(r.created_at ?? ""),
    })),
  };
}
