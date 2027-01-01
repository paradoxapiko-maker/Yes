import crypto from "crypto";
import { db } from "@/lib/db";
import {
  COUPON_TIERS,
  createDiscountCoupon,
  deactivateExpiredCoupons,
  ensureCouponTables,
  getActiveCampaignCoupons,
  getCustomerDispatchedCouponHistory,
  getPendingPersonalCouponsForCustomer,
  isValidCouponTier,
  markCustomerCouponDispatchSent,
  reserveCustomerCouponDispatch,
  type CouponTierPercent,
  type CouponVisualTheme,
  type DiscountCouponRecord,
} from "@/lib/coupons";
import {
  CREATED_COUPON_OFFERS,
  getOfferKeyForCouponRecord,
  isCouponRecordEligibleForDispatch,
  selectNextOfferForCustomer,
  type CreatedCouponOffer,
} from "@/lib/couponOffers";
import {
  getCouponCampaignProfileByTheme,
  pickCouponShowcaseImage,
} from "@/lib/couponVisuals";
import {
  fetchEligibleEmailCatalog,
  getPopularProductOrderCounts,
  loadEmailHistorySnapshot,
  recordEmailProductHistory,
  selectEmailRecommendations,
  type EmailHistorySnapshot,
  type SelectedEmailProduct,
} from "@/lib/emailRecommendations";
import { getCustomerInterestProfile } from "@/lib/customerPersonalization";
import { getDefaultWelcomeCouponTier } from "@/lib/marketingConfig";
import { resolvePublicEmailAppUrl } from "@/lib/emailLayout";

export const CONFIRMATION_TOKEN_TTL_DAYS = 14;
export const CONFIRMATION_HANDOFF_COOKIE = "noweste_reg_confirm_token";
/** Lättviktig klientläsbar flaggcookie som signalerar väntande bekräftelseerbjudanden även om query-parametrar rensats vid omdirigering. */
export const CONFIRMATION_READY_COOKIE = "noweste_confirm_ready";
const CONFIRMATION_SCHEMA_VERSION = 1;

const globalForRegConfirm = globalThis as typeof globalThis & {
  __regConfirmSchemaVersion?: number;
};

export interface RegistrationConfirmationTokenRecord {
  token: string;
  user_id: string | null;
  email: string;
  customer_name: string | null;
  source: "register" | "google" | "newsletter";
  confirmed_at: string | null;
  offers_shown_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface ConfirmationCouponItem {
  id: string;
  offerKey: string;
  code: string;
  discountPercent: CouponTierPercent;
  /** Internt avdrag — exponeras aldrig som kr-belopp i kundens gränssnitt. */
  maxDeductionSek: number;
  deductedSek: number;
  campaignLabel: string;
  title: string;
  subtitle: string;
  categorySlug: string | null;
  categoryLabel: string;
  restrictToCategory: boolean;
  minOrderSek: number;
  termsText: string;
  expiresAt: string;
  offerUrl: string;
  imageUrl: string | null;
  visualTheme: CouponVisualTheme;
  /** "ready" = redan skapad aktiv kupongkod; "unlockable" = hämtas och aktiveras med ett klick. */
  mode: "ready" | "unlockable";
}

export interface PostConfirmationOffersBundle {
  shouldShow: boolean;
  reason?:
    | "invalid_token"
    | "expired_token"
    | "already_shown"
    | "no_valid_offers";
  token?: string;
  customerName?: string | null;
  customerEmail?: string;
  confirmedAt?: string;
  coupons: ConfirmationCouponItem[];
  products: SelectedEmailProduct[];
}

/**
 * Skapar fristående tabeller för registreringsbekräftelsetokens samt spårning
 * av vilka rabattkuponger och erbjudanden som redan visats för kunden på
 * webbplatsen, utan att ändra befintliga tabeller (users, orders, products).
 *
 * Inputs: none.
 * Output: Promise<void>.
 * Failure modes: throws if database connection fails.
 */
export async function ensureRegistrationConfirmationTables(): Promise<void> {
  if (
    globalForRegConfirm.__regConfirmSchemaVersion ===
    CONFIRMATION_SCHEMA_VERSION
  ) {
    return;
  }

  await ensureCouponTables();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS registration_confirmation_tokens (
      token TEXT PRIMARY KEY,
      user_id TEXT,
      email TEXT NOT NULL,
      customer_name TEXT,
      source TEXT NOT NULL DEFAULT 'register',
      confirmed_at TEXT,
      offers_shown_at TEXT,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_reg_confirm_tokens_email
    ON registration_confirmation_tokens (email, created_at DESC)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_reg_confirm_tokens_user
    ON registration_confirmation_tokens (user_id, created_at DESC)
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS customer_offer_impressions (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      email TEXT NOT NULL,
      offer_key TEXT NOT NULL,
      coupon_code TEXT,
      discount_percent INTEGER NOT NULL,
      channel TEXT NOT NULL DEFAULT 'web_confirmation',
      shown_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(email, offer_key, channel)
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_offer_impressions_email
    ON customer_offer_impressions (email, shown_at DESC)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_offer_impressions_user
    ON customer_offer_impressions (user_id, shown_at DESC)
  `);

  globalForRegConfirm.__regConfirmSchemaVersion = CONFIRMATION_SCHEMA_VERSION;
}

function mapTokenRow(
  row: Record<string, unknown>
): RegistrationConfirmationTokenRecord {
  const rawSource = String(row.source ?? "register");
  const source: RegistrationConfirmationTokenRecord["source"] =
    rawSource === "google" || rawSource === "newsletter"
      ? rawSource
      : "register";
  return {
    token: String(row.token ?? ""),
    user_id: typeof row.user_id === "string" && row.user_id ? row.user_id : null,
    email: String(row.email ?? "").trim().toLowerCase(),
    customer_name:
      typeof row.customer_name === "string" && row.customer_name.trim()
        ? row.customer_name.trim()
        : null,
    source,
    confirmed_at:
      typeof row.confirmed_at === "string" && row.confirmed_at
        ? row.confirmed_at
        : null,
    offers_shown_at:
      typeof row.offers_shown_at === "string" && row.offers_shown_at
        ? row.offers_shown_at
        : null,
    expires_at: String(row.expires_at ?? ""),
    created_at: String(row.created_at ?? ""),
  };
}

/**
 * Bygger publik HTTPS-bekräftelselänk till `/api/auth/confirm-registration`
 * för användning i registrerings- och bekräftelsemejl.
 *
 * Inputs: `appUrl`, `token`, optional `redirectTo` relative path.
 * Output: public HTTPS URL string.
 * Failure modes: pure function, never throws.
 */
export function buildRegistrationConfirmationUrl(
  appUrl: string,
  token: string,
  redirectTo?: string | null
): string {
  const base = resolvePublicEmailAppUrl(appUrl);
  const params = new URLSearchParams();
  params.set("token", token);
  if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
    params.set("to", redirectTo);
  }
  return `${base}/api/auth/confirm-registration?${params.toString()}`;
}

/**
 * Skapar en säker engångs-/bekräftelsetoken för registreringsbekräftelsemejlet.
 *
 * Inputs: customer identity (`userId`, `email`, `name`, `source`, optional `nowMs`).
 * Output: created `RegistrationConfirmationTokenRecord`.
 * Failure modes: throws on DB error.
 */
export async function createRegistrationConfirmationToken(params: {
  userId?: string | null;
  email: string;
  name?: string | null;
  source?: "register" | "google" | "newsletter";
  nowMs?: number;
}): Promise<RegistrationConfirmationTokenRecord> {
  await ensureRegistrationConfirmationTables();
  const nowMs = params.nowMs ?? Date.now();
  const normalizedEmail = params.email.trim().toLowerCase();
  const token = crypto.randomBytes(24).toString("hex");
  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(
    nowMs + CONFIRMATION_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  const source = params.source ?? "register";

  await db.execute({
    sql: `
      INSERT INTO registration_confirmation_tokens
        (token, user_id, email, customer_name, source, confirmed_at, offers_shown_at, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?)
    `,
    args: [
      token,
      params.userId?.trim() || null,
      normalizedEmail,
      params.name?.trim() || null,
      source,
      expiresAt,
      createdAt,
    ],
  });

  return {
    token,
    user_id: params.userId?.trim() || null,
    email: normalizedEmail,
    customer_name: params.name?.trim() || null,
    source,
    confirmed_at: null,
    offers_shown_at: null,
    expires_at: expiresAt,
    created_at: createdAt,
  };
}

/**
 * Hämtar en registreringsbekräftelsetoken från databasen.
 */
export async function getRegistrationConfirmationToken(
  token: string
): Promise<RegistrationConfirmationTokenRecord | null> {
  const clean = token.trim();
  if (!clean) return null;
  await ensureRegistrationConfirmationTables();
  const res = await db.execute({
    sql: `SELECT * FROM registration_confirmation_tokens WHERE token = ? LIMIT 1`,
    args: [clean],
  });
  if (res.rows.length === 0) return null;
  return mapTokenRow(res.rows[0] as unknown as Record<string, unknown>);
}

/**
 * Slutför registreringsbekräftelsen när kunden klickar på länken i bekräftelsemejlet.
 * Markerar `confirmed_at` (idempotent) och uppdaterar `email_marketing_preferences.registration_confirmed_at`.
 *
 * Inputs: `token`, optional `nowMs`.
 * Output: `{ valid, expired?, record? }`.
 * Failure modes: returns `{ valid: false }` for unknown or expired tokens.
 */
export async function completeRegistrationConfirmation(
  token: string,
  nowMs = Date.now()
): Promise<{
  valid: boolean;
  expired?: boolean;
  record?: RegistrationConfirmationTokenRecord;
}> {
  const record = await getRegistrationConfirmationToken(token);
  if (!record) {
    return { valid: false };
  }

  const expiresMs = Date.parse(record.expires_at);
  if (Number.isFinite(expiresMs) && nowMs > expiresMs) {
    return { valid: false, expired: true, record };
  }

  const nowIso = new Date(nowMs).toISOString();
  const confirmedAt = record.confirmed_at ?? nowIso;

  if (!record.confirmed_at) {
    await db.execute({
      sql: `
        UPDATE registration_confirmation_tokens
        SET confirmed_at = COALESCE(confirmed_at, ?)
        WHERE token = ?
      `,
      args: [confirmedAt, record.token],
    });
  }

  // Säkerställ att kundens `registration_confirmed_at` i e-postpreferenser är satt
  if (record.user_id) {
    await db
      .execute({
        sql: `
          UPDATE email_marketing_preferences
          SET registration_confirmed_at = COALESCE(registration_confirmed_at, ?),
              updated_at = ?
          WHERE user_id = ?
        `,
        args: [confirmedAt, nowIso, record.user_id],
      })
      .catch(() => {});
  }

  return {
    valid: true,
    record: {
      ...record,
      confirmed_at: confirmedAt,
    },
  };
}

/**
 * Hämtar nycklar och kupongkoder för erbjudanden som redan har visats för kunden
 * på webbplatsen efter bekräftelse så samma kuponger inte visas upprepade gånger.
 */
export async function getCustomerShownWebOffers(params: {
  userId?: string | null;
  email: string;
}): Promise<{
  offerKeys: Set<string>;
  couponCodes: Set<string>;
}> {
  const offerKeys = new Set<string>();
  const couponCodes = new Set<string>();
  const userId = params.userId?.trim() || null;
  const email = params.email.trim().toLowerCase();
  if (!userId && !email) return { offerKeys, couponCodes };

  try {
    await ensureRegistrationConfirmationTables();
    const clause =
      userId && email
        ? "(user_id = ? OR lower(email) = ?)"
        : userId
          ? "user_id = ?"
          : "lower(email) = ?";
    const args = userId && email ? [userId, email] : [userId || email];

    const res = await db.execute({
      sql: `
        SELECT offer_key, coupon_code
        FROM customer_offer_impressions
        WHERE channel = 'web_confirmation'
          AND ${clause}
      `,
      args,
    });

    for (const row of res.rows) {
      const key = typeof row.offer_key === "string" ? row.offer_key.trim() : "";
      const code =
        typeof row.coupon_code === "string"
          ? row.coupon_code.trim().toUpperCase()
          : "";
      if (key) offerKeys.add(key);
      if (code) couponCodes.add(code);
    }
  } catch (error) {
    console.error("getCustomerShownWebOffers error:", error);
  }

  return { offerKeys, couponCodes };
}

/**
 * Hämtar kundens aktiva, giltiga och outnyttjade personliga rabattkuponger
 * i `discount_coupons` (t.ex. välkomstkupongen som skapades vid registrering).
 */
async function getCustomerActivePersonalCoupons(params: {
  userId?: string | null;
  email: string;
  nowMs: number;
}): Promise<DiscountCouponRecord[]> {
  const userId = params.userId?.trim() || null;
  const email = params.email.trim().toLowerCase();
  if (!userId && !email) return [];

  try {
    await ensureCouponTables();
    const nowIso = new Date(params.nowMs).toISOString();
    const clause =
      userId && email
        ? "(user_id = ? OR lower(email) = ?)"
        : userId
          ? "user_id = ?"
          : "lower(email) = ?";
    const args = userId && email ? [userId, email] : [userId || email];

    const res = await db.execute({
      sql: `
        SELECT * FROM discount_coupons
        WHERE is_active = 1
          AND ${clause}
          AND (campaign_id IS NULL OR campaign_id != 'abandoned-cart')
          AND expires_at > ?
          AND (valid_from IS NULL OR valid_from <= ?)
          AND used_count < max_uses
        ORDER BY discount_percent DESC, created_at DESC
        LIMIT 10
      `,
      args: [...args, nowIso, nowIso],
    });

    return res.rows.map((row) => {
      const r = row as unknown as Record<string, unknown>;
      const pct = Number(r.discount_percent ?? 15);
      const validPct: CouponTierPercent = isValidCouponTier(pct) ? pct : 15;
      const spec = COUPON_TIERS[validPct];
      const rawMax = Number(r.max_deduction_sek ?? spec.maxDeductionSek);
      return {
        id: String(r.id ?? ""),
        code: String(r.code ?? "").toUpperCase(),
        discount_percent: validPct,
        max_deduction_sek:
          Number.isFinite(rawMax) && rawMax > 0
            ? Math.min(rawMax, spec.maxDeductionSek)
            : spec.maxDeductionSek,
        user_id: typeof r.user_id === "string" ? r.user_id : null,
        email: typeof r.email === "string" ? r.email : null,
        campaign_id: typeof r.campaign_id === "string" ? r.campaign_id : null,
        campaign_label:
          typeof r.campaign_label === "string" ? r.campaign_label : null,
        source: String(r.source ?? "welcome") as DiscountCouponRecord["source"],
        expires_at: String(r.expires_at ?? ""),
        valid_from: typeof r.valid_from === "string" ? r.valid_from : null,
        max_uses: Number(r.max_uses ?? 1),
        used_count: Number(r.used_count ?? 0),
        is_active: Number(r.is_active ?? 1) === 1 ? 1 : 0,
        external_source:
          typeof r.external_source === "string" ? r.external_source : null,
        external_id: typeof r.external_id === "string" ? r.external_id : null,
        category_slug:
          typeof r.category_slug === "string" ? r.category_slug : null,
        category_label:
          typeof r.category_label === "string" ? r.category_label : null,
        restrict_to_category: Number(r.restrict_to_category ?? 0) === 1 ? 1 : 0,
        allowed_product_ids_json:
          typeof r.allowed_product_ids_json === "string"
            ? r.allowed_product_ids_json
            : null,
        image_url: typeof r.image_url === "string" ? r.image_url : null,
        offer_url: typeof r.offer_url === "string" ? r.offer_url : null,
        min_order_sek: Number(r.min_order_sek ?? 0) || 0,
        terms_text: typeof r.terms_text === "string" ? r.terms_text : null,
        visual_theme:
          (typeof r.visual_theme === "string"
            ? (r.visual_theme as CouponVisualTheme)
            : null) ?? "amber_aurora",
        synced_at: typeof r.synced_at === "string" ? r.synced_at : null,
        created_at: String(r.created_at ?? ""),
        updated_at: String(r.updated_at ?? ""),
      };
    });
  } catch (error) {
    console.error("getCustomerActivePersonalCoupons error:", error);
    return [];
  }
}

function couponRecordToConfirmationItem(
  record: DiscountCouponRecord,
  mode: "ready" | "unlockable"
): ConfirmationCouponItem {
  const offerKey = getOfferKeyForCouponRecord(record);
  const matchingCatalogOffer = CREATED_COUPON_OFFERS.find(
    (o) => o.offerKey === offerKey || o.percent === record.discount_percent
  );
  const spec = COUPON_TIERS[record.discount_percent];
  const minOrderSek = record.min_order_sek > 0 ? Math.ceil(record.min_order_sek) : 0;
  const restrictToCategory = record.restrict_to_category === 1;
  const categoryLabel =
    record.category_label ||
    matchingCatalogOffer?.categoryLabel ||
    "Utvalda favoriter";

  const termsParts: string[] = [];
  if (minOrderSek > 0) {
    termsParts.push(`Min. ordervärde ${minOrderSek} kr`);
  }
  if (restrictToCategory && categoryLabel) {
    termsParts.push(`Gäller kategori: ${categoryLabel}`);
  }
  if (record.terms_text?.trim()) {
    termsParts.push(record.terms_text.trim());
  } else {
    termsParts.push("Gäller 1 gång i kassan · Aktiveras med ett klick");
  }

  return {
    id: record.id,
    offerKey,
    code: record.code,
    discountPercent: record.discount_percent,
    maxDeductionSek: spec.maxDeductionSek,
    deductedSek: spec.maxDeductionSek,
    campaignLabel:
      record.campaign_label ||
      matchingCatalogOffer?.campaignLabel ||
      `${record.discount_percent} % RABATT`,
    title:
      matchingCatalogOffer?.title ||
      `${record.discount_percent} % exklusiv medlemsrabatt`,
    subtitle:
      matchingCatalogOffer?.subtitle ||
      "Aktivera och använd direkt i din varukorg och kassa",
    categorySlug: record.category_slug,
    categoryLabel,
    restrictToCategory,
    minOrderSek,
    termsText: termsParts.join(" · "),
    expiresAt: record.expires_at,
    offerUrl: record.offer_url || "/products?sale=true",
    imageUrl: record.image_url,
    visualTheme: record.visual_theme ?? "amber_aurora",
    mode,
  };
}

function catalogOfferToUnlockableItem(
  offer: CreatedCouponOffer,
  nowMs: number,
  imageUrl: string | null
): ConfirmationCouponItem {
  const spec = COUPON_TIERS[offer.percent];
  const expiresAt = new Date(
    nowMs + offer.validHoursCampaign * 60 * 60 * 1000
  ).toISOString();

  return {
    id: offer.id,
    offerKey: offer.offerKey,
    code: "",
    discountPercent: offer.percent,
    maxDeductionSek: spec.maxDeductionSek,
    deductedSek: spec.maxDeductionSek,
    campaignLabel: offer.campaignLabel,
    title: offer.title,
    subtitle: offer.subtitle,
    categorySlug: offer.categorySlug,
    categoryLabel: offer.categoryLabel,
    restrictToCategory: offer.restrictToCategory,
    minOrderSek: offer.minOrderSek,
    termsText: offer.termsText,
    expiresAt,
    offerUrl: offer.offerUrl,
    imageUrl,
    visualTheme: offer.visualTheme,
    mode: "unlockable",
  };
}

/**
 * Ren selektor som sammanställer kundens aktuella, giltiga och tidigare ej
 * visade rabattkuponger och erbjudanden direkt efter bekräftelsen (max 3 st:
 * 1 primär aktiv kupong + upp till 2 kompletterande giltiga erbjudanden).
 *
 * - Visar ENDAST giltiga och relevanta erbjudanden.
 * - Visar ALDRIG samma rabattkuponger upprepade gånger.
 * - Visar ALDRIG utgångna, inaktiva eller förbrukade kuponger.
 *
 * Inputs: customer identity, active DB coupons, shown web history, `nowMs`.
 * Output: `ConfirmationCouponItem[]` (0–3 distinct valid items).
 * Failure modes: pure function, never throws.
 */
export function buildPostConfirmationCouponList(params: {
  customerEmail: string;
  activePersonalCoupons: readonly DiscountCouponRecord[];
  activeCampaignCoupons: readonly DiscountCouponRecord[];
  shownOfferKeys: ReadonlySet<string>;
  shownCouponCodes: ReadonlySet<string>;
  dispatchedOfferKeys?: ReadonlySet<string>;
  maxItems?: number;
  nowMs: number;
  pickImageForOffer?: (offer: CreatedCouponOffer, idx: number) => string | null;
}): ConfirmationCouponItem[] {
  const maxItems = Math.max(1, Math.min(params.maxItems ?? 3, 3));
  const picked: ConfirmationCouponItem[] = [];
  const usedKeys = new Set<string>(params.shownOfferKeys);
  const usedCodes = new Set<string>(
    [...params.shownCouponCodes].map((c) => c.trim().toUpperCase())
  );
  const usedPercents = new Set<number>();

  // 1. Kundens aktiva, giltiga, outnyttjade personliga kuponger (t.ex. 100 % välkomstkupong)
  for (const coupon of params.activePersonalCoupons) {
    if (picked.length >= maxItems) break;
    if (
      !isCouponRecordEligibleForDispatch(coupon, {
        email: params.customerEmail,
        nowMs: params.nowMs,
      })
    ) {
      continue;
    }
    const key = getOfferKeyForCouponRecord(coupon);
    const code = coupon.code.trim().toUpperCase();
    if (usedKeys.has(key) || usedCodes.has(code)) continue;

    picked.push(couponRecordToConfirmationItem(coupon, "ready"));
    usedKeys.add(key);
    usedCodes.add(code);
    usedPercents.add(coupon.discount_percent);
  }

  // 2. Aktiva externa/synkade/globala kampanjkuponger (Doxa / XML / API / admin)
  for (const campaignCoupon of params.activeCampaignCoupons) {
    if (picked.length >= maxItems) break;
    if (
      !isCouponRecordEligibleForDispatch(campaignCoupon, {
        email: params.customerEmail,
        nowMs: params.nowMs,
      })
    ) {
      continue;
    }
    const key = getOfferKeyForCouponRecord(campaignCoupon);
    const code = campaignCoupon.code.trim().toUpperCase();
    if (usedKeys.has(key) || usedCodes.has(code)) continue;

    picked.push(couponRecordToConfirmationItem(campaignCoupon, "ready"));
    usedKeys.add(key);
    usedCodes.add(code);
    usedPercents.add(campaignCoupon.discount_percent);
  }

  // 3. Komplettera med giltiga, tidigare ej visade skapade erbjudanden (t.ex. 85 %, 70 %)
  let offerIdx = 0;
  for (const offer of CREATED_COUPON_OFFERS) {
    if (picked.length >= maxItems) break;
    if (usedKeys.has(offer.offerKey)) continue;
    if (usedPercents.has(offer.percent)) continue;
    if (params.dispatchedOfferKeys?.has(offer.offerKey)) continue;

    const img = params.pickImageForOffer
      ? params.pickImageForOffer(offer, offerIdx)
      : null;
    picked.push(catalogOfferToUnlockableItem(offer, params.nowMs, img));
    usedKeys.add(offer.offerKey);
    usedPercents.add(offer.percent);
    offerIdx += 1;
  }

  return picked;
}

function stableHash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Hämtar komplett underlag för Temu-flödet direkt efter bekräftelsemejlet:
 * - Validerar token och bekräftelsestatus
 * - Säkerställer att kunden har minst en aktiv, giltig och tidigare ej visad kupong (t.ex. 100 %)
 * - Filtrerar bort redan visade kuponger (aldrig upprepade visningar vid omladdning/återbesök)
 * - Väljer varierande, relevanta produktrekommendationer utifrån kundhistorik och katalog
 *
 * Inputs: `{ token, nowMs }`.
 * Output: `PostConfirmationOffersBundle`.
 * Failure modes: never throws; returns `{ shouldShow: false, reason, coupons: [], products: [] }`.
 */
export async function getPostConfirmationOffersBundle(params: {
  token: string;
  nowMs?: number;
}): Promise<PostConfirmationOffersBundle> {
  const nowMs = params.nowMs ?? Date.now();
  try {
    const confirmed = await completeRegistrationConfirmation(
      params.token,
      nowMs
    );
    if (!confirmed.valid || !confirmed.record) {
      return {
        shouldShow: false,
        reason: confirmed.expired ? "expired_token" : "invalid_token",
        coupons: [],
        products: [],
      };
    }

    const tokenRecord = confirmed.record;

    // Om erbjudandena redan har visats för denna bekräftelsetoken, visa inte samma popup igen
    if (tokenRecord.offers_shown_at) {
      return {
        shouldShow: false,
        reason: "already_shown",
        token: tokenRecord.token,
        customerName: tokenRecord.customer_name,
        customerEmail: tokenRecord.email,
        confirmedAt: tokenRecord.confirmed_at ?? undefined,
        coupons: [],
        products: [],
      };
    }

    const emptyHistory: EmailHistorySnapshot = {
      recentProductIds: new Set<string>(),
      recentProductSlugs: new Set<string>(),
      lastDispatchProductIds: new Set<string>(),
      productLastSentAt: new Map<string, number>(),
      recentThemes: [],
      recentLayoutVariants: [],
      recentCopyVariants: [],
      recentPromoCodes: new Set<string>(),
      sendsSinceLastDiscount: 99,
      lastDiscountSentAt: null,
    };

    const [
      shownWeb,
      dispatchedHistory,
      existingPersonalCoupons,
      activeCampaignCoupons,
      catalog,
      popularCounts,
      pendingManualCoupons,
    ] = await Promise.all([
      getCustomerShownWebOffers({
        userId: tokenRecord.user_id,
        email: tokenRecord.email,
      }).catch(() => ({
        offerKeys: new Set<string>(),
        couponCodes: new Set<string>(),
      })),
      getCustomerDispatchedCouponHistory({
        userId: tokenRecord.user_id,
        email: tokenRecord.email,
      }).catch(() => ({
        offerKeys: new Set<string>(),
        couponCodes: new Set<string>(),
        tiers: new Set<number>(),
      })),
      getCustomerActivePersonalCoupons({
        userId: tokenRecord.user_id,
        email: tokenRecord.email,
        nowMs,
      }).catch(() => []),
      // Läs redan synkade aktiva kampanjkuponger direkt från databasen utan att
      // blockera sidvisningen på externa leverantörsanrop.
      getActiveCampaignCoupons(nowMs, 20).catch(() => []),
      fetchEligibleEmailCatalog(250).catch(() => []),
      getPopularProductOrderCounts().catch(() => new Map<string, number>()),
      getPendingPersonalCouponsForCustomer({
        userId: tokenRecord.user_id,
        email: tokenRecord.email,
        nowMs,
      }).catch(() => []),
      deactivateExpiredCoupons(nowMs).catch(() => 0),
    ]);

    const personalCoupons = [...existingPersonalCoupons];

    // Om kunden ännu inte har en aktiv personlig kupong (t.ex. ej marknadsföringssamtycke
    // vid registrering, Google OAuth eller nyhetsbrev), skapa en giltig kupong nu
    // (exempelvis 100 % VIP TOPPKUPONG) så att kunden möts av sin aktuella rabattkupong direkt.
    const hasUnseenPersonalCoupon = personalCoupons.some((c) => {
      const key = getOfferKeyForCouponRecord(c);
      return (
        !shownWeb.offerKeys.has(key) &&
        !shownWeb.couponCodes.has(c.code.toUpperCase())
      );
    });

    if (!hasUnseenPersonalCoupon) {
      const envTier = getDefaultWelcomeCouponTier();
      const preferredTier: CouponTierPercent | null =
        envTier !== null && isValidCouponTier(envTier) ? envTier : null;

      const combinedSeenKeys = new Set<string>([
        ...shownWeb.offerKeys,
        ...dispatchedHistory.offerKeys,
      ]);
      const combinedSeenCodes = new Set<string>([
        ...shownWeb.couponCodes,
        ...dispatchedHistory.couponCodes,
      ]);

      const nextOffer = selectNextOfferForCustomer({
        customerEmail: tokenRecord.email,
        customerPendingCoupons: pendingManualCoupons,
        activeCampaignCoupons,
        dispatchedOfferKeys: combinedSeenKeys,
        dispatchedCouponCodes: combinedSeenCodes,
        dispatchedTiers: dispatchedHistory.tiers,
        preferredTierPercent: preferredTier,
        nowMs,
      });

      if (nextOffer?.kind === "catalog_offer") {
        try {
          const offer = nextOffer.offer;
          const profile = getCouponCampaignProfileByTheme(offer.visualTheme);
          const showcaseImageUrl = pickCouponShowcaseImage({
            catalog,
            profile,
            seedIndex: stableHash(tokenRecord.email),
          });
          const created = await createDiscountCoupon({
            tierPercent: offer.percent,
            userId: tokenRecord.user_id,
            email: tokenRecord.email,
            campaignId: offer.offerKey,
            campaignLabel: offer.campaignLabel,
            source: "welcome",
            validHours: offer.validHoursWelcome,
            maxUses: 1,
            codePrefix: "VALKOMMEN",
            categorySlug: offer.categorySlug,
            categoryLabel: offer.categoryLabel,
            restrictToCategory: offer.restrictToCategory,
            preventDuplicate: true,
            imageUrl: showcaseImageUrl,
            offerUrl: offer.offerUrl,
            minOrderSek: offer.minOrderSek,
            termsText: offer.termsText,
            visualTheme: offer.visualTheme,
            nowMs,
          });
          const reservation = await reserveCustomerCouponDispatch({
            userId: tokenRecord.user_id,
            email: tokenRecord.email,
            offerKey: offer.offerKey,
            couponId: created.id,
            couponCode: created.code,
            discountPercent: created.discount_percent,
            source: "welcome",
            campaignId: offer.offerKey,
            emailType: "web_confirmation",
            nowMs,
          }).catch(() => ({ reserved: false as const, dispatchId: null }));
          if (reservation.reserved && reservation.dispatchId) {
            await markCustomerCouponDispatchSent(reservation.dispatchId, {
              couponId: created.id,
              couponCode: created.code,
            }).catch(() => {});
          }
          personalCoupons.unshift(created);
        } catch (createErr) {
          console.error(
            "getPostConfirmationOffersBundle createDiscountCoupon fallback:",
            createErr
          );
        }
      }
    }

    const usedShowcaseUrls = new Set<string>(
      personalCoupons
        .map((c) => c.image_url)
        .filter((u): u is string => Boolean(u))
    );

    const coupons = buildPostConfirmationCouponList({
      customerEmail: tokenRecord.email,
      activePersonalCoupons: personalCoupons,
      activeCampaignCoupons,
      shownOfferKeys: shownWeb.offerKeys,
      shownCouponCodes: shownWeb.couponCodes,
      dispatchedOfferKeys: dispatchedHistory.offerKeys,
      maxItems: 3,
      nowMs,
      pickImageForOffer: (offer, idx) => {
        const profile = getCouponCampaignProfileByTheme(offer.visualTheme);
        const img = pickCouponShowcaseImage({
          catalog,
          profile,
          excludeUrls: usedShowcaseUrls,
          seedIndex: stableHash(tokenRecord.email) + idx + 1,
        });
        if (img) usedShowcaseUrls.add(img);
        return img;
      },
    });

    if (coupons.length === 0) {
      return {
        shouldShow: false,
        reason: "no_valid_offers",
        token: tokenRecord.token,
        customerName: tokenRecord.customer_name,
        customerEmail: tokenRecord.email,
        confirmedAt: tokenRecord.confirmed_at ?? undefined,
        coupons: [],
        products: [],
      };
    }

    // Varierande produktrekommendationer (undviker produkter som redan skickats i mejl)
    const recipientKey = tokenRecord.user_id || tokenRecord.email;
    const [history, interest] = await Promise.all([
      loadEmailHistorySnapshot(recipientKey, nowMs, {
        additionalRecipientKeys: ["__global__"],
      }).catch(() => emptyHistory),
      getCustomerInterestProfile({
        userId: tokenRecord.user_id,
        email: tokenRecord.email,
      }).catch(() => undefined),
    ]);

    const primaryCoupon = coupons[0];
    const variationIdx = (stableHash(`${tokenRecord.token}:${nowMs}`) % 12) + 1;
    const recResult = selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      popularCounts,
      history,
      customerInterest: interest,
      desiredCount: 4,
      preferVariationIndex: variationIdx,
      couponCategorySlug: primaryCoupon?.categorySlug,
      nowMs,
    });

    return {
      shouldShow: true,
      token: tokenRecord.token,
      customerName: tokenRecord.customer_name,
      customerEmail: tokenRecord.email,
      confirmedAt: tokenRecord.confirmed_at ?? undefined,
      coupons,
      products: recResult.products,
    };
  } catch (error) {
    console.error("getPostConfirmationOffersBundle error:", error);
    return {
      shouldShow: false,
      reason: "invalid_token",
      coupons: [],
      products: [],
    };
  }
}

/**
 * Registrerar att erbjudandena har visats för kunden efter registreringsbekräftelsen
 * så att samma rabattkuponger inte visas upprepade gånger vid omladdning eller återbesök,
 * samt loggar de visade produkterna för fortsatt produktvariation.
 *
 * Inputs: `{ token, shownOffers, shownProducts, nowMs }`.
 * Output: `{ acknowledged: boolean }`.
 * Failure modes: logs error without throwing.
 */
export async function acknowledgePostConfirmationOffersShown(params: {
  token: string;
  shownOffers: ReadonlyArray<{
    offerKey: string;
    couponCode?: string | null;
    discountPercent: number;
  }>;
  shownProducts?: ReadonlyArray<Pick<SelectedEmailProduct, "id" | "slug" | "name" | "price" | "compare_price" | "imageUrl" | "categoryName" | "isDiscounted" | "discountPercent" | "badgeLabel">>;
  nowMs?: number;
}): Promise<{ acknowledged: boolean }> {
  try {
    const tokenRecord = await getRegistrationConfirmationToken(params.token);
    if (!tokenRecord) return { acknowledged: false };

    const nowIso = new Date(params.nowMs ?? Date.now()).toISOString();

    await db.execute({
      sql: `
        UPDATE registration_confirmation_tokens
        SET offers_shown_at = COALESCE(offers_shown_at, ?),
            confirmed_at = COALESCE(confirmed_at, ?)
        WHERE token = ?
      `,
      args: [nowIso, nowIso, tokenRecord.token],
    });

    for (const offer of params.shownOffers) {
      const offerKey = offer.offerKey?.trim();
      if (!offerKey) continue;
      await db.execute({
        sql: `
          INSERT OR IGNORE INTO customer_offer_impressions
            (id, user_id, email, offer_key, coupon_code, discount_percent, channel, shown_at)
          VALUES (?, ?, ?, ?, ?, ?, 'web_confirmation', ?)
        `,
        args: [
          `oimp-${crypto.randomUUID().slice(0, 12)}`,
          tokenRecord.user_id,
          tokenRecord.email,
          offerKey,
          offer.couponCode ? offer.couponCode.trim().toUpperCase() : null,
          Math.max(15, Math.min(100, Math.round(offer.discountPercent || 15))),
          nowIso,
        ],
      });
    }

    if (params.shownProducts && params.shownProducts.length > 0) {
      const recipientKey = tokenRecord.user_id || tokenRecord.email;
      await recordEmailProductHistory({
        recipientKey,
        theme: "recommendations",
        layoutVariant: "grid_2col",
        copyVariant: "web_confirmation_offers",
        products: params.shownProducts,
        promoCode: params.shownOffers[0]?.couponCode ?? null,
      });
    }

    return { acknowledged: true };
  } catch (error) {
    console.error("acknowledgePostConfirmationOffersShown error:", error);
    return { acknowledged: false };
  }
}
