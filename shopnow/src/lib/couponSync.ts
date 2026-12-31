import { createClient, type Client } from "@libsql/client";
import {
  deactivateMissingSyncedCoupons,
  normalizeToCouponTier,
  upsertSyncedCoupon,
  type CouponVisualTheme,
  type UpsertSyncedCouponInput,
} from "@/lib/coupons";

export interface ParsedExternalCoupon {
  externalId: string;
  code: string;
  discountPercent: number;
  maxDeductionSek?: number | null;
  campaignLabel?: string | null;
  validFrom?: string | null;
  expiresAt: string;
  maxUses?: number;
  isActive: boolean;
  categorySlug?: string | null;
  categoryLabel?: string | null;
  imageUrl?: string | null;
  offerUrl?: string | null;
  minOrderSek?: number;
  termsText?: string | null;
  visualTheme?: CouponVisualTheme | null;
}

export interface CouponSyncSourceSummary {
  source: string;
  fetched: number;
  created: number;
  updated: number;
  deactivated: number;
  error?: string;
}

export interface CouponSyncResult {
  syncedAt: string;
  totalFetched: number;
  totalCreated: number;
  totalUpdated: number;
  totalDeactivated: number;
  sources: CouponSyncSourceSummary[];
}

const SYNC_COOLDOWN_MS = 5 * 60 * 1000; // Max 1 automatisk bakgrundssynk var 5:e minut

const globalForCouponSync = globalThis as typeof globalThis & {
  __couponSyncLastAt?: number;
  __couponSyncInFlight?: Promise<CouponSyncResult> | null;
};

let cachedDoxaSyncClient: Client | null | undefined;

function getDoxaSyncClient(): Client | null {
  if (cachedDoxaSyncClient !== undefined) return cachedDoxaSyncClient;
  const url = process.env.DOXA_DATABASE_URL?.trim();
  if (!url) {
    cachedDoxaSyncClient = null;
    return null;
  }
  cachedDoxaSyncClient = createClient({
    url,
    authToken: process.env.DOXA_AUTH_TOKEN?.trim(),
  });
  return cachedDoxaSyncClient;
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();
}

function extractXmlTagValue(block: string, tagNames: readonly string[]): string | null {
  for (const tag of tagNames) {
    const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
    const match = block.match(regex);
    if (match && match[1] !== undefined) {
      const val = decodeXmlEntities(match[1]);
      if (val) return val;
    }
  }
  return null;
}

function parseOptionalNumber(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return null;
  const match = raw.replace(/,/g, ".").match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number.parseFloat(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseBooleanFlag(raw: unknown, defaultValue = true): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw !== 0;
  if (typeof raw === "string") {
    const norm = raw.trim().toLowerCase();
    if (!norm) return defaultValue;
    if (["0", "false", "no", "inactive", "expired", "disabled", "paused"].includes(norm)) {
      return false;
    }
    if (["1", "true", "yes", "active", "enabled", "live"].includes(norm)) {
      return true;
    }
  }
  return defaultValue;
}

function normalizeIsoDate(raw: unknown, fallbackMs: number): string {
  if (typeof raw === "string" && raw.trim()) {
    const parsed = Date.parse(raw.trim());
    if (Number.isFinite(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  return new Date(fallbackMs).toISOString();
}

function normalizeOptionalIsoDate(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const parsed = Date.parse(raw.trim());
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function normalizeThemeFromCategory(
  categorySlug?: string | null,
  discountPercent?: number
): CouponVisualTheme {
  const cat = (categorySlug ?? "").toLowerCase();
  if (cat.includes("hem") || cat.includes("ljus") || cat.includes("kok")) {
    return "candlelight";
  }
  if ((discountPercent ?? 0) >= 40) return "crimson_drop";
  if ((discountPercent ?? 0) >= 30) return "coral_flash";
  if (cat.includes("sport") || cat.includes("skonhet")) return "emerald_fresh";
  return "noir_vip";
}

function sanitizeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return trimmed;
  }
  return null;
}

function normalizeExternalCouponObject(
  raw: Record<string, unknown>,
  fallbackPrefix: string,
  nowMs: number
): ParsedExternalCoupon | null {
  const rawCode =
    raw.code ??
    raw.coupon_code ??
    raw.couponCode ??
    raw.promo_code ??
    raw.promoCode ??
    raw.voucher_code;
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  if (!code || code.length < 3 || code.length > 64) return null;

  const rawPercent =
    parseOptionalNumber(
      raw.discount_percent ??
        raw.discountPercent ??
        raw.percent ??
        raw.discount ??
        raw.value
    ) ?? 15;
  const discountPercent = normalizeToCouponTier(rawPercent);

  const maxDeductionSek = parseOptionalNumber(
    raw.max_deduction_sek ?? raw.maxDeductionSek ?? raw.max_deduction ?? raw.cap_sek
  );
  const minOrderSek =
    parseOptionalNumber(
      raw.min_order_sek ?? raw.minOrderSek ?? raw.min_order ?? raw.min_spend
    ) ?? 0;
  const maxUses =
    parseOptionalNumber(raw.max_uses ?? raw.maxUses ?? raw.usage_limit) ?? 1000;

  const externalId = String(
    raw.id ?? raw.external_id ?? raw.campaign_id ?? `${fallbackPrefix}:${code}`
  ).trim();
  const campaignLabel =
    typeof (raw.campaign_label ?? raw.campaignLabel ?? raw.title ?? raw.name) === "string"
      ? String(raw.campaign_label ?? raw.campaignLabel ?? raw.title ?? raw.name).trim()
      : null;

  const categorySlug =
    typeof (raw.category_slug ?? raw.categorySlug ?? raw.category) === "string"
      ? String(raw.category_slug ?? raw.categorySlug ?? raw.category)
          .trim()
          .toLowerCase()
      : null;
  const categoryLabel =
    typeof (raw.category_label ?? raw.categoryLabel ?? raw.category_name) === "string"
      ? String(raw.category_label ?? raw.categoryLabel ?? raw.category_name).trim()
      : categorySlug
        ? categorySlug.charAt(0).toUpperCase() + categorySlug.slice(1)
        : null;

  const imageUrl = sanitizeUrl(
    raw.image_url ?? raw.imageUrl ?? raw.banner_url ?? raw.image
  );
  const offerUrl =
    sanitizeUrl(raw.offer_url ?? raw.offerUrl ?? raw.target_url ?? raw.url) ||
    (categorySlug ? `/products?category=${encodeURIComponent(categorySlug)}` : "/products?sale=true");

  const validFrom = normalizeOptionalIsoDate(
    raw.valid_from ?? raw.validFrom ?? raw.starts_at ?? raw.start_date
  );
  const expiresAt = normalizeIsoDate(
    raw.expires_at ?? raw.expiresAt ?? raw.valid_until ?? raw.validUntil ?? raw.end_date,
    nowMs + 7 * 24 * 60 * 60 * 1000
  );

  const isActive = parseBooleanFlag(
    raw.is_active ?? raw.isActive ?? raw.active ?? raw.status,
    true
  );

  const termsText =
    typeof (raw.terms_text ?? raw.termsText ?? raw.terms ?? raw.conditions) === "string"
      ? String(raw.terms_text ?? raw.termsText ?? raw.terms ?? raw.conditions).trim()
      : null;

  return {
    externalId,
    code,
    discountPercent,
    maxDeductionSek,
    campaignLabel,
    validFrom,
    expiresAt,
    maxUses: Math.max(1, Math.floor(maxUses)),
    isActive,
    categorySlug,
    categoryLabel,
    imageUrl,
    offerUrl,
    minOrderSek: Math.max(0, Math.round(minOrderSek)),
    termsText,
    visualTheme: normalizeThemeFromCategory(categorySlug, discountPercent),
  };
}

/**
 * Tolkar leverantörers XML-flöden för kampanjer och rabattkuponger
 * (stödjer <coupon>, <offer>, <campaign> och <promotion>).
 */
export function parseSupplierCouponsXml(
  xml: string,
  nowMs = Date.now()
): ParsedExternalCoupon[] {
  if (!xml || typeof xml !== "string") return [];

  const itemRegex = /<(coupon|offer|campaign|promotion)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  const results: ParsedExternalCoupon[] = [];
  const seenCodes = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[2];
    const obj: Record<string, unknown> = {
      id: extractXmlTagValue(block, ["id", "external_id", "campaign_id"]),
      code: extractXmlTagValue(block, ["code", "coupon_code", "promo_code", "voucher_code"]),
      discount_percent: extractXmlTagValue(block, [
        "discount_percent",
        "discountPercent",
        "percent",
        "discount",
      ]),
      max_deduction_sek: extractXmlTagValue(block, [
        "max_deduction_sek",
        "maxDeductionSek",
        "max_deduction",
      ]),
      title: extractXmlTagValue(block, ["campaign_label", "title", "name", "label"]),
      category_slug: extractXmlTagValue(block, ["category_slug", "category"]),
      category_label: extractXmlTagValue(block, ["category_label", "category_name"]),
      image_url: extractXmlTagValue(block, ["image_url", "banner_url", "image"]),
      offer_url: extractXmlTagValue(block, ["offer_url", "target_url", "url", "link"]),
      valid_from: extractXmlTagValue(block, ["valid_from", "starts_at", "start_date"]),
      expires_at: extractXmlTagValue(block, [
        "expires_at",
        "valid_until",
        "end_date",
        "expires",
      ]),
      min_order_sek: extractXmlTagValue(block, ["min_order_sek", "min_order", "min_spend"]),
      max_uses: extractXmlTagValue(block, ["max_uses", "usage_limit"]),
      status: extractXmlTagValue(block, ["is_active", "active", "status"]),
      terms: extractXmlTagValue(block, ["terms", "terms_text", "conditions"]),
    };

    const parsed = normalizeExternalCouponObject(obj, "xml", nowMs);
    if (parsed && !seenCodes.has(parsed.code)) {
      seenCodes.add(parsed.code);
      results.push(parsed);
    }
  }

  return results;
}

/**
 * Tolkar leverantörers JSON-API-flöden för kampanjer och rabattkuponger.
 */
export function parseSupplierCouponsJson(
  payload: unknown,
  nowMs = Date.now()
): ParsedExternalCoupon[] {
  let list: unknown[] = [];
  if (Array.isArray(payload)) {
    list = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    const candidate =
      obj.coupons ?? obj.campaigns ?? obj.offers ?? obj.promotions ?? obj.data ?? obj.items;
    if (Array.isArray(candidate)) {
      list = candidate;
    }
  }

  const results: ParsedExternalCoupon[] = [];
  const seenCodes = new Set<string>();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const parsed = normalizeExternalCouponObject(
      item as Record<string, unknown>,
      "api",
      nowMs
    );
    if (parsed && !seenCodes.has(parsed.code)) {
      seenCodes.add(parsed.code);
      results.push(parsed);
    }
  }

  return results;
}

/**
 * Hämtar och synkar kuponger och aktiva kampanjer från Doxa-databasen
 * (både eventuella dedikerade kupong-/kampanjtabeller och produktattribut).
 */
async function syncFromDoxaDatabase(
  nowMs: number
): Promise<CouponSyncSourceSummary> {
  const summary: CouponSyncSourceSummary = {
    source: "doxa",
    fetched: 0,
    created: 0,
    updated: 0,
    deactivated: 0,
  };

  const client = getDoxaSyncClient();
  if (!client) return summary;

  try {
    const tablesRes = await client.execute(
      `SELECT name FROM sqlite_master WHERE type = 'table'`
    );
    const tableNames = new Set(
      tablesRes.rows.map((r) => String(r.name ?? "").toLowerCase())
    );

    const parsedItems: ParsedExternalCoupon[] = [];
    const seenCodes = new Set<string>();

    // 1. Kontrollera om Doxa har en kupong-/kampanjtabell
    const candidateTables = ["coupons", "discount_coupons", "campaigns", "promotions"];
    for (const tableName of candidateTables) {
      if (!tableNames.has(tableName)) continue;
      const rowsRes = await client.execute(`SELECT * FROM ${tableName} LIMIT 200`);
      for (const row of rowsRes.rows) {
        const parsed = normalizeExternalCouponObject(
          row as unknown as Record<string, unknown>,
          `doxa:${tableName}`,
          nowMs
        );
        if (parsed && !seenCodes.has(parsed.code)) {
          seenCodes.add(parsed.code);
          parsedItems.push(parsed);
        }
      }
    }

    // 2. Extrahera ev. kupong-/kampanjdata inbäddad i Doxa products.attributes_json
    if (tableNames.has("products")) {
      const prodRes = await client.execute(`
        SELECT id, name, slug, category, main_image, attributes_json
        FROM products
        WHERE attributes_json IS NOT NULL
          AND (
            attributes_json LIKE '%coupon%'
            OR attributes_json LIKE '%promo%'
            OR attributes_json LIKE '%campaign%'
          )
        LIMIT 100
      `);

      for (const row of prodRes.rows) {
        if (typeof row.attributes_json !== "string") continue;
        try {
          const attrs = JSON.parse(row.attributes_json) as Record<string, unknown>;
          const promoObj =
            (attrs.coupon as Record<string, unknown> | undefined) ??
            (attrs.promotion as Record<string, unknown> | undefined) ??
            (attrs.campaign as Record<string, unknown> | undefined);
          if (!promoObj || typeof promoObj !== "object") continue;

          const parsed = normalizeExternalCouponObject(
            {
              ...promoObj,
              id: promoObj.id ?? `doxa-prod-${String(row.id ?? "")}`,
              category: promoObj.category ?? row.category,
              image_url: promoObj.image_url ?? row.main_image,
              offer_url:
                promoObj.offer_url ??
                (typeof row.slug === "string" && row.slug
                  ? `/products/${row.slug}`
                  : undefined),
            },
            "doxa:product",
            nowMs
          );
          if (parsed && !seenCodes.has(parsed.code)) {
            seenCodes.add(parsed.code);
            parsedItems.push(parsed);
          }
        } catch {
          // Ignorera ogiltig JSON på enskilda rader
        }
      }
    }

    summary.fetched = parsedItems.length;
    if (parsedItems.length === 0) return summary;

    const activeIds = new Set<string>();
    for (const item of parsedItems) {
      activeIds.add(item.externalId);
      const upsertInput: UpsertSyncedCouponInput = {
        code: item.code,
        discountPercent: item.discountPercent,
        maxDeductionSek: item.maxDeductionSek,
        campaignLabel: item.campaignLabel,
        source: "doxa_sync",
        externalSource: "doxa",
        externalId: item.externalId,
        expiresAt: item.expiresAt,
        validFrom: item.validFrom,
        maxUses: item.maxUses,
        isActive: item.isActive,
        categorySlug: item.categorySlug,
        categoryLabel: item.categoryLabel,
        imageUrl: item.imageUrl,
        offerUrl: item.offerUrl,
        minOrderSek: item.minOrderSek,
        termsText: item.termsText,
        visualTheme: item.visualTheme,
        nowMs,
      };
      const res = await upsertSyncedCoupon(upsertInput);
      if (res.action === "created") summary.created += 1;
      else summary.updated += 1;
    }

    summary.deactivated = await deactivateMissingSyncedCoupons(
      "doxa",
      activeIds,
      nowMs
    );
    return summary;
  } catch (error) {
    summary.error =
      error instanceof Error ? error.message : "Okänt fel vid Doxa-synk";
    console.warn("[CouponSync] Doxa sync warning:", summary.error);
    return summary;
  }
}

function getConfiguredSupplierFeedUrls(): string[] {
  const urls: string[] = [];
  const multi = process.env.SUPPLIER_COUPON_FEED_URLS?.trim();
  if (multi) {
    for (const entry of multi.split(/[,\n;]+/)) {
      const clean = entry.trim();
      if (/^https?:\/\//i.test(clean)) urls.push(clean);
    }
  }
  const singleXml = process.env.SUPPLIER_XML_FEED_URL?.trim();
  if (singleXml && /^https?:\/\//i.test(singleXml)) urls.push(singleXml);

  const singleApi = process.env.SUPPLIER_API_FEED_URL?.trim();
  if (singleApi && /^https?:\/\//i.test(singleApi)) urls.push(singleApi);

  return Array.from(new Set(urls));
}

async function syncFromSupplierFeedUrl(
  feedUrl: string,
  nowMs: number
): Promise<CouponSyncSourceSummary> {
  const sourceKey = `feed:${feedUrl}`;
  const summary: CouponSyncSourceSummary = {
    source: feedUrl,
    fetched: 0,
    created: 0,
    updated: 0,
    deactivated: 0,
  };

  try {
    const headers: Record<string, string> = {
      accept: "application/json, application/xml, text/xml;q=0.9, */*;q=0.8",
    };
    const apiKey = process.env.SUPPLIER_FEED_API_KEY?.trim();
    if (apiKey) {
      headers.authorization = `Bearer ${apiKey}`;
      headers["x-api-key"] = apiKey;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let response: Response;
    try {
      response = await fetch(feedUrl, {
        method: "GET",
        headers,
        cache: "no-store",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      summary.error = `HTTP ${response.status} från leverantörsflöde`;
      return summary;
    }

    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    const rawBody = await response.text();
    const isXml =
      contentType.includes("xml") ||
      rawBody.trimStart().startsWith("<") ||
      feedUrl.toLowerCase().endsWith(".xml");

    const parsed = isXml
      ? parseSupplierCouponsXml(rawBody, nowMs)
      : parseSupplierCouponsJson(JSON.parse(rawBody), nowMs);

    summary.fetched = parsed.length;
    const activeIds = new Set<string>();

    for (const item of parsed) {
      activeIds.add(item.externalId);
      const res = await upsertSyncedCoupon({
        code: item.code,
        discountPercent: item.discountPercent,
        maxDeductionSek: item.maxDeductionSek,
        campaignLabel: item.campaignLabel,
        source: isXml ? "supplier_xml" : "supplier_api",
        externalSource: sourceKey,
        externalId: item.externalId,
        expiresAt: item.expiresAt,
        validFrom: item.validFrom,
        maxUses: item.maxUses,
        isActive: item.isActive,
        categorySlug: item.categorySlug,
        categoryLabel: item.categoryLabel,
        imageUrl: item.imageUrl,
        offerUrl: item.offerUrl,
        minOrderSek: item.minOrderSek,
        termsText: item.termsText,
        visualTheme: item.visualTheme,
        nowMs,
      });
      if (res.action === "created") summary.created += 1;
      else summary.updated += 1;
    }

    if (parsed.length > 0) {
      summary.deactivated = await deactivateMissingSyncedCoupons(
        sourceKey,
        activeIds,
        nowMs
      );
    }
    return summary;
  } catch (error) {
    summary.error =
      error instanceof Error ? error.message : "Okänt fel vid leverantörssynk";
    console.warn(`[CouponSync] Feed sync warning (${feedUrl}):`, summary.error);
    return summary;
  }
}

/**
 * Synkar rabattkoder, villkor, bilder och giltighetstider automatiskt från
 * Doxa samt konfigurerade leverantörs-API/XML-flöden.
 */
export async function syncCouponsFromExternalSources(options?: {
  force?: boolean;
  nowMs?: number;
}): Promise<CouponSyncResult> {
  const nowMs = options?.nowMs ?? Date.now();
  const force = Boolean(options?.force);

  if (
    !force &&
    globalForCouponSync.__couponSyncLastAt &&
    nowMs - globalForCouponSync.__couponSyncLastAt < SYNC_COOLDOWN_MS
  ) {
    return {
      syncedAt: new Date(globalForCouponSync.__couponSyncLastAt).toISOString(),
      totalFetched: 0,
      totalCreated: 0,
      totalUpdated: 0,
      totalDeactivated: 0,
      sources: [],
    };
  }

  if (globalForCouponSync.__couponSyncInFlight) {
    return globalForCouponSync.__couponSyncInFlight;
  }

  const runPromise = (async (): Promise<CouponSyncResult> => {
    try {
      const feedUrls = getConfiguredSupplierFeedUrls();
      const tasks: Promise<CouponSyncSourceSummary>[] = [
        syncFromDoxaDatabase(nowMs),
        ...feedUrls.map((url) => syncFromSupplierFeedUrl(url, nowMs)),
      ];

      const sources = await Promise.all(tasks);
      globalForCouponSync.__couponSyncLastAt = nowMs;

      return {
        syncedAt: new Date(nowMs).toISOString(),
        totalFetched: sources.reduce((sum, s) => sum + s.fetched, 0),
        totalCreated: sources.reduce((sum, s) => sum + s.created, 0),
        totalUpdated: sources.reduce((sum, s) => sum + s.updated, 0),
        totalDeactivated: sources.reduce((sum, s) => sum + s.deactivated, 0),
        sources,
      };
    } finally {
      globalForCouponSync.__couponSyncInFlight = null;
    }
  })();

  globalForCouponSync.__couponSyncInFlight = runPromise;
  return runPromise;
}
