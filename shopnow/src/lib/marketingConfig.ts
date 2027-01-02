/**
 * Centraliserad, miljövariabelstyrd konfiguration för Nowestes automatiserade
 * e-postmarknadsföring, kampanjscheman, frekvensbegränsningar och webhooks.
 *
 * Inga hemligheter hårdkodas — känsliga nycklar läses alltid från process.env.
 */

export const DEFAULT_SENDER_NAME = "Noweste";
export const DEFAULT_SENDER_EMAIL = "noreply@noweste.com";

function parsePositiveIntEnv(
  key: string,
  fallback: number,
  options?: { min?: number; max?: number }
): number {
  const raw = process.env[key]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  const min = options?.min ?? 1;
  const max = options?.max ?? Number.MAX_SAFE_INTEGER;
  if (parsed < min || parsed > max) return fallback;
  return parsed;
}

/**
 * Returnerar avsändarens företagsnamn från miljövariabel (standard: "Noweste").
 *
 * Inputs: none.
 * Output: string.
 * Failure modes: never throws.
 */
export function getSenderName(): string {
  const explicit = process.env.EMAIL_SENDER_NAME?.trim();
  if (explicit) return explicit;

  const from = process.env.EMAIL_FROM?.trim();
  if (from) {
    const match = from.match(/^([^<]+)</);
    if (match && match[1].trim() && !/yourdomain|shopnow/i.test(match[1])) {
      return match[1].trim().replace(/^["']|["']$/g, "");
    }
  }
  return DEFAULT_SENDER_NAME;
}

/**
 * Returnerar avsändarens e-postadress från miljövariabel (standard: "noreply@noweste.com").
 *
 * Inputs: none.
 * Output: string.
 * Failure modes: never throws.
 */
export function getSenderEmail(): string {
  const explicit = process.env.EMAIL_SENDER_EMAIL?.trim();
  if (
    explicit &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(explicit) &&
    !/yourdomain\.com|shopnow\.se/i.test(explicit)
  ) {
    return explicit.toLowerCase();
  }

  const from = process.env.EMAIL_FROM?.trim();
  if (from) {
    const angleMatch = from.match(/<([^>]+)>/);
    const candidate = (angleMatch ? angleMatch[1] : from).trim().toLowerCase();
    if (
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate) &&
      !/yourdomain\.com|shopnow\.se/i.test(candidate)
    ) {
      return candidate;
    }
  }

  return DEFAULT_SENDER_EMAIL;
}

/**
 * Returnerar fullständig From-header (t.ex. "Noweste <noreply@noweste.com>").
 *
 * Inputs: none.
 * Output: string.
 * Failure modes: never throws.
 */
export function getFormattedSenderAddress(): string {
  return `${getSenderName()} <${getSenderEmail()}>`;
}

/**
 * Fördröjning i minuter mellan registreringsbekräftelse och utskick av den
 * aktuella rabattkupongen.
 * Standard: 1 minut (schemaläggs automatiskt via Brevo `scheduledAt` så det
 * fungerar tillförlitligt även på Vercel Serverless).
 * Konfigurerbar via EMAIL_WELCOME_DELAY_MINUTES (0–1440).
 *
 * Inputs: none.
 * Output: number (minutes).
 * Failure modes: never throws.
 */
export function getWelcomeDelayMinutes(): number {
  return parsePositiveIntEnv("EMAIL_WELCOME_DELAY_MINUTES", 1, {
    min: 0,
    max: 1440,
  });
}

/**
 * Valfri konfigurerad rabattprocent för utskicket direkt efter registrering
 * (`EMAIL_WELCOME_COUPON_TIER`, t.ex. 100). Om utelämnad väljs automatiskt
 * det högst prioriterade aktuella erbjudandet (t.ex. 100 % VIP TOPPKUPONG).
 *
 * Inputs: none.
 * Output: number | null.
 * Failure modes: never throws.
 */
export function getDefaultWelcomeCouponTier(): number | null {
  const raw = process.env.EMAIL_WELCOME_COUPON_TIER?.trim();
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 15 || parsed > 100) return null;
  return parsed;
}

/**
 * Intervall i minuter mellan efterföljande automatiserade kampanjutskick.
 * Standard: 720 minuter (12 timmar) enligt Nowestes automatiserade 12-timmarsschema.
 * Konfigurerbar via EMAIL_CAMPAIGN_INTERVAL_MINUTES.
 *
 * Inputs: none.
 * Output: number (minutes).
 * Failure modes: never throws.
 */
export function getCampaignIntervalMinutes(): number {
  return parsePositiveIntEnv("EMAIL_CAMPAIGN_INTERVAL_MINUTES", 720, {
    min: 1,
    max: 43200, // max 30 dagar
  });
}

/**
 * Returnerar konfigurerat kampanjintervall i timmar (standard: 12 timmar).
 *
 * Inputs: none.
 * Output: number (hours).
 * Failure modes: never throws.
 */
export function getCampaignIntervalHours(): number {
  return getCampaignIntervalMinutes() / 60;
}

/**
 * Max antal marknadsföringsmejl per kund under rullande 24 timmar för att undvika
 * överbelastning av kundernas inkorgar. Standard: 3 mejl / 24h.
 * Konfigurerbar via EMAIL_MAX_MARKETING_PER_DAY.
 *
 * Inputs: none.
 * Output: number.
 * Failure modes: never throws.
 */
export function getMaxMarketingPerCustomerPerDay(): number {
  return parsePositiveIntEnv("EMAIL_MAX_MARKETING_PER_DAY", 3, {
    min: 1,
    max: 50,
  });
}

/**
 * Globalt dagligt tak för marknadsföringsutskick för att skydda Brevo-kvoten
 * (t.ex. 300/dag på Free Plan) och alltid lämna utrymme åt transaktionella mejl.
 * Standard: 250 / 24h. Konfigurerbar via EMAIL_DAILY_GLOBAL_CAP.
 *
 * Inputs: none.
 * Output: number.
 * Failure modes: never throws.
 */
export function getDailyGlobalMarketingCap(): number {
  return parsePositiveIntEnv("EMAIL_DAILY_GLOBAL_CAP", 250, {
    min: 1,
    max: 100000,
  });
}

/**
 * Tid i minuter som en varukorg ska vara inaktiv innan påminnelse skickas.
 * Standard: 60 minuter. Konfigurerbar via EMAIL_ABANDONED_CART_DELAY_MINUTES.
 *
 * Inputs: none.
 * Output: number (minutes).
 * Failure modes: never throws.
 */
export function getAbandonedCartDelayMinutes(): number {
  return parsePositiveIntEnv("EMAIL_ABANDONED_CART_DELAY_MINUTES", 60, {
    min: 1,
    max: 10080,
  });
}

/**
 * Avgör om automatiserade marknadsföringsutskick är aktiverade via miljövariabel.
 * Standard: true. Sätt EMAIL_AUTOMATION_ENABLED=false för att pausa.
 *
 * Inputs: none.
 * Output: boolean.
 * Failure modes: never throws.
 */
export function isMarketingAutomationEnabled(): boolean {
  const raw = process.env.EMAIL_AUTOMATION_ENABLED?.trim().toLowerCase();
  if (!raw) return true;
  return raw !== "false" && raw !== "0" && raw !== "off";
}

/**
 * Returnerar konfigurerad webhook-hemlighet för inkommande Brevo-webhooks.
 *
 * Inputs: none.
 * Output: string | null.
 * Failure modes: never throws.
 */
export function getBrevoWebhookSecret(): string | null {
  const secret = process.env.BREVO_WEBHOOK_SECRET?.trim();
  if (!secret || /^(your_|placeholder|changeme)/i.test(secret)) {
    return null;
  }
  return secret;
}

/**
 * Returnerar konfigurerad Brevo-kontaktlista (ID) om angiven i miljövariabel.
 *
 * Inputs: none.
 * Output: number | null.
 * Failure modes: never throws.
 */
export function getBrevoMarketingListId(): number | null {
  const raw = process.env.BREVO_MARKETING_LIST_ID?.trim();
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Returnerar sammanfattning av icke-känsliga konfigurationsvärden för adminpanelen.
 *
 * Inputs: none.
 * Output: configuration summary object (contains no secrets).
 * Failure modes: never throws.
 */
export function getMarketingConfigSummary() {
  return {
    senderName: getSenderName(),
    senderEmail: getSenderEmail(),
    welcomeDelayMinutes: getWelcomeDelayMinutes(),
    welcomeCouponTier: getDefaultWelcomeCouponTier(),
    campaignIntervalMinutes: getCampaignIntervalMinutes(),
    campaignIntervalHours: getCampaignIntervalHours(),
    maxMarketingPerCustomerPerDay: getMaxMarketingPerCustomerPerDay(),
    dailyGlobalMarketingCap: getDailyGlobalMarketingCap(),
    abandonedCartDelayMinutes: getAbandonedCartDelayMinutes(),
    automationEnabled: isMarketingAutomationEnabled(),
    brevoWebhookConfigured: Boolean(getBrevoWebhookSecret()),
    brevoMarketingListId: getBrevoMarketingListId(),
  };
}
