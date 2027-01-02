import crypto from "crypto";
import { db } from "@/lib/db";
import {
  getAppUrl,
  getEmailFrom,
  isEmailProviderConfigured,
  sendRawEmail,
} from "@/lib/email";
import {
  blacklistBrevoContact,
  getBrevoConfigStatus,
  syncBrevoContact,
  type BrevoTransportMethod,
} from "@/lib/brevoNewsletter";
import {
  getDailyGlobalMarketingCap,
  getDefaultWelcomeCouponTier,
  getMarketingConfigSummary,
  getMaxMarketingPerCustomerPerDay,
  getWelcomeDelayMinutes,
  isMarketingAutomationEnabled,
} from "@/lib/marketingConfig";
import {
  clearAbandonedCartSnapshot,
  getAbandonedCartCandidates,
  getCustomerInterestProfile,
  getCustomerSegmentCounts,
  markAbandonedCartReminded,
  type CustomerInterestProfile,
} from "@/lib/customerPersonalization";
import {
  renderAutomatedEmail,
  type AutomatedEmailType,
  type EmailCouponOffer,
  type EmailProductCard,
} from "@/lib/emailTemplates";
import {
  COUPON_TIERS,
  createDiscountCoupon,
  deactivateExpiredCoupons,
  ensureCouponTables,
  getActiveCampaignCoupons,
  getConfiguredCouponIntervalMs,
  getCustomerDispatchedCouponHistory,
  getPendingPersonalCouponsForCustomer,
  getRecentCoupons,
  isValidCouponTier,
  markCustomerCouponDispatchSent,
  releaseCustomerCouponDispatch,
  reserveCustomerCouponDispatch,
  type CouponTierPercent,
  type DiscountCouponRecord,
} from "@/lib/coupons";
import {
  CREATED_COUPON_OFFERS,
  selectNextOfferForCustomer,
} from "@/lib/couponOffers";
import { syncCouponsFromExternalSources } from "@/lib/couponSync";
import {
  getCouponCampaignProfileByTheme,
  pickCouponShowcaseImage,
} from "@/lib/couponVisuals";
import {
  buildRegistrationConfirmationUrl,
  createRegistrationConfirmationToken,
} from "@/lib/registrationConfirmation";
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
export const WELCOME_EMAIL_DELAY_MS = 60 * 1000; // Schemaläggs automatiskt 1 minut efter registreringsbekräftelsen via Brevo scheduledAt
const EMAIL_MARKETING_SCHEMA_VERSION = 4;

function parseAllowedProductIdsJson(raw?: string | null): string[] | undefined {
  if (!raw || !raw.trim()) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return undefined;
    const ids = parsed.map((id) => String(id).trim()).filter(Boolean);
    return ids.length > 0 ? ids : undefined;
  } catch {
    return undefined;
  }
}

function stableSeedFromString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function toEmailCouponOffer(record: DiscountCouponRecord): EmailCouponOffer {
  return {
    code: record.code,
    discountPercent: record.discount_percent,
    maxDeductionSek: record.max_deduction_sek,
    expiresAt: record.expires_at,
    campaignLabel: record.campaign_label,
    categoryLabel: record.category_label,
    categorySlug: record.category_slug,
    restrictToCategory: record.restrict_to_category === 1,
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
  const mapped = mapPreferenceRow(
    updated.rows[0] as unknown as Record<string, unknown>
  );

  // Synka samtyckesstatus till Brevo Contacts (inväntas med kort timeout så Vercel inte avbryter anropet)
  await syncBrevoContact({
    email: mapped.email,
    name: mapped.customer_name,
    segment: mapped.marketing_opt_in === 1 ? "new_customers" : "unsubscribed",
    marketingOptIn: mapped.marketing_opt_in === 1,
    consentedAt: mapped.consented_at,
  }).catch(() => {});

  return mapped;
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

  const unsubEmail = String(found.rows[0].email ?? "");
  if (unsubEmail) {
    // Synka omedelbar avregistrering till Brevo Contacts blacklist (inväntas så Vercel inte avbryter)
    await blacklistBrevoContact(unsubEmail).catch(() => {});
  }

  return { success: true, email: unsubEmail };
}

async function buildSelectionForEmail(params: {
  type: AutomatedEmailType;
  recipientKey: string;
  additionalRecipientKeys?: readonly string[];
  userId?: string | null;
  email?: string | null;
  desiredCount: number;
  promoCode?: string;
  discountBadge?: string;
  preferVariationIndex?: number;
  excludeProductIds?: ReadonlySet<string>;
  couponCategorySlug?: string | null;
  allowedProductIds?: readonly string[];
  customerInterest?: CustomerInterestProfile;
  catalog?: Awaited<ReturnType<typeof fetchEligibleEmailCatalog>>;
  popularCounts?: Awaited<ReturnType<typeof getPopularProductOrderCounts>>;
  nowMs?: number;
}): Promise<SelectRecommendationsResult> {
  const [catalog, popularCounts, history, interest] = await Promise.all([
    params.catalog ? Promise.resolve(params.catalog) : fetchEligibleEmailCatalog(400),
    params.popularCounts
      ? Promise.resolve(params.popularCounts)
      : getPopularProductOrderCounts(),
    loadEmailHistorySnapshot(params.recipientKey, params.nowMs, {
      additionalRecipientKeys: params.additionalRecipientKeys,
    }),
    params.customerInterest
      ? Promise.resolve(params.customerInterest)
      : params.recipientKey !== "__global__" && (params.userId || params.email)
        ? getCustomerInterestProfile({
            userId: params.userId,
            email: params.email,
          }).catch(() => undefined)
        : Promise.resolve(undefined),
  ]);

  return selectEmailRecommendations({
    requestedType: params.type,
    catalog,
    popularCounts,
    history,
    customerInterest: interest,
    desiredCount: params.desiredCount,
    promoCode: params.promoCode,
    discountBadge: params.discountBadge,
    preferVariationIndex: params.preferVariationIndex,
    excludeProductIds: params.excludeProductIds,
    couponCategorySlug: params.couponCategorySlug,
    allowedProductIds: params.allowedProductIds,
    nowMs: params.nowMs,
  });
}

type PreparedCustomerCouponResult =
  | {
      status: "ready";
      coupon: DiscountCouponRecord;
      offerKey: string;
      dispatchId: string;
      allowedProductIds?: string[];
      offerTitle?: string;
      offerSubtitle?: string;
    }
  | { status: "all_sent" }
  | { status: "already_dispatched" };

/**
 * Väljer och reserverar EXAKT EN (1) aktuell, giltig och tidigare ej skickad
 * rabattkupong för kunden — aldrig alla kuponger samtidigt och aldrig samma
 * rabattkupong upprepade gånger till samma kund.
 */
async function prepareNextCouponForCustomer(params: {
  userId?: string | null;
  email: string;
  emailType: "welcome" | "coupon_campaign";
  campaignId?: string | null;
  catalog: Awaited<ReturnType<typeof fetchEligibleEmailCatalog>>;
  activeCampaignCoupons?: readonly DiscountCouponRecord[];
  preferredTierPercent?: CouponTierPercent | null;
  codePrefix: string;
  validHoursMode: "welcome" | "campaign";
  seedIndex?: number;
  nowMs: number;
}): Promise<PreparedCustomerCouponResult> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const [dispatchedHistory, customerPendingCoupons, activeCampaignCoupons] =
    await Promise.all([
      getCustomerDispatchedCouponHistory({
        userId: params.userId,
        email: normalizedEmail,
      }),
      getPendingPersonalCouponsForCustomer({
        userId: params.userId,
        email: normalizedEmail,
        nowMs: params.nowMs,
      }),
      params.activeCampaignCoupons
        ? Promise.resolve([...params.activeCampaignCoupons])
        : getActiveCampaignCoupons(params.nowMs, 30),
    ]);

  const triedOfferKeys = new Set<string>(dispatchedHistory.offerKeys);
  const triedCouponCodes = new Set<string>(dispatchedHistory.couponCodes);
  const triedTiers = new Set<number>(dispatchedHistory.tiers);

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = selectNextOfferForCustomer({
      customerEmail: normalizedEmail,
      customerPendingCoupons,
      activeCampaignCoupons,
      dispatchedOfferKeys: triedOfferKeys,
      dispatchedCouponCodes: triedCouponCodes,
      dispatchedTiers: triedTiers,
      preferredTierPercent: params.preferredTierPercent,
      nowMs: params.nowMs,
    });

    if (!candidate) {
      return { status: "all_sent" };
    }

    if (candidate.kind === "existing_coupon") {
      const existing = candidate.coupon;
      const reservation = await reserveCustomerCouponDispatch({
        userId: params.userId,
        email: normalizedEmail,
        offerKey: candidate.offerKey,
        couponId: existing.id,
        couponCode: existing.code,
        discountPercent: existing.discount_percent,
        source: existing.source,
        campaignId: params.campaignId ?? existing.campaign_id,
        emailType: params.emailType,
        nowMs: params.nowMs,
      });

      if (!reservation.reserved || !reservation.dispatchId) {
        triedOfferKeys.add(candidate.offerKey);
        triedCouponCodes.add(existing.code.toUpperCase());
        continue;
      }

      return {
        status: "ready",
        coupon: existing,
        offerKey: candidate.offerKey,
        dispatchId: reservation.dispatchId,
        allowedProductIds: parseAllowedProductIdsJson(
          existing.allowed_product_ids_json
        ),
      };
    }

    const offer = candidate.offer;
    const profile = getCouponCampaignProfileByTheme(offer.visualTheme);
    const showcaseImageUrl = pickCouponShowcaseImage({
      catalog: params.catalog,
      profile,
      seedIndex: params.seedIndex,
    });
    const validHours =
      params.validHoursMode === "welcome"
        ? offer.validHoursWelcome
        : offer.validHoursCampaign;

    const placeholderCode = `PENDING-${offer.percent}-${crypto
      .randomUUID()
      .slice(0, 6)
      .toUpperCase()}`;
    const reservation = await reserveCustomerCouponDispatch({
      userId: params.userId,
      email: normalizedEmail,
      offerKey: offer.offerKey,
      couponCode: placeholderCode,
      discountPercent: offer.percent,
      source: params.emailType === "welcome" ? "welcome" : "automation_12h",
      campaignId: params.campaignId ?? offer.offerKey,
      emailType: params.emailType,
      nowMs: params.nowMs,
    });

    if (!reservation.reserved || !reservation.dispatchId) {
      triedOfferKeys.add(offer.offerKey);
      triedTiers.add(offer.percent);
      continue;
    }

    try {
      const coupon = await createDiscountCoupon({
        tierPercent: offer.percent,
        userId: params.userId,
        email: normalizedEmail,
        campaignId: offer.offerKey,
        campaignLabel: offer.campaignLabel,
        source: params.emailType === "welcome" ? "welcome" : "automation_12h",
        validHours,
        maxUses: 1,
        codePrefix: params.codePrefix,
        categorySlug: offer.categorySlug,
        categoryLabel: offer.categoryLabel,
        restrictToCategory: offer.restrictToCategory,
        preventDuplicate: true,
        imageUrl: showcaseImageUrl,
        offerUrl: offer.offerUrl,
        minOrderSek: offer.minOrderSek,
        termsText: offer.termsText,
        visualTheme: offer.visualTheme,
        nowMs: params.nowMs,
      });

      return {
        status: "ready",
        coupon,
        offerKey: offer.offerKey,
        dispatchId: reservation.dispatchId,
        offerTitle: offer.title,
        offerSubtitle: offer.subtitle,
      };
    } catch (createErr) {
      await releaseCustomerCouponDispatch(reservation.dispatchId);
      throw createErr;
    }
  }

  return { status: "already_dispatched" };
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

    let confirmationUrl: string | undefined;
    try {
      const confirmToken = await createRegistrationConfirmationToken({
        userId: params.userId,
        email: targetEmail,
        name: params.name ?? pref?.customer_name,
        source: "register",
      });
      confirmationUrl = buildRegistrationConfirmationUrl(
        appUrl,
        confirmToken.token
      );
    } catch (tokenErr) {
      console.error("createRegistrationConfirmationToken failed:", tokenErr);
    }

    const rendered = renderAutomatedEmail({
      type: "registration_confirmation",
      customerName: params.name ?? pref?.customer_name,
      customerEmail: targetEmail,
      unsubscribeUrl: `${appUrl}/account`,
      appUrl,
      welcomeOfferPending,
      confirmationUrl,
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
 * Automatiskt utskick av den aktuella rabattkupongen direkt efter att kunden
 * bekräftat sin registrering — skickas ENDAST om kunden är registrerad och har
 * godkänt marknadsföring.
 *
 * - För nyregistrerade kunder (`consent_source = 'register'`) krävs att
 *   registreringsbekräftelsen redan har skickats så ordningen alltid hålls.
 * - Skickar EXAKT EN (1) aktuell rabattkupong enligt angivna villkor och
 *   rabattprocent (exempelvis 100 %) — aldrig alla skapade kuponger samtidigt.
 * - Atomisk reservation via `welcome_sent_at` samt `customer_coupon_dispatches`
 *   förhindrar dubbla utskick och säkerställer att samma kupong aldrig skickas
 *   upprepade gånger till samma kund.
 * - Inkluderar varierande, relevanta produktrekommendationer.
 */
export async function sendWelcomeEmailIfConsented(params: {
  userId: string;
  email: string;
  name?: string | null;
  preferredTierPercent?: CouponTierPercent | null;
  scheduledAt?: string;
  delayMs?: number;
  nowMs?: number;
}): Promise<{
  sent: boolean;
  reason?: string;
  couponCode?: string;
  discountPercent?: CouponTierPercent;
  offerKey?: string;
  scheduledAt?: string;
}> {
  let claimedTimestamp: string | null = null;
  let claimedUserId: string | null = null;
  let reservedDispatchId: string | null = null;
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

    const [catalog, popularCounts, activeCampaignCoupons] = await Promise.all([
      fetchEligibleEmailCatalog(400).catch(() => []),
      getPopularProductOrderCounts().catch(() => new Map<string, number>()),
      syncCouponsFromExternalSources({ nowMs })
        .then(() => getActiveCampaignCoupons(nowMs, 30))
        .catch(() => []),
    ]);

    const envTier = getDefaultWelcomeCouponTier();
    const resolvedPreferredTier: CouponTierPercent | null =
      params.preferredTierPercent ??
      (envTier !== null && isValidCouponTier(envTier) ? envTier : null);

    const userSeed = stableSeedFromString(pref.user_id || pref.email);
    const prepared = await prepareNextCouponForCustomer({
      userId: pref.user_id,
      email: pref.email,
      emailType: "welcome",
      catalog,
      activeCampaignCoupons,
      preferredTierPercent: resolvedPreferredTier,
      codePrefix: "VALKOMMEN",
      validHoursMode: "welcome",
      seedIndex: userSeed,
      nowMs,
    });

    if (prepared.status !== "ready") {
      await db.execute({
        sql: `
          UPDATE email_marketing_preferences
          SET welcome_sent_at = NULL, updated_at = ?
          WHERE user_id = ? AND welcome_sent_at = ?
        `,
        args: [new Date().toISOString(), claimedUserId, claimedTimestamp],
      });
      return {
        sent: false,
        reason:
          prepared.status === "all_sent"
            ? "all_coupons_already_sent"
            : "already_dispatched",
      };
    }

    reservedDispatchId = prepared.dispatchId;
    const welcomeCoupon = prepared.coupon;
    const couponOffer = toEmailCouponOffer(welcomeCoupon);

    const selection = await buildSelectionForEmail({
      type: "welcome",
      recipientKey: pref.user_id,
      additionalRecipientKeys: ["__global__"],
      userId: pref.user_id,
      email: pref.email,
      desiredCount: 4,
      preferVariationIndex: (userSeed % 12) + 1,
      couponCategorySlug: welcomeCoupon.category_slug,
      allowedProductIds: prepared.allowedProductIds,
      catalog,
      popularCounts,
      nowMs,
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
      const effectiveWelcomeSentIso =
        result.scheduledAt ?? resolvedScheduledAt ?? claimIso;
      const tasks: Promise<unknown>[] = [
        markCustomerCouponDispatchSent(prepared.dispatchId, {
          couponId: welcomeCoupon.id,
          couponCode: welcomeCoupon.code,
        }),
        recordEmailProductHistory({
          recipientKey: pref.user_id,
          theme: selection.resolvedTheme,
          layoutVariant: selection.layoutVariant,
          copyVariant: selection.copyVariant.key,
          products: selection.products,
          promoCode: welcomeCoupon.code,
        }),
        db.execute({
          sql: `
            UPDATE email_marketing_preferences
            SET welcome_sent_at = ?,
                last_coupon_tier = ?,
                coupon_campaign_step = coupon_campaign_step + 1,
                updated_at = ?
            WHERE user_id = ? AND welcome_sent_at = ?
          `,
          args: [
            effectiveWelcomeSentIso,
            welcomeCoupon.discount_percent,
            new Date().toISOString(),
            pref.user_id,
            claimIso,
          ],
        }),
      ];
      await Promise.all(tasks);
    } else {
      if (reservedDispatchId) {
        await releaseCustomerCouponDispatch(reservedDispatchId);
      }
      if (claimedTimestamp && claimedUserId) {
        await db.execute({
          sql: `
            UPDATE email_marketing_preferences
            SET welcome_sent_at = NULL, updated_at = ?
            WHERE user_id = ? AND welcome_sent_at = ?
          `,
          args: [new Date().toISOString(), claimedUserId, claimedTimestamp],
        });
      }
    }

    return {
      sent: result.success,
      reason: result.error,
      couponCode: result.success ? welcomeCoupon.code : undefined,
      discountPercent: result.success
        ? welcomeCoupon.discount_percent
        : undefined,
      offerKey: result.success ? prepared.offerKey : undefined,
      scheduledAt: result.success
        ? result.scheduledAt ?? resolvedScheduledAt
        : undefined,
    };
  } catch (error) {
    if (reservedDispatchId) {
      await releaseCustomerCouponDispatch(reservedDispatchId).catch(() => {});
    }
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
 * 2. Den aktuella rabattkupongen skickas automatiskt direkt efter att kunden
 *    har bekräftat sin registrering (en kupong åt gången, med varierande
 *    produktrekommendationer, vid godkänt samtycke)
 */
export async function runPostRegistrationEmailSequence(params: {
  userId: string;
  email: string;
  name?: string | null;
  sendWelcome: boolean;
  preferredTierPercent?: CouponTierPercent | null;
  welcomeDelayMs?: number;
  nowMs?: number;
}): Promise<{
  confirmation: { sent: boolean; reason?: string };
  welcome: {
    sent: boolean;
    reason?: string;
    couponCode?: string;
    discountPercent?: CouponTierPercent;
    offerKey?: string;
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

  const confirmationDoneMs = params.nowMs ?? Date.now();
  const delayMs =
    typeof params.welcomeDelayMs === "number" &&
    Number.isFinite(params.welcomeDelayMs) &&
    params.welcomeDelayMs >= 0
      ? params.welcomeDelayMs
      : getWelcomeDelayMinutes() * 60 * 1000;

  const welcome = await sendWelcomeEmailIfConsented({
    userId: params.userId,
    email: params.email,
    name: params.name,
    preferredTierPercent: params.preferredTierPercent,
    delayMs,
    nowMs: confirmationDoneMs,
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

    // Rensa eventuell övergiven varukorg eftersom kunden nu slutfört köpet
    if (params.userId?.trim()) {
      await clearAbandonedCartSnapshot(params.userId.trim()).catch(() => {});
    }

    // GDPR: skicka endast marknadsföringsrekommendationer om kunden har giltigt
    // samtycke och inte har avregistrerat sig
    const pref = await getUserMarketingPreference({
      userId: params.userId,
      email: normalizedEmail,
    });
    const unsubscribed = await isCustomerExplicitlyUnsubscribed({
      userId: params.userId,
      email: normalizedEmail,
    });
    const hasConsent = Boolean(
      pref && pref.marketing_opt_in === 1 && !pref.unsubscribed_at && !unsubscribed
    );

    const recordId = `orec-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    if (!hasConsent) {
      const skipReason = unsubscribed ? "unsubscribed" : "no_consent";
      await db.execute({
        sql: `
          INSERT OR IGNORE INTO order_recommendation_emails
            (id, order_ref, order_number, stripe_session_id, payment_intent_id, user_id, email, status, reason, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'skipped', ?, ?)
        `,
        args: [
          recordId,
          orderRef,
          orderNumber || null,
          stripeSessionId,
          paymentIntentId,
          params.userId ?? null,
          normalizedEmail,
          skipReason,
          now,
        ],
      });
      return { sent: false, skipped: true, reason: skipReason };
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
      userId: params.userId,
      email: normalizedEmail,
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
      subject: "15 % RABATT – Din personliga kupong och utvalda favoriter hos Noweste",
      headline: "15 % RABATT JUST NU",
      message: "Klicka på kupongen för att aktivera din personliga rabatt i butiken.",
      campaignLabel: "BLIXTKUPONG · 15 % RABATT",
    },
    {
      subject: "Din 15 % medlemskupong hos Noweste",
      headline: "MEDLEMSBONUS: 15 % RABATT",
      message: "Aktivera din personliga rabattkod direkt med ett klick.",
      campaignLabel: "MEDLEMSKUPONG · 15 % RABATT",
    },
  ],
  20: [
    {
      subject: "20 % RABATT – Tidsbegränsat erbjudande hos Noweste",
      headline: "20 % RABATT JUST NU",
      message: "Klicka på kupongbilden och shoppa dina favoriter med 20 % RABATT.",
      campaignLabel: "KAMPANJKUPONG · 20 % RABATT",
    },
    {
      subject: "20 % RABATT + nya personliga favoriter hos Noweste",
      headline: "20 % EXKLUSIV KUPONG",
      message: "Din personliga rabattkod aktiveras direkt i varukorgen och kassan.",
      campaignLabel: "EXKLUSIV KUPONG · 20 % RABATT",
    },
  ],
  25: [
    {
      subject: "25 % RABATT – Handplockade favoriter väntar hos Noweste",
      headline: "25 % RABATT JUST NU",
      message: "Lås upp 25 % RABATT på utvalda produkter med ett enda klick.",
      campaignLabel: "BLIXTERBJUDANDE · 25 % RABATT",
    },
    {
      subject: "Exklusivt: 25 % RABATT aktiveras direkt i kassan",
      headline: "25 % MEDLEMSDEAL",
      message: "Passa på medan din personliga rabattkupong fortfarande är aktiv.",
      campaignLabel: "MEDLEMSDEAL · 25 % RABATT",
    },
  ],
  30: [
    {
      subject: "30 % RABATT – Tidsbegränsad superkupong i 2 timmar",
      headline: "SUPERKUPONG: 30 % RABATT",
      message: "Tidsbegränsad 30 % RABATT — aktivera din kupong med ett klick.",
      campaignLabel: "SUPERKUPONG · 30 % RABATT",
    },
    {
      subject: "30 % VIP-kupong upplåst hos Noweste",
      headline: "30 % VIP-KUPONG",
      message: "Klicka direkt på kupongen för att lösa in din rabatt i butiken.",
      campaignLabel: "VIP-KUPONG · 30 % RABATT",
    },
  ],
  35: [
    {
      subject: "35 % RABATT – Särskild kampanjkupong utvald för dig",
      headline: "35 % KAMPANJKUPONG",
      message: "Din exklusiva 35 % rabattkupong är redo att användas nu.",
      campaignLabel: "KAMPANJSLÄPP · 35 % RABATT",
    },
    {
      subject: "Få 35 % RABATT på utvalda bästsäljare hos Noweste",
      headline: "35 % RABATT PÅ FAVORITER",
      message: "Aktivera kupongen direkt och upptäck våra rekommenderade produkter.",
      campaignLabel: "BÄSTSÄLJARKUPONG · 35 % RABATT",
    },
  ],
  40: [
    {
      subject: "40 % RABATT – Tidsbegränsad superkampanj hos Noweste",
      headline: "MEGA-KUPONG: 40 % RABATT",
      message: "Aktivera din personliga 40 % rabattkupong innan tiden löper ut.",
      campaignLabel: "MEGA-KUPONG · 40 % RABATT",
    },
    {
      subject: "VIP-släpp: 40 % RABATT hos Noweste",
      headline: "40 % VIP-SLÄPP",
      message: "Aktivera din personliga kupong med ett klick och handla direkt.",
      campaignLabel: "VIP-SLÄPP · 40 % RABATT",
    },
  ],
  45: [
    {
      subject: "45 % RABATT – Blixtkampanj på rekommenderade favoriter",
      headline: "45 % BLIXTKAMPANJ",
      message: "Säkra 45 % RABATT direkt med din personliga rabattkupong.",
      campaignLabel: "BLIXTKAMPANJ · 45 % RABATT",
    },
    {
      subject: "Upplåst för dig: 45 % RABATT hos Noweste",
      headline: "45 % EXKLUSIV BONUS",
      message: "Klicka för att aktivera din kupong automatiskt i varukorgen.",
      campaignLabel: "EXKLUSIV BONUS · 45 % RABATT",
    },
  ],
  50: [
    {
      subject: "50 % RABATT – Halva priset-kupong aktiverad hos Noweste",
      headline: "50 % SUPERERBJUDANDE",
      message: "Din personliga 50 % rabattkupong gäller nu under begränsad tid.",
      campaignLabel: "SUPERERBJUDANDE · 50 % RABATT",
    },
    {
      subject: "Flash Sale: 50 % RABATT på utvalda favoriter",
      headline: "50 % FLASH SALE",
      message: "Aktivera kupongen med ett klick innan kampanjen stänger.",
      campaignLabel: "FLASH SALE · 50 % RABATT",
    },
  ],
  60: [
    {
      subject: "60 % RABATT – Extra stark medlemskupong hos Noweste",
      headline: "60 % EXTRA RABATT",
      message: "Lås upp 60 % RABATT på dina favoriter med ett enda klick.",
      campaignLabel: "GULDKUPONG · 60 % RABATT",
    },
    {
      subject: "VIP-erbjudande: 60 % RABATT i 2 timmar",
      headline: "60 % VIP-ERBJUDANDE",
      message: "Din tidsbegränsade rabattkupong är klar att aktiveras nu.",
      campaignLabel: "VIP-ERBJUDANDE · 60 % RABATT",
    },
  ],
  65: [
    {
      subject: "65 % RABATT – Tidsbegränsat specialsläpp hos Noweste",
      headline: "65 % SPECIALSLÄPP",
      message: "Ta del av 65 % RABATT på handplockade produkter just nu.",
      campaignLabel: "SPECIALSLÄPP · 65 % RABATT",
    },
    {
      subject: "Exklusiv kupong: 65 % RABATT redo för dig",
      headline: "65 % EXKLUSIV KUPONG",
      message: "Klicka på kupongen nedan för automatisk aktivering i kassan.",
      campaignLabel: "EXKLUSIV KUPONG · 65 % RABATT",
    },
  ],
  70: [
    {
      subject: "70 % RABATT – Stort blixterbjudande hos Noweste",
      headline: "70 % BLIXTERBJUDANDE",
      message: "En av våra mest eftertraktade kuponger — aktivera 70 % RABATT nu.",
      campaignLabel: "BLIXTERBJUDANDE · 70 % RABATT",
    },
    {
      subject: "70 % RABATT upplåst på rekommenderade produkter",
      headline: "70 % SUPERDEAL",
      message: "Passa på medan din personliga rabattkupong fortfarande gäller.",
      campaignLabel: "SUPERDEAL · 70 % RABATT",
    },
  ],
  75: [
    {
      subject: "75 % RABATT – VIP-kampanj på utvalda favoriter hos Noweste",
      headline: "75 % VIP-KAMPANJ",
      message: "Din exklusiva 75 % rabattkupong aktiveras direkt med ett klick.",
      campaignLabel: "VIP-KAMPANJ · 75 % RABATT",
    },
    {
      subject: "Begränsad tid: 75 % RABATT väntar på ditt konto",
      headline: "75 % BEGRÄNSAT SLÄPP",
      message: "Klicka på kupongen och utforska utvalda favoriter direkt.",
      campaignLabel: "BEGRÄNSAT SLÄPP · 75 % RABATT",
    },
  ],
  80: [
    {
      subject: "80 % RABATT – Exklusivt storerbjudande hos Noweste",
      headline: "80 % STORERBJUDANDE",
      message: "Aktivera din personliga 80 % rabattkupong innan nedräkningen slutar.",
      campaignLabel: "STORERBJUDANDE · 80 % RABATT",
    },
    {
      subject: "80 % RABATT – Särskild belöningskupong för dig",
      headline: "80 % BELÖNINGSKUPONG",
      message: "Lös in din rabatt direkt i varukorgen och kassan.",
      campaignLabel: "BELÖNINGSKUPONG · 80 % RABATT",
    },
  ],
  85: [
    {
      subject: "85 % RABATT – Toppkampanj just nu hos Noweste",
      headline: "85 % TOPPKAMPANJ",
      message: "Din personliga 85 % rabattkupong är aktiv under begränsad tid.",
      campaignLabel: "TOPPKAMPANJ · 85 % RABATT",
    },
    {
      subject: "Exklusivt för dig: 85 % RABATT på utvalda produkter",
      headline: "85 % VIP-BELÖNING",
      message: "Klicka direkt för att aktivera din kupong i butiken.",
      campaignLabel: "VIP-BELÖNING · 85 % RABATT",
    },
  ],
  95: [
    {
      subject: "95 % RABATT – Sällsynt VIP-kupong upplåst hos Noweste",
      headline: "95 % VIP-KUPONG",
      message: "En sällsynt 95 % rabattkupong är reserverad för dig just nu.",
      campaignLabel: "SÄLLSYNT VIP · 95 % RABATT",
    },
    {
      subject: "95 % RABATT – Exklusivt blixtsläpp i 2 timmar",
      headline: "95 % BLIXTSLÄPP",
      message: "Aktivera med ett klick och se dina rekommenderade produkter.",
      campaignLabel: "BLIXTSLÄPP · 95 % RABATT",
    },
  ],
  100: [
    {
      subject: "100 % RABATT – Vår mest exklusiva toppkupong hos Noweste",
      headline: "100 % TOPPKUPONG",
      message: "Vår högsta rabattnivå är upplåst för dig — gäller under begränsad tid.",
      campaignLabel: "TOPPKUPONG · 100 % RABATT",
    },
    {
      subject: "100 % VIP-SLÄPP – Aktivera din unika kupong hos Noweste",
      headline: "100 % VIP-SLÄPP",
      message: "Klicka på kupongen för att aktivera den direkt i butiken och kassan.",
      campaignLabel: "VIP-SLÄPP · 100 % RABATT",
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
  skippedAllSentCount: number;
  skippedUnsubscribedCount: number;
  sentCount: number;
  failedCount: number;
  couponsCreated: Array<{
    email: string;
    code: string;
    offerKey: string;
    discountPercent: CouponTierPercent;
    maxDeductionSek: number;
  }>;
  errors: string[];
}

export type SixteenHourRecipientStage =
  | "send_registration_then_welcome"
  | "send_welcome"
  | "cooldown"
  | "send_coupon_campaign";

/**
 * Avgör vilket steg i automatiseringskedjan en samtyckt kund befinner sig i:
 * 1. Registreringsbekräftelse (direkt) -> Separat mejl med erbjudanden & rabattkuponger
 * 2. Därefter 12 timmars väntetid innan nästa återkommande kupongkampanj
 * 3. Återkommande nya erbjudanden och rabattkuponger automatiskt var 12:e timme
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
    const intervalMs = getConfiguredCouponIntervalMs();
    // Tillåt upp till 2 minuters cron-jitter vid >= 1h intervall så att en
    // Vercel Cron som triggas några sekunder tidigt aldrig hoppar över en hel cykel.
    const cronJitterGraceMs =
      intervalMs >= 60 * 60 * 1000 ? 2 * 60 * 1000 : 0;
    const effectiveIntervalMs = intervalMs - cronJitterGraceMs;
    if (recipient.last_coupon_email_at) {
      const lastCouponMs = Date.parse(recipient.last_coupon_email_at);
      if (
        Number.isFinite(lastCouponMs) &&
        nowMs - lastCouponMs < effectiveIntervalMs
      ) {
        return "cooldown";
      }
    } else if (recipient.welcome_sent_at) {
      const welcomeMs = Date.parse(recipient.welcome_sent_at);
      if (
        Number.isFinite(welcomeMs) &&
        nowMs - welcomeMs < effectiveIntervalMs
      ) {
        return "cooldown";
      }
    }
  }

  return "send_coupon_campaign";
}

async function countRecentMarketingSends(params: {
  email?: string;
  windowMs: number;
  nowMs: number;
}): Promise<number> {
  try {
    const cutoffIso = new Date(params.nowMs - params.windowMs).toISOString();
    const sql = params.email
      ? `
          SELECT COUNT(*) AS cnt
          FROM email_send_logs
          WHERE lower(email) = ?
            AND status = 'sent'
            AND type != 'registration_confirmation'
            AND created_at >= ?
        `
      : `
          SELECT COUNT(*) AS cnt
          FROM email_send_logs
          WHERE status = 'sent'
            AND type != 'registration_confirmation'
            AND created_at >= ?
        `;
    const args = params.email
      ? [params.email.trim().toLowerCase(), cutoffIso]
      : [cutoffIso];
    const res = await db.execute({ sql, args });
    return Number(res.rows[0]?.cnt ?? 0) || 0;
  } catch {
    return 0;
  }
}

/**
 * Automatiserat kampanj- och rabattkupongflöde (standard: var 12:e timme,
 * konfigurerbart via EMAIL_CAMPAIGN_INTERVAL_MINUTES) med frekvensbegränsning
 * per kund och globalt dygns-tak för att undvika spam.
 *
 * - Skickar endast till registrerade kunder som har godkänt marknadsföring.
 * - Respekterar alltid avregistreringar i både `email_marketing_preferences` och `newsletter_subscribers`.
 * - Säkerställer strikt ordning:
 *   1) registreringsbekräftelse (direkt)
 *   2) separat mejl med aktuella erbjudanden och rabattkuponger
 *   3) återkommande nya erbjudanden och rabattkuponger var 12:e timme.
 * - Förhindrar dubbla utskick via frekvensbegränsning och atomisk reservation.
 * - Inaktiverar utgångna kuponger automatiskt och förhindrar identiska dubblettkuponger.
 */
export async function runSixteenHourCouponAutomation(options?: {
  createdBy?: string | null;
  force?: boolean;
  nowMs?: number;
}): Promise<SixteenHourAutomationResult> {
  await ensureEmailMarketingTables();
  const nowMs = options?.nowMs ?? Date.now();
  const force = Boolean(options?.force);

  if (!force && !isMarketingAutomationEnabled()) {
    return {
      campaignId: null,
      totalConsented: 0,
      eligibleCount: 0,
      skippedCooldownCount: 0,
      skippedAllSentCount: 0,
      skippedUnsubscribedCount: 0,
      sentCount: 0,
      failedCount: 0,
      couponsCreated: [],
      errors: [],
    };
  }

  const recipients = await getConsentedRegisteredCustomers();
  const appUrl = getAppUrl();
  const dayMs = 24 * 60 * 60 * 1000;
  const maxPerCustomerDay = getMaxMarketingPerCustomerPerDay();
  const globalDailyCap = getDailyGlobalMarketingCap();

  // Inaktivera utgångna kuponger, synka externa källor och ladda katalog en gång per körning
  const [catalog, popularCounts, globalSentLast24h, activeCampaignCoupons] =
    await Promise.all([
      fetchEligibleEmailCatalog(400).catch(() => []),
      getPopularProductOrderCounts().catch(() => new Map<string, number>()),
      force
        ? Promise.resolve(0)
        : countRecentMarketingSends({ windowMs: dayMs, nowMs }),
      syncCouponsFromExternalSources({ nowMs })
        .then(() => getActiveCampaignCoupons(nowMs, 30))
        .catch(() => []),
      deactivateExpiredCoupons(nowMs).catch(() => 0),
    ]);

  let remainingGlobalQuota = force
    ? Number.POSITIVE_INFINITY
    : Math.max(0, globalDailyCap - globalSentLast24h);

  const campaignId = `camp12h-${crypto.randomUUID().slice(0, 10)}`;
  let eligibleCount = 0;
  let skippedCooldownCount = 0;
  let skippedAllSentCount = 0;
  let skippedUnsubscribedCount = 0;
  let sentCount = 0;
  let failedCount = 0;
  const couponsCreated: SixteenHourAutomationResult["couponsCreated"] = [];
  const errors: string[] = [];
  let sampleSubject = "Automatisk rabattkupongkampanj – Noweste";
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
        nowMs,
      });
      skippedCooldownCount++;
      continue;
    }

    if (stage === "send_welcome") {
      const confirmedMs = recipient.registration_confirmed_at
        ? Date.parse(recipient.registration_confirmed_at)
        : Number.NaN;
      const targetWelcomeMs = Number.isFinite(confirmedMs)
        ? confirmedMs + getWelcomeDelayMinutes() * 60 * 1000
        : nowMs;
      const remainingDelayMs = Math.max(0, targetWelcomeMs - nowMs);
      await sendWelcomeEmailIfConsented({
        userId: recipient.user_id,
        email: recipient.email,
        name: recipient.customer_name,
        delayMs: remainingDelayMs > 5_000 ? remainingDelayMs : undefined,
        nowMs,
      });
      skippedCooldownCount++;
      continue;
    }

    if (stage === "cooldown") {
      skippedCooldownCount++;
      continue;
    }

    if (!force) {
      if (remainingGlobalQuota <= 0) {
        skippedCooldownCount++;
        continue;
      }
      const customerSent24h = await countRecentMarketingSends({
        email: recipient.email,
        windowMs: dayMs,
        nowMs,
      });
      if (customerSent24h >= maxPerCustomerDay) {
        skippedCooldownCount++;
        continue;
      }
    }

    // Atomisk reservation förhindrar dubbla 12-timmarsutskick vid samtidiga körningar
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

    let reservedDispatchId: string | null = null;

    try {
      const prepared = await prepareNextCouponForCustomer({
        userId: recipient.user_id,
        email: recipient.email,
        emailType: "coupon_campaign",
        campaignId,
        catalog,
        activeCampaignCoupons,
        codePrefix: "NW",
        validHoursMode: "campaign",
        seedIndex: recipient.coupon_campaign_step + 1,
        nowMs,
      });

      if (prepared.status !== "ready") {
        if (prepared.status === "all_sent") {
          skippedAllSentCount++;
        } else {
          skippedCooldownCount++;
        }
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
        continue;
      }

      reservedDispatchId = prepared.dispatchId;
      eligibleCount++;

      const coupon = prepared.coupon;
      const nextTier = coupon.discount_percent;
      const copy = pickCouponCampaignCopy(
        nextTier,
        recipient.coupon_campaign_step
      );
      const couponOffer = toEmailCouponOffer(coupon);

      const selection = await buildSelectionForEmail({
        type: "coupon_campaign",
        recipientKey: recipient.user_id,
        additionalRecipientKeys: ["__global__"],
        userId: recipient.user_id,
        email: recipient.email,
        desiredCount: 6,
        preferVariationIndex: recipient.coupon_campaign_step + 1,
        couponCategorySlug: coupon.category_slug,
        allowedProductIds: prepared.allowedProductIds,
        catalog,
        popularCounts,
        nowMs,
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
        tags: ["coupon-campaign-12h"],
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
        remainingGlobalQuota = Math.max(0, remainingGlobalQuota - 1);
        sampleSubject = rendered.subject;
        samplePromoCode = coupon.code;
        sampleProductSlugs = selection.products.map((p) => p.slug);
        couponsCreated.push({
          email: recipient.email,
          code: coupon.code,
          offerKey: prepared.offerKey,
          discountPercent: coupon.discount_percent,
          maxDeductionSek: coupon.max_deduction_sek,
        });

        await Promise.all([
          markCustomerCouponDispatchSent(prepared.dispatchId, {
            couponId: coupon.id,
            couponCode: coupon.code,
          }),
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
        if (reservedDispatchId) {
          await releaseCustomerCouponDispatch(reservedDispatchId);
        }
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
      if (reservedDispatchId) {
        await releaseCustomerCouponDispatch(reservedDispatchId).catch(() => {});
      }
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
        VALUES (?, 'coupon_campaign', ?, NULL, NULL, ?, '12H AUTOMATION', 'discounts', 'coupon_campaign', 'grid_2col', 'automation_12h', 1, 0, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        campaignId,
        sampleSubject,
        samplePromoCode,
        JSON.stringify(sampleProductSlugs),
        eligibleCount,
        sentCount,
        failedCount,
        options?.createdBy ?? "cron_12h",
        new Date(nowMs).toISOString(),
      ],
    });
  }

  return {
    campaignId: eligibleCount > 0 ? campaignId : null,
    totalConsented: recipients.length,
    eligibleCount,
    skippedCooldownCount,
    skippedAllSentCount,
    skippedUnsubscribedCount,
    sentCount,
    failedCount,
    couponsCreated,
    errors,
  };
}

/**
 * Officiell funktion för automatiska 12-timmars erbjudande- och rabattkupongutskick.
 */
export const runTwelveHourCouponAutomation = runSixteenHourCouponAutomation;
export const evaluateTwelveHourRecipientStage = evaluateSixteenHourRecipientStage;

/**
 * Bakåtkompatibelt alias.
 */
export const runSixteenMinuteCouponAutomation = runSixteenHourCouponAutomation;

export interface AbandonedCartAutomationResult {
  candidateCount: number;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
}

/**
 * Automatisk påminnelse för kunder i segmentet `abandoned_cart`.
 *
 * - Skickas endast till registrerade kunder med aktivt marknadsföringssamtycke.
 * - Visar exakt produkterna i kundens varukorg (bild, namn, pris, länk) samt
 *   en tidsbegränsad personlig rabattkupong när lämpligt.
 * - Respekterar alltid frekvensbegränsning per kund/dygn och skickar aldrig
 *   upprepade påminnelser för samma varukorgsinnehåll.
 *
 * Inputs: optional `{ nowMs, createdBy, force, includeCoupon }`.
 * Output: `AbandonedCartAutomationResult`.
 * Failure modes: fångar fel per mottagare och rapporterar i `errors`.
 */
export async function runAbandonedCartAutomation(options?: {
  nowMs?: number;
  createdBy?: string | null;
  force?: boolean;
  includeCoupon?: boolean;
}): Promise<AbandonedCartAutomationResult> {
  await ensureEmailMarketingTables();
  const nowMs = options?.nowMs ?? Date.now();
  const force = Boolean(options?.force);

  if (!force && !isMarketingAutomationEnabled()) {
    return {
      candidateCount: 0,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
    };
  }

  const candidates = await getAbandonedCartCandidates({ nowMs });
  if (candidates.length === 0) {
    return {
      candidateCount: 0,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
    };
  }

  const appUrl = getAppUrl();
  const dayMs = 24 * 60 * 60 * 1000;
  const maxPerCustomerDay = getMaxMarketingPerCustomerPerDay();
  const globalDailyCap = getDailyGlobalMarketingCap();
  const globalSent24h = force
    ? 0
    : await countRecentMarketingSends({ windowMs: dayMs, nowMs });
  let remainingGlobalQuota = force
    ? Number.POSITIVE_INFINITY
    : Math.max(0, globalDailyCap - globalSent24h);

  let sentCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (const candidate of candidates) {
    const unsubscribed = await isCustomerExplicitlyUnsubscribed({
      userId: candidate.userId,
      email: candidate.email,
    });
    if (unsubscribed) {
      skippedCount++;
      continue;
    }

    if (!force) {
      if (remainingGlobalQuota <= 0) {
        skippedCount++;
        continue;
      }
      const customerSent24h = await countRecentMarketingSends({
        email: candidate.email,
        windowMs: dayMs,
        nowMs,
      });
      if (customerSent24h >= maxPerCustomerDay) {
        skippedCount++;
        continue;
      }
    }

    let couponOffer: EmailCouponOffer | undefined;
    if (options?.includeCoupon !== false) {
      try {
        const coupon = await createDiscountCoupon({
          tierPercent: 15,
          userId: candidate.userId,
          email: candidate.email,
          campaignId: "abandoned-cart",
          campaignLabel: "VARUKORGSKUPONG · 15 % RABATT",
          source: "automation_16h",
          validHours: 2,
          maxUses: 1,
          codePrefix: "KORG",
          preventDuplicate: true,
          imageUrl: candidate.items[0]?.image ?? null,
          offerUrl: "/cart",
          visualTheme: "coral_flash",
          nowMs,
        });
        couponOffer = toEmailCouponOffer(coupon);
      } catch {
        couponOffer = undefined;
      }
    }

    const cartCards: EmailProductCard[] = candidate.items.slice(0, 6).map((item) => ({
      name: item.name,
      slug: item.slug || item.product_id,
      price: item.price,
      compare_price: null,
      imageUrl: item.image ?? null,
      categoryName: item.categoryName ?? null,
      isDiscounted: false,
      discountPercent: null,
      badgeLabel: item.quantity > 1 ? `${item.quantity} st i korgen` : "I din varukorg",
    }));

    const unsubscribeUrl = buildUnsubscribeUrl(candidate.unsubscribeToken);
    const rendered = renderAutomatedEmail({
      type: "abandoned_cart",
      customerName: candidate.customerName,
      customerEmail: candidate.email,
      unsubscribeUrl,
      appUrl,
      couponOffer,
      products: cartCards,
    });

    const res = await sendRawEmail({
      to: candidate.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      tags: ["abandoned-cart-reminder"],
    });

    await logEmailSend({
      userId: candidate.userId,
      email: candidate.email,
      type: "abandoned_cart",
      subject: rendered.subject,
      status: res.success ? "sent" : "failed",
      providerId: res.id,
      errorMessage: res.error,
    });

    if (res.success) {
      sentCount++;
      remainingGlobalQuota = Math.max(0, remainingGlobalQuota - 1);
      await markAbandonedCartReminded(candidate.userId, candidate.cartHash, nowMs);
    } else {
      failedCount++;
      if (res.error) errors.push(`${candidate.email}: ${res.error}`);
    }
  }

  return {
    candidateCount: candidates.length,
    sentCount,
    skippedCount,
    failedCount,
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
    const testRecipientKey = `test:${targetEmail}`;
    const previewUnsub = `${appUrl}/account`;
    let testCouponOffer: EmailCouponOffer | undefined;
    let couponCategorySlug: string | null = null;
    const [testCatalog, testPopularCounts] = await Promise.all([
      fetchEligibleEmailCatalog(400).catch(() => []),
      getPopularProductOrderCounts().catch(() => new Map<string, number>()),
    ]);

    if (input.type === "coupon_campaign" || input.type === "welcome") {
      const varIdx = input.variationIndex ?? 0;
      const offer =
        CREATED_COUPON_OFFERS[
          Math.abs(Math.floor(varIdx)) % CREATED_COUPON_OFFERS.length
        ];
      const profile = getCouponCampaignProfileByTheme(offer.visualTheme);
      const primaryImg = pickCouponShowcaseImage({
        catalog: testCatalog,
        profile,
        seedIndex: varIdx,
      });

      const created = await createDiscountCoupon({
        tierPercent: offer.percent,
        email: targetEmail,
        campaignId: offer.offerKey,
        campaignLabel: offer.campaignLabel,
        source: input.type === "welcome" ? "welcome" : "manual",
        validHours:
          input.type === "welcome"
            ? offer.validHoursWelcome
            : offer.validHoursCampaign,
        maxUses: 1,
        codePrefix: input.type === "welcome" ? "VALKOMMEN" : "NW",
        categorySlug: offer.categorySlug,
        categoryLabel: offer.categoryLabel,
        restrictToCategory: offer.restrictToCategory,
        minOrderSek: offer.minOrderSek,
        termsText: offer.termsText,
        imageUrl: primaryImg,
        offerUrl: offer.offerUrl,
        visualTheme: offer.visualTheme,
      });
      testCouponOffer = toEmailCouponOffer(created);
      couponCategorySlug = created.category_slug;
    }

    const testSelection = await buildSelectionForEmail({
      type: input.type,
      recipientKey: testRecipientKey,
      desiredCount,
      promoCode: input.promoCode,
      discountBadge: input.discountBadge,
      preferVariationIndex: input.variationIndex,
      couponCategorySlug,
      catalog: testCatalog,
      popularCounts: testPopularCounts,
    });

    const rendered = renderAutomatedEmail(
      buildRenderOptionsFromSelection({
        type: input.type,
        selection: testSelection,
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

    if (res.success) {
      await recordEmailProductHistory({
        recipientKey: testRecipientKey,
        theme: testSelection.resolvedTheme,
        layoutVariant: testSelection.layoutVariant,
        copyVariant: testSelection.copyVariant.key,
        products: testSelection.products,
        promoCode: testCouponOffer?.code ?? testSelection.promoCodeToShow,
      });
    }

    return {
      campaignId: null,
      recipientCount: 1,
      sentCount: res.success ? 1 : 0,
      failedCount: res.success ? 0 : 1,
      errors: res.error ? [res.error] : [],
      selection: buildSelectionMeta(testSelection),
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

  const [allConsentedRecipients, broadcastCatalog, broadcastPopularCounts] =
    await Promise.all([
      getConsentedRegisteredCustomers(),
      fetchEligibleEmailCatalog(400).catch(() => []),
      getPopularProductOrderCounts().catch(() => new Map<string, number>()),
    ]);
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

  for (let rIdx = 0; rIdx < recipients.length; rIdx++) {
    const recipient = recipients[rIdx];
    const recipientSelection = await buildSelectionForEmail({
      type: input.type,
      recipientKey: recipient.user_id,
      additionalRecipientKeys: ["__global__"],
      userId: recipient.user_id,
      email: recipient.email,
      desiredCount,
      promoCode: input.promoCode,
      discountBadge: input.discountBadge,
      preferVariationIndex:
        (input.variationIndex ?? 0) + recipient.coupon_campaign_step + rIdx,
      catalog: broadcastCatalog,
      popularCounts: broadcastPopularCounts,
    });

    const unsubscribeUrl = buildUnsubscribeUrl(recipient.unsubscribe_token);
    const rendered = renderAutomatedEmail(
      buildRenderOptionsFromSelection({
        type: input.type,
        selection: recipientSelection,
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
      await Promise.all([
        db.execute({
          sql: `UPDATE email_marketing_preferences SET last_campaign_email_at = ?, updated_at = ? WHERE user_id = ?`,
          args: [new Date().toISOString(), new Date().toISOString(), recipient.user_id],
        }),
        recordEmailProductHistory({
          campaignId,
          recipientKey: recipient.user_id,
          theme: recipientSelection.resolvedTheme,
          layoutVariant: recipientSelection.layoutVariant,
          copyVariant: recipientSelection.copyVariant.key,
          products: recipientSelection.products,
          promoCode: recipientSelection.promoCodeToShow,
        }),
      ]);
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
  const appUrl = getAppUrl();
  const varIdx = input.variationIndex ?? 0;
  let previewCouponOffer: EmailCouponOffer | undefined;
  let previewCouponCategorySlug: string | null = null;
  const [previewCatalog, previewPopularCounts] = await Promise.all([
    fetchEligibleEmailCatalog(200).catch(() => []),
    getPopularProductOrderCounts().catch(() => new Map<string, number>()),
  ]);

  if (input.type === "coupon_campaign" || input.type === "welcome") {
    const offer =
      CREATED_COUPON_OFFERS[
        Math.abs(Math.floor(varIdx)) % CREATED_COUPON_OFFERS.length
      ];
    const spec = COUPON_TIERS[offer.percent];
    const profile = getCouponCampaignProfileByTheme(offer.visualTheme);
    const primaryImg = pickCouponShowcaseImage({
      catalog: previewCatalog,
      profile,
      seedIndex: varIdx,
    });
    previewCouponCategorySlug = offer.categorySlug;
    previewCouponOffer = {
      code:
        input.promoCode?.trim().toUpperCase() ||
        (input.type === "welcome"
          ? `VALKOMMEN${offer.percent}-DEMO`
          : `NW${offer.percent}-DEMO9`),
      discountPercent: spec.percent,
      maxDeductionSek: spec.maxDeductionSek,
      expiresAt: new Date(
        Date.now() +
          (input.type === "welcome"
            ? offer.validHoursWelcome
            : offer.validHoursCampaign) *
            60 *
            60 *
            1000
      ).toISOString(),
      campaignLabel: offer.campaignLabel,
      categoryLabel: offer.categoryLabel,
      categorySlug: offer.categorySlug,
      restrictToCategory: offer.restrictToCategory,
      imageUrl: primaryImg,
      offerUrl: offer.offerUrl,
      visualTheme: offer.visualTheme,
      minOrderSek: offer.minOrderSek,
      termsText: offer.termsText,
    };
  }

  const selection = await buildSelectionForEmail({
    type: input.type,
    recipientKey: "__global__",
    desiredCount,
    promoCode: input.promoCode,
    discountBadge: input.discountBadge,
    preferVariationIndex: varIdx,
    couponCategorySlug: previewCouponCategorySlug,
    catalog: previewCatalog,
    popularCounts: previewPopularCounts,
  });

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
    segments,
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
    getCustomerSegmentCounts().catch(() => ({
      new_customers: 0,
      returning_customers: 0,
      purchased_customers: 0,
      abandoned_cart: 0,
      unsubscribed_excluded: 0,
    })),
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
    segments,
    marketingConfig: getMarketingConfigSummary(),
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
