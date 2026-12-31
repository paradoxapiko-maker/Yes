import crypto from "crypto";
import { db } from "@/lib/db";

export type CouponTierPercent = 15 | 20 | 30 | 40;

export type CouponVisualTheme =
  | "candlelight"
  | "coral_flash"
  | "noir_vip"
  | "crimson_drop"
  | "emerald_fresh";

export interface CouponTierSpec {
  percent: CouponTierPercent;
  maxDeductionSek: number;
  label: string;
  deductionLabel: string;
  badgeText: string;
}

/**
 * Officiella rabattnivåer för Nowestes automatiska kupongsystem.
 * Rabatternas faktiska värde är tydligt begränsat enligt specifikation:
 * - 15 % rabatt: drar av exakt 2 kr (max 2 kr)
 * - 20 % rabatt: drar av exakt 3 kr (max 3 kr)
 * - 30 % rabatt: drar av exakt 4 kr (max 4 kr)
 * - 40 % rabatt: drar av exakt 6 kr (max 6 kr)
 */
export const COUPON_TIER_ORDER: readonly CouponTierPercent[] = [15, 20, 30, 40];

export const COUPON_TIERS: Record<CouponTierPercent, CouponTierSpec> = {
  15: {
    percent: 15,
    maxDeductionSek: 2,
    label: "15 % rabatt",
    deductionLabel: "2 kr avdrag",
    badgeText: "15 % RABATT · MAX 2 KR",
  },
  20: {
    percent: 20,
    maxDeductionSek: 3,
    label: "20 % rabatt",
    deductionLabel: "3 kr avdrag",
    badgeText: "20 % RABATT · MAX 3 KR",
  },
  30: {
    percent: 30,
    maxDeductionSek: 4,
    label: "30 % rabatt",
    deductionLabel: "4 kr avdrag",
    badgeText: "30 % RABATT · MAX 4 KR",
  },
  40: {
    percent: 40,
    maxDeductionSek: 6,
    label: "40 % rabatt",
    deductionLabel: "6 kr avdrag",
    badgeText: "40 % RABATT · MAX 6 KR",
  },
};

export const COUPON_WELCOME_DELAY_HOURS = 16;
export const COUPON_WELCOME_DELAY_MINUTES = COUPON_WELCOME_DELAY_HOURS * 60;
export const COUPON_WELCOME_DELAY_MS =
  COUPON_WELCOME_DELAY_HOURS * 60 * 60 * 1000;

export const COUPON_AUTOMATION_INTERVAL_HOURS = 16;
export const COUPON_AUTOMATION_INTERVAL_MINUTES =
  COUPON_AUTOMATION_INTERVAL_HOURS * 60;
export const COUPON_AUTOMATION_INTERVAL_MS =
  COUPON_AUTOMATION_INTERVAL_HOURS * 60 * 60 * 1000;

export type CouponSource =
  | "welcome"
  | "automation_16h"
  | "manual"
  | "doxa_sync"
  | "supplier_xml"
  | "supplier_api";

export interface DiscountCouponRecord {
  id: string;
  code: string;
  discount_percent: CouponTierPercent;
  max_deduction_sek: number;
  user_id: string | null;
  email: string | null;
  campaign_id: string | null;
  campaign_label: string | null;
  source: CouponSource;
  expires_at: string;
  valid_from: string | null;
  max_uses: number;
  used_count: number;
  is_active: number;
  external_source: string | null;
  external_id: string | null;
  category_slug: string | null;
  category_label: string | null;
  image_url: string | null;
  offer_url: string | null;
  min_order_sek: number;
  terms_text: string | null;
  visual_theme: CouponVisualTheme | null;
  synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ValidatedCoupon {
  id: string;
  code: string;
  discountPercent: CouponTierPercent;
  maxDeductionSek: number;
  deductedSek: number;
  expiresAt: string;
  campaignLabel: string;
  categorySlug?: string | null;
  categoryLabel?: string | null;
  imageUrl?: string | null;
  offerUrl?: string | null;
  minOrderSek?: number;
  termsText?: string | null;
  source?: CouponSource;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: ValidatedCoupon;
  error?: string;
  errorCode?:
    | "EMPTY_CODE"
    | "NOT_FOUND"
    | "INACTIVE"
    | "NOT_STARTED"
    | "EXPIRED"
    | "EXHAUSTED"
    | "EMAIL_MISMATCH"
    | "MIN_ORDER_NOT_MET"
    | "INVALID_SUBTOTAL";
}

const COUPON_SCHEMA_VERSION = 2;

const globalForCoupons = globalThis as typeof globalThis & {
  __couponsSchemaVersion?: number;
};

/**
 * Skapar fristående tabeller för rabattkuponger och inlösen utan att ändra
 * befintliga tabeller (users, orders, products).
 */
export async function ensureCouponTables(): Promise<void> {
  if (globalForCoupons.__couponsSchemaVersion === COUPON_SCHEMA_VERSION) return;

  await db.execute(`
    CREATE TABLE IF NOT EXISTS discount_coupons (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      discount_percent INTEGER NOT NULL,
      max_deduction_sek INTEGER NOT NULL,
      user_id TEXT,
      email TEXT,
      campaign_id TEXT,
      campaign_label TEXT,
      source TEXT NOT NULL DEFAULT 'automation_16h',
      expires_at TEXT NOT NULL,
      valid_from TEXT,
      max_uses INTEGER NOT NULL DEFAULT 1,
      used_count INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      external_source TEXT,
      external_id TEXT,
      category_slug TEXT,
      category_label TEXT,
      image_url TEXT,
      offer_url TEXT,
      min_order_sek REAL NOT NULL DEFAULT 0,
      terms_text TEXT,
      visual_theme TEXT,
      synced_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const tableInfo = await db.execute(`PRAGMA table_info(discount_coupons)`);
  const existingCols = new Set(
    tableInfo.rows.map((r) => String(r.name ?? "").toLowerCase())
  );
  const additiveCols: Array<[string, string]> = [
    ["valid_from", "valid_from TEXT"],
    ["external_source", "external_source TEXT"],
    ["external_id", "external_id TEXT"],
    ["category_slug", "category_slug TEXT"],
    ["category_label", "category_label TEXT"],
    ["image_url", "image_url TEXT"],
    ["offer_url", "offer_url TEXT"],
    ["min_order_sek", "min_order_sek REAL NOT NULL DEFAULT 0"],
    ["terms_text", "terms_text TEXT"],
    ["visual_theme", "visual_theme TEXT"],
    ["synced_at", "synced_at TEXT"],
  ];

  for (const [colName, colDef] of additiveCols) {
    if (!existingCols.has(colName)) {
      await db.execute(`ALTER TABLE discount_coupons ADD COLUMN ${colDef}`);
    }
  }

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_discount_coupons_code
    ON discount_coupons (code)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_discount_coupons_user
    ON discount_coupons (user_id, created_at DESC)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_discount_coupons_external
    ON discount_coupons (external_source, external_id)
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS coupon_redemptions (
      id TEXT PRIMARY KEY,
      coupon_id TEXT NOT NULL,
      code TEXT NOT NULL,
      order_ref TEXT NOT NULL UNIQUE,
      email TEXT,
      discount_percent INTEGER NOT NULL,
      deducted_sek REAL NOT NULL,
      subtotal_sek REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_code
    ON coupon_redemptions (code, created_at DESC)
  `);

  globalForCoupons.__couponsSchemaVersion = COUPON_SCHEMA_VERSION;
}

export function isValidCouponTier(value: number): value is CouponTierPercent {
  return value === 15 || value === 20 || value === 30 || value === 40;
}

/**
 * Mappar en valfri procentnivå (t.ex. från Doxa eller leverantörsflöde) till
 * närmaste stödda Noweste-kupongnivå (15, 20, 30 eller 40).
 */
export function normalizeToCouponTier(percent: number): CouponTierPercent {
  if (!Number.isFinite(percent) || percent <= 17) return 15;
  if (percent <= 25) return 20;
  if (percent <= 35) return 30;
  return 40;
}

export function getCouponTierSpec(percent: number): CouponTierSpec {
  if (isValidCouponTier(percent)) {
    return COUPON_TIERS[percent];
  }
  return COUPON_TIERS[normalizeToCouponTier(percent)];
}

/**
 * Roterar rabattnivåerna jämnt mellan 15 %, 20 %, 30 % och 40 %.
 */
export function pickNextCouponTier(
  lastTierPercent?: number | null
): CouponTierPercent {
  if (lastTierPercent && isValidCouponTier(lastTierPercent)) {
    const idx = COUPON_TIER_ORDER.indexOf(lastTierPercent);
    return COUPON_TIER_ORDER[(idx + 1) % COUPON_TIER_ORDER.length];
  }
  return COUPON_TIER_ORDER[0];
}

/**
 * Beräknar det faktiska avdraget i kronor enligt kupongens begränsade värde.
 * - 15 % -> 2 kr
 * - 20 % -> 3 kr
 * - 30 % -> 4 kr
 * - 40 % -> 6 kr
 * Drar aldrig av mer än delsumman och aldrig ett negativt belopp.
 */
export function calculateCouponDeduction(
  discountPercent: number,
  subtotalSek: number,
  explicitMaxDeductionSek?: number | null
): number {
  if (!Number.isFinite(subtotalSek) || subtotalSek <= 0) {
    return 0;
  }
  const tier = getCouponTierSpec(discountPercent);
  const cap =
    typeof explicitMaxDeductionSek === "number" &&
    Number.isFinite(explicitMaxDeductionSek) &&
    explicitMaxDeductionSek > 0
      ? Math.min(explicitMaxDeductionSek, tier.maxDeductionSek)
      : tier.maxDeductionSek;

  return Math.min(cap, Math.floor(subtotalSek * 100) / 100);
}

/**
 * Genererar en unik, lättläst rabattkod (t.ex. NW15-8K4M eller VALKOMMEN15-7P2Q).
 */
export function generateCouponCode(
  percent: CouponTierPercent,
  prefix = "NW"
): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(5);
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix.toUpperCase()}${percent}-${suffix}`;
}

const VALID_SOURCES = new Set<CouponSource>([
  "welcome",
  "automation_16h",
  "manual",
  "doxa_sync",
  "supplier_xml",
  "supplier_api",
]);

const VALID_THEMES = new Set<CouponVisualTheme>([
  "candlelight",
  "coral_flash",
  "noir_vip",
  "crimson_drop",
  "emerald_fresh",
]);

function mapCouponRow(row: Record<string, unknown>): DiscountCouponRecord {
  const rawPct = Number(row.discount_percent ?? 15);
  const percent: CouponTierPercent = isValidCouponTier(rawPct)
    ? rawPct
    : normalizeToCouponTier(rawPct);
  const spec = COUPON_TIERS[percent];
  const rawMax = Number(row.max_deduction_sek ?? spec.maxDeductionSek);
  const rawSource = String(row.source ?? "automation_16h");
  const rawTheme = typeof row.visual_theme === "string" ? row.visual_theme : "";
  const rawMinOrder = Number(row.min_order_sek ?? 0);

  return {
    id: String(row.id ?? ""),
    code: String(row.code ?? "").toUpperCase(),
    discount_percent: percent,
    max_deduction_sek:
      Number.isFinite(rawMax) && rawMax > 0
        ? Math.min(rawMax, spec.maxDeductionSek)
        : spec.maxDeductionSek,
    user_id: typeof row.user_id === "string" ? row.user_id : null,
    email: typeof row.email === "string" ? row.email : null,
    campaign_id: typeof row.campaign_id === "string" ? row.campaign_id : null,
    campaign_label:
      typeof row.campaign_label === "string" ? row.campaign_label : null,
    source: VALID_SOURCES.has(rawSource as CouponSource)
      ? (rawSource as CouponSource)
      : "automation_16h",
    expires_at: String(row.expires_at ?? ""),
    valid_from: typeof row.valid_from === "string" ? row.valid_from : null,
    max_uses: Number(row.max_uses ?? 1),
    used_count: Number(row.used_count ?? 0),
    is_active: Number(row.is_active ?? 1) === 1 ? 1 : 0,
    external_source:
      typeof row.external_source === "string" ? row.external_source : null,
    external_id: typeof row.external_id === "string" ? row.external_id : null,
    category_slug:
      typeof row.category_slug === "string" ? row.category_slug : null,
    category_label:
      typeof row.category_label === "string" ? row.category_label : null,
    image_url: typeof row.image_url === "string" ? row.image_url : null,
    offer_url: typeof row.offer_url === "string" ? row.offer_url : null,
    min_order_sek:
      Number.isFinite(rawMinOrder) && rawMinOrder > 0 ? rawMinOrder : 0,
    terms_text: typeof row.terms_text === "string" ? row.terms_text : null,
    visual_theme: VALID_THEMES.has(rawTheme as CouponVisualTheme)
      ? (rawTheme as CouponVisualTheme)
      : null,
    synced_at: typeof row.synced_at === "string" ? row.synced_at : null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

/**
 * Skapar och sparar en ny tidsbegränsad rabattkupong i databasen med stöd för
 * visuell kupongbild, målkategori, direktlänk och villkor.
 */
export async function createDiscountCoupon(params: {
  tierPercent: CouponTierPercent;
  userId?: string | null;
  email?: string | null;
  campaignId?: string | null;
  campaignLabel?: string | null;
  source: CouponSource;
  validHours?: number;
  validFrom?: string | null;
  maxUses?: number;
  codePrefix?: string;
  explicitCode?: string | null;
  categorySlug?: string | null;
  categoryLabel?: string | null;
  imageUrl?: string | null;
  offerUrl?: string | null;
  minOrderSek?: number;
  termsText?: string | null;
  visualTheme?: CouponVisualTheme | null;
  externalSource?: string | null;
  externalId?: string | null;
  nowMs?: number;
}): Promise<DiscountCouponRecord> {
  await ensureCouponTables();
  const tier = COUPON_TIERS[params.tierPercent];
  const nowMs = params.nowMs ?? Date.now();
  const validHours =
    typeof params.validHours === "number" && params.validHours > 0
      ? params.validHours
      : params.source === "welcome"
        ? 168 // 7 dagar för välkomstkupong
        : 24; // 24 timmar för kampanjkupong

  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + validHours * 60 * 60 * 1000).toISOString();
  const maxUses = Math.max(1, Math.floor(params.maxUses ?? 1));
  const prefix =
    params.codePrefix ?? (params.source === "welcome" ? "VALKOMMEN" : "NW");
  const minOrderSek =
    typeof params.minOrderSek === "number" &&
    Number.isFinite(params.minOrderSek) &&
    params.minOrderSek > 0
      ? Math.round(params.minOrderSek)
      : 0;

  for (let attempt = 0; attempt < 5; attempt++) {
    const id = `cpn-${crypto.randomUUID().slice(0, 12)}`;
    const code =
      attempt === 0 && params.explicitCode?.trim()
        ? params.explicitCode.trim().toUpperCase()
        : generateCouponCode(tier.percent, prefix);
    try {
      await db.execute({
        sql: `
          INSERT INTO discount_coupons (
            id, code, discount_percent, max_deduction_sek, user_id, email,
            campaign_id, campaign_label, source, expires_at, valid_from,
            max_uses, used_count, is_active, external_source, external_id,
            category_slug, category_label, image_url, offer_url,
            min_order_sek, terms_text, visual_theme, synced_at,
            created_at, updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          id,
          code,
          tier.percent,
          tier.maxDeductionSek,
          params.userId ?? null,
          params.email ? params.email.trim().toLowerCase() : null,
          params.campaignId ?? null,
          params.campaignLabel?.trim() || tier.label,
          params.source,
          expiresAt,
          params.validFrom ?? null,
          maxUses,
          params.externalSource ?? null,
          params.externalId ?? null,
          params.categorySlug?.trim() || null,
          params.categoryLabel?.trim() || null,
          params.imageUrl?.trim() || null,
          params.offerUrl?.trim() || null,
          minOrderSek,
          params.termsText?.trim() || null,
          params.visualTheme ?? null,
          params.externalSource ? createdAt : null,
          createdAt,
          createdAt,
        ],
      });

      return {
        id,
        code,
        discount_percent: tier.percent,
        max_deduction_sek: tier.maxDeductionSek,
        user_id: params.userId ?? null,
        email: params.email ? params.email.trim().toLowerCase() : null,
        campaign_id: params.campaignId ?? null,
        campaign_label: params.campaignLabel?.trim() || tier.label,
        source: params.source,
        expires_at: expiresAt,
        valid_from: params.validFrom ?? null,
        max_uses: maxUses,
        used_count: 0,
        is_active: 1,
        external_source: params.externalSource ?? null,
        external_id: params.externalId ?? null,
        category_slug: params.categorySlug?.trim() || null,
        category_label: params.categoryLabel?.trim() || null,
        image_url: params.imageUrl?.trim() || null,
        offer_url: params.offerUrl?.trim() || null,
        min_order_sek: minOrderSek,
        terms_text: params.termsText?.trim() || null,
        visual_theme: params.visualTheme ?? null,
        synced_at: params.externalSource ? createdAt : null,
        created_at: createdAt,
        updated_at: createdAt,
      };
    } catch (err) {
      if (attempt === 4) throw err;
    }
  }

  throw new Error("Kunde inte generera unik rabattkod");
}

/**
 * Hämtar en enskild rabattkupong utifrån kod (används bl.a. av dynamisk kupongbild
 * och direktlänkning så att uppdaterade villkor och bilder visas direkt).
 */
export async function getCouponByCode(
  code: string
): Promise<DiscountCouponRecord | null> {
  const normalizedCode = code.trim().toUpperCase();
  if (!normalizedCode) return null;
  await ensureCouponTables();
  const res = await db.execute({
    sql: `SELECT * FROM discount_coupons WHERE upper(code) = ? LIMIT 1`,
    args: [normalizedCode],
  });
  if (res.rows.length === 0) return null;
  return mapCouponRow(res.rows[0] as unknown as Record<string, unknown>);
}

export interface UpsertSyncedCouponInput {
  code: string;
  discountPercent: number;
  maxDeductionSek?: number | null;
  campaignLabel?: string | null;
  source: "doxa_sync" | "supplier_xml" | "supplier_api";
  externalSource: string;
  externalId: string;
  expiresAt: string;
  validFrom?: string | null;
  maxUses?: number;
  isActive?: boolean;
  categorySlug?: string | null;
  categoryLabel?: string | null;
  imageUrl?: string | null;
  offerUrl?: string | null;
  minOrderSek?: number;
  termsText?: string | null;
  visualTheme?: CouponVisualTheme | null;
  nowMs?: number;
}

/**
 * Skapar eller uppdaterar en synkad kupong från Doxa eller leverantörs-API/XML.
 * När en kampanj eller kupong ändras i källflödet uppdateras bild, rabatt och villkor
 * automatiskt utan manuellt dubbelarbete.
 */
export async function upsertSyncedCoupon(
  input: UpsertSyncedCouponInput
): Promise<{ action: "created" | "updated"; coupon: DiscountCouponRecord }> {
  await ensureCouponTables();
  const nowIso = new Date(input.nowMs ?? Date.now()).toISOString();
  const normalizedCode = input.code.trim().toUpperCase();
  const tierPercent = normalizeToCouponTier(input.discountPercent);
  const spec = COUPON_TIERS[tierPercent];
  const maxDeductionSek =
    typeof input.maxDeductionSek === "number" &&
    Number.isFinite(input.maxDeductionSek) &&
    input.maxDeductionSek > 0
      ? Math.min(Math.round(input.maxDeductionSek), spec.maxDeductionSek)
      : spec.maxDeductionSek;
  const maxUses = Math.max(1, Math.floor(input.maxUses ?? 1000));
  const isActive = input.isActive === false ? 0 : 1;
  const minOrderSek =
    typeof input.minOrderSek === "number" &&
    Number.isFinite(input.minOrderSek) &&
    input.minOrderSek > 0
      ? Math.round(input.minOrderSek)
      : 0;

  const existing = await db.execute({
    sql: `
      SELECT * FROM discount_coupons
      WHERE (external_source = ? AND external_id = ?) OR upper(code) = ?
      LIMIT 1
    `,
    args: [input.externalSource, input.externalId, normalizedCode],
  });

  if (existing.rows.length > 0) {
    const existingRow = mapCouponRow(
      existing.rows[0] as unknown as Record<string, unknown>
    );
    await db.execute({
      sql: `
        UPDATE discount_coupons
        SET code = ?,
            discount_percent = ?,
            max_deduction_sek = ?,
            campaign_label = ?,
            source = ?,
            expires_at = ?,
            valid_from = ?,
            max_uses = ?,
            is_active = ?,
            external_source = ?,
            external_id = ?,
            category_slug = ?,
            category_label = ?,
            image_url = ?,
            offer_url = ?,
            min_order_sek = ?,
            terms_text = ?,
            visual_theme = ?,
            synced_at = ?,
            updated_at = ?
        WHERE id = ?
      `,
      args: [
        normalizedCode,
        tierPercent,
        maxDeductionSek,
        input.campaignLabel?.trim() || spec.label,
        input.source,
        input.expiresAt,
        input.validFrom ?? null,
        maxUses,
        isActive,
        input.externalSource,
        input.externalId,
        input.categorySlug?.trim() || null,
        input.categoryLabel?.trim() || null,
        input.imageUrl?.trim() || null,
        input.offerUrl?.trim() || null,
        minOrderSek,
        input.termsText?.trim() || null,
        input.visualTheme ?? null,
        nowIso,
        nowIso,
        existingRow.id,
      ],
    });

    const refreshed = await getCouponByCode(normalizedCode);
    return {
      action: "updated",
      coupon: refreshed ?? {
        ...existingRow,
        code: normalizedCode,
        discount_percent: tierPercent,
        max_deduction_sek: maxDeductionSek,
        campaign_label: input.campaignLabel?.trim() || spec.label,
        source: input.source,
        expires_at: input.expiresAt,
        valid_from: input.validFrom ?? null,
        max_uses: maxUses,
        is_active: isActive,
        external_source: input.externalSource,
        external_id: input.externalId,
        category_slug: input.categorySlug?.trim() || null,
        category_label: input.categoryLabel?.trim() || null,
        image_url: input.imageUrl?.trim() || null,
        offer_url: input.offerUrl?.trim() || null,
        min_order_sek: minOrderSek,
        terms_text: input.termsText?.trim() || null,
        visual_theme: input.visualTheme ?? null,
        synced_at: nowIso,
        updated_at: nowIso,
      },
    };
  }

  const id = `cpn-${crypto.randomUUID().slice(0, 12)}`;
  await db.execute({
    sql: `
      INSERT INTO discount_coupons (
        id, code, discount_percent, max_deduction_sek, user_id, email,
        campaign_id, campaign_label, source, expires_at, valid_from,
        max_uses, used_count, is_active, external_source, external_id,
        category_slug, category_label, image_url, offer_url,
        min_order_sek, terms_text, visual_theme, synced_at,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, NULL, NULL, NULL, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      id,
      normalizedCode,
      tierPercent,
      maxDeductionSek,
      input.campaignLabel?.trim() || spec.label,
      input.source,
      input.expiresAt,
      input.validFrom ?? null,
      maxUses,
      isActive,
      input.externalSource,
      input.externalId,
      input.categorySlug?.trim() || null,
      input.categoryLabel?.trim() || null,
      input.imageUrl?.trim() || null,
      input.offerUrl?.trim() || null,
      minOrderSek,
      input.termsText?.trim() || null,
      input.visualTheme ?? null,
      nowIso,
      nowIso,
      nowIso,
    ],
  });

  return {
    action: "created",
    coupon: {
      id,
      code: normalizedCode,
      discount_percent: tierPercent,
      max_deduction_sek: maxDeductionSek,
      user_id: null,
      email: null,
      campaign_id: null,
      campaign_label: input.campaignLabel?.trim() || spec.label,
      source: input.source,
      expires_at: input.expiresAt,
      valid_from: input.validFrom ?? null,
      max_uses: maxUses,
      used_count: 0,
      is_active: isActive,
      external_source: input.externalSource,
      external_id: input.externalId,
      category_slug: input.categorySlug?.trim() || null,
      category_label: input.categoryLabel?.trim() || null,
      image_url: input.imageUrl?.trim() || null,
      offer_url: input.offerUrl?.trim() || null,
      min_order_sek: minOrderSek,
      terms_text: input.termsText?.trim() || null,
      visual_theme: input.visualTheme ?? null,
      synced_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
  };
}

/**
 * Inaktiverar synkade kuponger från en viss extern källa som inte längre
 * finns med i källans senaste API/XML/Doxa-flöde.
 */
export async function deactivateMissingSyncedCoupons(
  externalSource: string,
  activeExternalIds: ReadonlySet<string>,
  nowMs = Date.now()
): Promise<number> {
  await ensureCouponTables();
  const res = await db.execute({
    sql: `
      SELECT id, external_id FROM discount_coupons
      WHERE external_source = ? AND is_active = 1
    `,
    args: [externalSource],
  });

  const nowIso = new Date(nowMs).toISOString();
  let deactivated = 0;

  for (const row of res.rows) {
    const extId = typeof row.external_id === "string" ? row.external_id : "";
    if (!extId || !activeExternalIds.has(extId)) {
      await db.execute({
        sql: `
          UPDATE discount_coupons
          SET is_active = 0, updated_at = ?
          WHERE id = ?
        `,
        args: [nowIso, String(row.id)],
      });
      deactivated += 1;
    }
  }

  return deactivated;
}

/**
 * Hämtar aktiva synkade kampanjkuponger (Doxa / API / XML) som är giltiga just nu.
 */
export async function getActiveSyncedCoupons(
  nowMs = Date.now(),
  limit = 20
): Promise<DiscountCouponRecord[]> {
  await ensureCouponTables();
  const nowIso = new Date(nowMs).toISOString();
  const res = await db.execute({
    sql: `
      SELECT * FROM discount_coupons
      WHERE is_active = 1
        AND external_source IS NOT NULL
        AND expires_at > ?
        AND (valid_from IS NULL OR valid_from <= ?)
        AND used_count < max_uses
      ORDER BY updated_at DESC
      LIMIT ?
    `,
    args: [nowIso, nowIso, Math.max(1, Math.min(limit, 50))],
  });
  return res.rows.map((r) =>
    mapCouponRow(r as unknown as Record<string, unknown>)
  );
}

/**
 * Validerar en rabattkod mot databasen och beräknar exakt avdrag i kr.
 * Med `allowEmptyCartPreview: true` kan en kupong föraktiveras direkt via
 * länk från e-post innan kunden lagt produkter i kundvagnen.
 */
export async function validateCouponCode(params: {
  code: string;
  subtotalSek: number;
  email?: string | null;
  nowMs?: number;
  allowEmptyCartPreview?: boolean;
}): Promise<CouponValidationResult> {
  const normalizedCode = params.code.trim().toUpperCase();
  if (!normalizedCode) {
    return {
      valid: false,
      errorCode: "EMPTY_CODE",
      error: "Ange en rabattkod.",
    };
  }

  if (
    !params.allowEmptyCartPreview &&
    (!Number.isFinite(params.subtotalSek) || params.subtotalSek <= 0)
  ) {
    return {
      valid: false,
      errorCode: "INVALID_SUBTOTAL",
      error: "Varukorgen måste innehålla minst en produkt för att använda rabattkod.",
    };
  }

  await ensureCouponTables();
  const res = await db.execute({
    sql: `SELECT * FROM discount_coupons WHERE upper(code) = ? LIMIT 1`,
    args: [normalizedCode],
  });

  if (res.rows.length === 0) {
    return {
      valid: false,
      errorCode: "NOT_FOUND",
      error: "Rabattkoden hittades inte. Kontrollera stavningen och försök igen.",
    };
  }

  const record = mapCouponRow(res.rows[0] as unknown as Record<string, unknown>);
  return evaluateCouponRecord(record, {
    subtotalSek: params.subtotalSek,
    email: params.email,
    nowMs: params.nowMs,
    allowEmptyCartPreview: params.allowEmptyCartPreview,
  });
}

/**
 * Ren valideringsfunktion för ett kupongobjekt (enkel att enhetstesta).
 */
export function evaluateCouponRecord(
  record: DiscountCouponRecord,
  params: {
    subtotalSek: number;
    email?: string | null;
    nowMs?: number;
    allowEmptyCartPreview?: boolean;
  }
): CouponValidationResult {
  const nowMs = params.nowMs ?? Date.now();

  if (record.is_active !== 1) {
    return {
      valid: false,
      errorCode: "INACTIVE",
      error: "Rabattkoden är inte längre aktiv.",
    };
  }

  if (record.valid_from) {
    const startMs = Date.parse(record.valid_from);
    if (Number.isFinite(startMs) && nowMs < startMs) {
      return {
        valid: false,
        errorCode: "NOT_STARTED",
        error: "Rabattkoden har inte börjat gälla ännu.",
      };
    }
  }

  const expiresMs = Date.parse(record.expires_at);
  if (Number.isFinite(expiresMs) && nowMs > expiresMs) {
    return {
      valid: false,
      errorCode: "EXPIRED",
      error: "Rabattkoden har gått ut.",
    };
  }

  if (record.used_count >= record.max_uses) {
    return {
      valid: false,
      errorCode: "EXHAUSTED",
      error: "Rabattkoden har redan använts.",
    };
  }

  if (
    record.email &&
    params.email &&
    params.email.trim() &&
    record.email.toLowerCase() !== params.email.trim().toLowerCase()
  ) {
    return {
      valid: false,
      errorCode: "EMAIL_MISMATCH",
      error: "Denna personliga rabattkod är kopplad till en annan e-postadress.",
    };
  }

  if (
    !params.allowEmptyCartPreview &&
    record.min_order_sek > 0 &&
    params.subtotalSek < record.min_order_sek
  ) {
    return {
      valid: false,
      errorCode: "MIN_ORDER_NOT_MET",
      error: `Minsta ordervärde för denna kupong är ${Math.ceil(record.min_order_sek)} kr.`,
    };
  }

  const deductedSek =
    params.subtotalSek > 0
      ? calculateCouponDeduction(
          record.discount_percent,
          params.subtotalSek,
          record.max_deduction_sek
        )
      : params.allowEmptyCartPreview
        ? record.max_deduction_sek
        : 0;

  return {
    valid: true,
    coupon: {
      id: record.id,
      code: record.code,
      discountPercent: record.discount_percent,
      maxDeductionSek: record.max_deduction_sek,
      deductedSek,
      expiresAt: record.expires_at,
      campaignLabel:
        record.campaign_label || COUPON_TIERS[record.discount_percent].label,
      categorySlug: record.category_slug,
      categoryLabel: record.category_label,
      imageUrl: record.image_url,
      offerUrl: record.offer_url,
      minOrderSek: record.min_order_sek,
      termsText: record.terms_text,
      source: record.source,
    },
  };
}

/**
 * Registrerar inlösen av en rabattkupong efter genomförd betalning (idempotent per orderRef).
 */
export async function recordCouponRedemption(params: {
  code: string;
  orderRef: string;
  email?: string | null;
  subtotalSek: number;
  deductedSek: number;
}): Promise<{ recorded: boolean }> {
  try {
    await ensureCouponTables();
    const normalizedCode = params.code.trim().toUpperCase();
    const orderRef = params.orderRef.trim();
    if (!normalizedCode || !orderRef) return { recorded: false };

    const existingRedemption = await db.execute({
      sql: `SELECT id FROM coupon_redemptions WHERE order_ref = ? LIMIT 1`,
      args: [orderRef],
    });
    if (existingRedemption.rows.length > 0) {
      return { recorded: false };
    }

    const couponRes = await db.execute({
      sql: `SELECT * FROM discount_coupons WHERE upper(code) = ? LIMIT 1`,
      args: [normalizedCode],
    });
    if (couponRes.rows.length === 0) {
      return { recorded: false };
    }
    const coupon = mapCouponRow(
      couponRes.rows[0] as unknown as Record<string, unknown>
    );
    const now = new Date().toISOString();

    await db.batch(
      [
        {
          sql: `
            INSERT OR IGNORE INTO coupon_redemptions
              (id, coupon_id, code, order_ref, email, discount_percent, deducted_sek, subtotal_sek, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          args: [
            `cred-${crypto.randomUUID().slice(0, 12)}`,
            coupon.id,
            coupon.code,
            orderRef,
            params.email ? params.email.trim().toLowerCase() : null,
            coupon.discount_percent,
            params.deductedSek,
            params.subtotalSek,
            now,
          ],
        },
        {
          sql: `
            UPDATE discount_coupons
            SET used_count = used_count + 1,
                updated_at = ?
            WHERE id = ?
          `,
          args: [now, coupon.id],
        },
      ],
      "write"
    );

    return { recorded: true };
  } catch (error) {
    console.error("recordCouponRedemption error:", error);
    return { recorded: false };
  }
}

/**
 * Hämtar de senaste skapade rabattkupongerna för adminpanelen.
 */
export async function getRecentCoupons(
  limit = 20
): Promise<DiscountCouponRecord[]> {
  await ensureCouponTables();
  const res = await db.execute({
    sql: `SELECT * FROM discount_coupons ORDER BY created_at DESC LIMIT ?`,
    args: [Math.max(1, Math.min(limit, 100))],
  });
  return res.rows.map((r) =>
    mapCouponRow(r as unknown as Record<string, unknown>)
  );
}
