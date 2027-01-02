import crypto from "crypto";
import { db } from "@/lib/db";
import {
  DEFAULT_SENDER_EMAIL,
  getAppUrl,
  sendRawEmail,
} from "@/lib/email";
import { renderNowesteEmailLayout } from "@/lib/emailLayout";
import {
  blacklistBrevoContact,
  checkBrevoSenderVerification,
  checkBrevoSmsCredits,
  getBrevoConfigStatus,
  getNewsletterContactPhone,
  NEWSLETTER_SENDER_EMAIL,
  sendBrevoTransactionalEmail,
  sendBrevoTransactionalSms,
  type BrevoSendResult,
  type BrevoSendSmsResult,
} from "@/lib/brevoNewsletter";
import {
  buildRegistrationConfirmationUrl,
  createRegistrationConfirmationToken,
} from "@/lib/registrationConfirmation";

export type NewsletterChannel = "email" | "sms" | "whatsapp";

export const SUPPORT_NOTIFICATION_EMAIL = "support@noweste.com";
const MAX_CONFIRMATION_ATTEMPTS = 5;

export interface CountryDialOption {
  code: string;
  dialCode: string;
  label: string;
}

export const NEWSLETTER_COUNTRY_CODES: CountryDialOption[] = [
  { code: "SE", dialCode: "+46", label: "SE +46" },
  { code: "NO", dialCode: "+47", label: "NO +47" },
  { code: "DK", dialCode: "+45", label: "DK +45" },
  { code: "FI", dialCode: "+358", label: "FI +358" },
  { code: "DE", dialCode: "+49", label: "DE +49" },
  { code: "GB", dialCode: "+44", label: "GB +44" },
  { code: "US", dialCode: "+1", label: "US +1" },
  { code: "FR", dialCode: "+33", label: "FR +33" },
  { code: "ES", dialCode: "+34", label: "ES +34" },
  { code: "NL", dialCode: "+31", label: "NL +31" },
  { code: "PL", dialCode: "+48", label: "PL +48" },
];

const NEWSLETTER_SCHEMA_VERSION = 2;

const globalForNewsletter = globalThis as typeof globalThis & {
  __newsletterSchemaVersion?: number;
};

/**
 * Skapar fristående tabeller för nyhetsbrevsprenumeranter och e-postloggar
 * utan att påverka befintliga tabeller (users, orders, email_marketing_preferences m.fl.).
 */
export async function ensureNewsletterTable(): Promise<void> {
  if (globalForNewsletter.__newsletterSchemaVersion === NEWSLETTER_SCHEMA_VERSION) {
    return;
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp')),
      contact_value TEXT NOT NULL,
      normalized_value TEXT NOT NULL,
      country_code TEXT,
      language TEXT,
      source TEXT NOT NULL DEFAULT 'footer',
      status TEXT NOT NULL DEFAULT 'active',
      unsubscribe_token TEXT NOT NULL UNIQUE,
      support_notified_at TEXT,
      confirmation_sent_at TEXT,
      confirmation_status TEXT DEFAULT 'pending',
      confirmation_attempts INTEGER NOT NULL DEFAULT 0,
      confirmation_last_error TEXT,
      confirmation_message_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(channel, normalized_value)
    )
  `);

  // Kontrollera befintliga kolumner och lägg till saknade kolumner säkert
  const tableInfo = await db.execute(`PRAGMA table_info(newsletter_subscribers)`);
  const existingCols = new Set(
    tableInfo.rows.map((r) => String(r.name ?? "").toLowerCase())
  );

  const requiredColumns: Array<[string, string]> = [
    ["confirmation_status", "confirmation_status TEXT DEFAULT 'pending'"],
    ["confirmation_attempts", "confirmation_attempts INTEGER NOT NULL DEFAULT 0"],
    ["confirmation_last_error", "confirmation_last_error TEXT"],
    ["confirmation_message_id", "confirmation_message_id TEXT"],
  ];

  for (const [colName, colDef] of requiredColumns) {
    if (!existingCols.has(colName)) {
      await db.execute(`ALTER TABLE newsletter_subscribers ADD COLUMN ${colDef}`);
    }
  }

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_newsletter_channel_norm
    ON newsletter_subscribers (channel, normalized_value)
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS newsletter_email_logs (
      id TEXT PRIMARY KEY,
      subscriber_id TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      email_type TEXT NOT NULL CHECK (email_type IN ('confirmation', 'support_notification')),
      provider TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
      provider_message_id TEXT,
      http_status INTEGER,
      error_message TEXT,
      attempt_number INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_newsletter_logs_subscriber
    ON newsletter_email_logs (subscriber_id, created_at DESC)
  `);

  globalForNewsletter.__newsletterSchemaVersion = NEWSLETTER_SCHEMA_VERSION;
}

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export interface ValidationResult {
  valid: boolean;
  normalizedValue: string;
  displayValue: string;
  countryCode: string | null;
  errorCode?: "INVALID_CHANNEL" | "INVALID_EMAIL" | "INVALID_PHONE";
}

/**
 * Validerar och normaliserar e-postadress eller telefonnummer (SMS / WhatsApp).
 */
export function validateAndNormalizeContact(params: {
  channel: string;
  value: string;
  countryDialCode?: string | null;
}): ValidationResult {
  const { channel, value, countryDialCode } = params;

  if (channel !== "email" && channel !== "sms" && channel !== "whatsapp") {
    return {
      valid: false,
      normalizedValue: "",
      displayValue: "",
      countryCode: null,
      errorCode: "INVALID_CHANNEL",
    };
  }

  const trimmed = value.trim();

  if (channel === "email") {
    const normalized = trimmed.toLowerCase();
    if (!normalized || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
      return {
        valid: false,
        normalizedValue: "",
        displayValue: trimmed,
        countryCode: null,
        errorCode: "INVALID_EMAIL",
      };
    }

    return {
      valid: true,
      normalizedValue: normalized,
      displayValue: normalized,
      countryCode: null,
    };
  }

  // SMS / WhatsApp telefonnummer
  if (!trimmed || !/^[+]?[0-9\s\-().]+$/.test(trimmed)) {
    return {
      valid: false,
      normalizedValue: "",
      displayValue: trimmed,
      countryCode: null,
      errorCode: "INVALID_PHONE",
    };
  }

  const cleanDial =
    countryDialCode && /^\+[0-9]{1,4}$/.test(countryDialCode.trim())
      ? countryDialCode.trim()
      : "+46";

  const stripped = trimmed.replace(/[\s\-().]/g, "");
  let e164: string;

  if (stripped.startsWith("+")) {
    e164 = `+${stripped.slice(1).replace(/\D/g, "")}`;
  } else if (stripped.startsWith("00")) {
    e164 = `+${stripped.slice(2).replace(/\D/g, "")}`;
  } else {
    const localDigits = stripped.replace(/\D/g, "");
    if (localDigits.length < 6 || localDigits.length > 15) {
      return {
        valid: false,
        normalizedValue: "",
        displayValue: trimmed,
        countryCode: cleanDial,
        errorCode: "INVALID_PHONE",
      };
    }
    const withoutLeadingZero = localDigits.startsWith("0")
      ? localDigits.slice(1)
      : localDigits;
    e164 = `${cleanDial}${withoutLeadingZero}`;
  }

  const totalDigits = e164.slice(1);
  if (totalDigits.length < 8 || totalDigits.length > 15) {
    return {
      valid: false,
      normalizedValue: "",
      displayValue: trimmed,
      countryCode: cleanDial,
      errorCode: "INVALID_PHONE",
    };
  }

  return {
    valid: true,
    normalizedValue: e164,
    displayValue: e164,
    countryCode: cleanDial,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function channelLabelSv(channel: NewsletterChannel): string {
  switch (channel) {
    case "email":
      return "E-post";
    case "sms":
      return "Telefonnummer (SMS)";
    case "whatsapp":
      return "WhatsApp";
  }
}

function buildNewsletterUnsubscribeUrl(token: string): string {
  return `${getAppUrl()}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
}

async function logNewsletterEmailAttempt(entry: {
  subscriberId: string;
  recipientEmail: string;
  emailType: "confirmation" | "support_notification";
  provider: string;
  status: "sent" | "failed";
  providerMessageId?: string | null;
  httpStatus?: number | null;
  errorMessage?: string | null;
  attemptNumber: number;
}): Promise<void> {
  try {
    await ensureNewsletterTable();
    await db.execute({
      sql: `
        INSERT INTO newsletter_email_logs
          (id, subscriber_id, recipient_email, email_type, provider, status, provider_message_id, http_status, error_message, attempt_number, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        `nlog-${crypto.randomUUID().slice(0, 12)}`,
        entry.subscriberId,
        entry.recipientEmail.toLowerCase(),
        entry.emailType,
        entry.provider,
        entry.status,
        entry.providerMessageId ?? null,
        entry.httpStatus ?? null,
        entry.errorMessage ?? null,
        entry.attemptNumber,
        new Date().toISOString(),
      ],
    });
  } catch (err) {
    console.error("[Newsletter] Kunde inte skriva till newsletter_email_logs:", err);
  }
}

/**
 * Skickar registreringsuppgifterna till support@noweste.com från noreply@noweste.com.
 * Använder Brevo i första hand och faller tillbaka på befintlig Resend-utskickare om Brevo saknas.
 */
async function sendSupportNotificationEmail(params: {
  subscriberId: string;
  channel: NewsletterChannel;
  contactValue: string;
  countryCode: string | null;
  language: string | null;
  source: string;
  createdAt: string;
  reactivated: boolean;
}): Promise<{ success: boolean; provider: string; error?: string }> {
  const channelSv = channelLabelSv(params.channel);
  const formattedTime = new Date(params.createdAt).toLocaleString("sv-SE", {
    timeZone: "Europe/Stockholm",
  });

  const subject = params.reactivated
    ? `Återaktiverad nyhetsbrevsprenumeration (${channelSv}) – ${params.contactValue}`
    : `Ny nyhetsbrevsprenumeration (${channelSv}) – ${params.contactValue}`;

  const html = renderNowesteEmailLayout({
    preheader: subject,
    title: subject,
    appUrl: getAppUrl(),
    senderEmail: NEWSLETTER_SENDER_EMAIL,
    supportEmail: SUPPORT_NOTIFICATION_EMAIL,
    heroTag: "NYHETSBREVSPRENUMERATION",
    heroTitle: params.reactivated
      ? "ÅTERAKTIVERAD PRENUMERATION"
      : "NY PRENUMERANT REGISTRERAD",
    heroSubtitle:
      "En besökare har registrerat sig för Nowestes nyhetsbrev via webbplatsens footer.",
    showQuickNav: false,
    showTrustBar: false,
    bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;font-size:13px;border:1px solid #ececec;">
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;width:160px;">Kanal</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;">${escapeHtml(channelSv)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">Kontaktuppgift</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;font-weight:600;color:#111111;">${escapeHtml(params.contactValue)}</td>
        </tr>
        ${
          params.countryCode
            ? `<tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">Landskod</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;">${escapeHtml(params.countryCode)}</td>
        </tr>`
            : ""
        }
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">Språk</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;">${escapeHtml(params.language || "sv")}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">Källa</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;">${escapeHtml(params.source)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">Prenumerant-ID</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;font-family:monospace;font-size:12px;">${escapeHtml(params.subscriberId)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;font-weight:700;">Tidpunkt</td>
          <td style="padding:10px 14px;">${escapeHtml(formattedTime)}</td>
        </tr>
      </table>`,
    footerNoteHtml: `Automatiskt meddelande skickat från <strong>${NEWSLETTER_SENDER_EMAIL}</strong>.`,
  });

  const text = [
    params.reactivated
      ? "Återaktiverad nyhetsbrevsprenumeration (Noweste)"
      : "Ny nyhetsbrevsprenumeration (Noweste)",
    "",
    `Kanal: ${channelSv}`,
    `Kontaktuppgift: ${params.contactValue}`,
    ...(params.countryCode ? [`Landskod: ${params.countryCode}`] : []),
    `Språk: ${params.language || "sv"}`,
    `Källa: ${params.source}`,
    `Prenumerant-ID: ${params.subscriberId}`,
    `Tidpunkt: ${formattedTime}`,
  ].join("\n");

  const brevoStatus = getBrevoConfigStatus();
  let success = false;
  let provider = "brevo_api";
  let messageId: string | undefined;
  let httpStatus: number | undefined;
  let error: string | undefined;

  if (brevoStatus.activeTransport !== "none") {
    const res = await sendBrevoTransactionalEmail({
      to: SUPPORT_NOTIFICATION_EMAIL,
      toName: "Noweste Support",
      subject,
      html,
      text,
      tags: ["newsletter-support-notification"],
    });
    success = res.success;
    provider = res.provider;
    messageId = res.messageId;
    httpStatus = res.httpStatus;
    error = res.error;
  } else {
    const res = await sendRawEmail({
      to: SUPPORT_NOTIFICATION_EMAIL,
      subject,
      html,
      text,
    });
    success = res.success;
    provider = "resend";
    messageId = res.id;
    error = res.error;
  }

  await logNewsletterEmailAttempt({
    subscriberId: params.subscriberId,
    recipientEmail: SUPPORT_NOTIFICATION_EMAIL,
    emailType: "support_notification",
    provider,
    status: success ? "sent" : "failed",
    providerMessageId: messageId,
    httpStatus,
    errorMessage: error,
    attemptNumber: 1,
  });

  if (!success) {
    console.error(
      "[Newsletter] Supportnotis till support@noweste.com misslyckades:",
      error
    );
  }

  return { success, provider, error };
}

/**
 * Bygger HTML och text för det automatiska bekräftelsemejlet med Nowestes logotyp och design.
 */
function buildSubscriberConfirmationContent(params: {
  email: string;
  unsubscribeToken: string;
  confirmationUrl?: string;
}): { subject: string; html: string; text: string; unsubscribeUrl: string } {
  const appUrl = getAppUrl();
  const unsubscribeUrl = buildNewsletterUnsubscribeUrl(params.unsubscribeToken);
  const year = new Date().getFullYear();
  const primaryOfferUrl = params.confirmationUrl || `${appUrl}/products`;
  let secondaryOfferUrl = `${appUrl}/products?sort=new`;
  if (params.confirmationUrl) {
    try {
      const parsed = new URL(params.confirmationUrl);
      parsed.searchParams.set("to", "/products?sort=new");
      secondaryOfferUrl = parsed.toString();
    } catch {
      secondaryOfferUrl = params.confirmationUrl;
    }
  }

  const subject = "Bekräftelse: Du prenumererar nu på Nowestes nyhetsbrev";

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;line-height:22px;color:#333333;">
      Hej!
    </p>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:#555555;">
      Det här är en automatisk bekräftelse på att din prenumeration på Nowestes nyhetsbrev har registrerats.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8f8f8;border:1px solid #ececec;border-left:4px solid #111111;margin:0 0 20px 0;">
      <tr>
        <td style="padding:16px 18px;font-size:13px;line-height:22px;color:#333333;">
          <div><strong style="color:#111111;">Status:</strong> Aktiv prenumeration</div>
          <div><strong style="color:#111111;">Registrerad e-postadress:</strong> ${escapeHtml(params.email)}</div>
          <div><strong style="color:#111111;">Avsändare:</strong> ${DEFAULT_SENDER_EMAIL}</div>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 12px 0;font-size:13px;line-height:21px;color:#555555;">
      Som prenumerant får du:
    </p>
    <ul style="margin:0 0 8px 0;padding-left:18px;font-size:13px;line-height:22px;color:#444444;">
      <li>Exklusiva kampanjer och rabatter före alla andra</li>
      <li>Förhandstittar på nya kollektioner och säsongsnyheter</li>
      <li>Utvalda tips och uppdateringar direkt i din inkorg</li>
    </ul>
  `;

  const html = renderNowesteEmailLayout({
    preheader:
      "Din prenumeration på Nowestes nyhetsbrev är nu registrerad och bekräftad.",
    title: "Bekräftelse – Noweste",
    appUrl,
    senderEmail: DEFAULT_SENDER_EMAIL,
    supportEmail: SUPPORT_NOTIFICATION_EMAIL,
    heroTag: "PRENUMERATION BEKRÄFTAD",
    heroTitle: "VÄLKOMMEN TILL NOWESTES NYHETSBREV",
    heroSubtitle:
      "Tack för din anmälan! Klicka nedan för att bekräfta din prenumeration och direkt se dina aktuella rabattkuponger och erbjudanden.",
    heroCta: {
      label: params.confirmationUrl
        ? "BEKRÄFTA & SE ERBJUDANDEN"
        : "UTFORSKA BUTIKEN",
      url: primaryOfferUrl,
    },
    bodyHtml,
    primaryCta: {
      label: "SE SENASTE NYHETERNA",
      url: secondaryOfferUrl,
    },
    footerNoteHtml: `Detta automatiska bekräftelsemejl skickades från <strong>${DEFAULT_SENDER_EMAIL}</strong> till <strong>${escapeHtml(params.email)}</strong> efter din registrering på Noweste.`,
    unsubscribeUrl,
  });

  const text = [
    "NOWESTE – Bekräftelse på nyhetsbrevsprenumeration",
    "",
    "Hej!",
    "",
    "Tack för din anmälan! Din prenumeration på Nowestes nyhetsbrev är nu registrerad och bekräftad.",
    "",
    `Status: Aktiv prenumeration`,
    `Registrerad e-postadress: ${params.email}`,
    `Avsändare: ${DEFAULT_SENDER_EMAIL}`,
    "",
    "Framöver får du exklusiva erbjudanden, nyheter om kollektioner och utvalda kampanjer direkt i din inkorg.",
    "",
    `Bekräfta & se erbjudanden: ${primaryOfferUrl}`,
    `Kundservice: ${SUPPORT_NOTIFICATION_EMAIL}`,
    "",
    `Avregistrera dig när som helst: ${unsubscribeUrl}`,
    "",
    `© ${year} Noweste. Alla rättigheter förbehållna.`,
  ].join("\n");

  return { subject, html, text, unsubscribeUrl };
}

/**
 * Skickar automatiskt bekräftelsemejl via Brevo Transactional Email (API v3 / SMTP)
 * från noreply@noweste.com, med full loggning och skydd mot dubblettutskick.
 */
async function sendSubscriberConfirmationEmail(params: {
  subscriberId: string;
  email: string;
  unsubscribeToken: string;
  attemptNumber: number;
}): Promise<BrevoSendResult> {
  let confirmationUrl: string | undefined;
  try {
    const confirmToken = await createRegistrationConfirmationToken({
      email: params.email,
      source: "newsletter",
    });
    confirmationUrl = buildRegistrationConfirmationUrl(
      getAppUrl(),
      confirmToken.token
    );
  } catch (tokenErr) {
    console.error("[Newsletter] createRegistrationConfirmationToken failed:", tokenErr);
  }

  const { subject, html, text, unsubscribeUrl } =
    buildSubscriberConfirmationContent({
      email: params.email,
      unsubscribeToken: params.unsubscribeToken,
      confirmationUrl,
    });

  const brevoStatus = getBrevoConfigStatus();
  let result: BrevoSendResult;

  if (brevoStatus.activeTransport !== "none") {
    result = await sendBrevoTransactionalEmail({
      to: params.email,
      subject,
      html,
      text,
      replyTo: { email: SUPPORT_NOTIFICATION_EMAIL, name: "Noweste Kundservice" },
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      tags: ["newsletter-confirmation"],
    });
  } else {
    // Fallback till befintlig Resend-konfiguration om BREVO_API_KEY ännu inte är inlagd
    const resendRes = await sendRawEmail({
      to: params.email,
      subject,
      html,
      text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    result = {
      success: resendRes.success,
      provider: resendRes.success ? "brevo_api" : "none",
      messageId: resendRes.id,
      error: resendRes.success
        ? undefined
        : `Brevo saknar BREVO_API_KEY och Resend-fallback misslyckades: ${resendRes.error ?? "okänt fel"}`,
      retryable: !resendRes.success,
    };
  }

  const loggedProvider =
    brevoStatus.activeTransport !== "none"
      ? result.provider
      : result.success
        ? "resend_fallback"
        : "none";

  await logNewsletterEmailAttempt({
    subscriberId: params.subscriberId,
    recipientEmail: params.email,
    emailType: "confirmation",
    provider: loggedProvider,
    status: result.success ? "sent" : "failed",
    providerMessageId: result.messageId,
    httpStatus: result.httpStatus,
    errorMessage: result.error,
    attemptNumber: params.attemptNumber,
  });

  const now = new Date().toISOString();
  try {
    if (result.success) {
      await db.execute({
        sql: `
          UPDATE newsletter_subscribers
          SET confirmation_sent_at = ?,
              confirmation_status = 'sent',
              confirmation_attempts = ?,
              confirmation_last_error = NULL,
              confirmation_message_id = ?,
              updated_at = ?
          WHERE id = ?
        `,
        args: [
          now,
          params.attemptNumber,
          result.messageId ?? null,
          now,
          params.subscriberId,
        ],
      });
    } else {
      console.error(
        `[Newsletter] Bekräftelsemejl misslyckades (försök ${params.attemptNumber}) till ${params.email}:`,
        result.error
      );
      await db.execute({
        sql: `
          UPDATE newsletter_subscribers
          SET confirmation_status = 'failed',
              confirmation_attempts = ?,
              confirmation_last_error = ?,
              updated_at = ?
          WHERE id = ?
        `,
        args: [
          params.attemptNumber,
          result.error ?? "Okänt utskicksfel",
          now,
          params.subscriberId,
        ],
      });
    }
  } catch (updateErr) {
    console.error(
      "[Newsletter] Kunde inte uppdatera confirmation_status i databasen:",
      updateErr
    );
  }

  return result;
}

/**
 * Bygger kort bekräftelse-SMS för Nowestes SMS-nyhetsbrev med befintligt kontaktnummer.
 */
function buildSubscriberConfirmationSmsContent(): string {
  const contactPhone = getNewsletterContactPhone();
  return `Tack! Du prenumererar nu på Nowestes SMS-nyhetsbrev. Frågor? Ring/SMS:a ${contactPhone} eller mejla ${SUPPORT_NOTIFICATION_EMAIL}.`;
}

/**
 * Skickar automatiskt bekräftelse-SMS via Brevo Transactional SMS API v3.
 * På Brevo Free Plan (0 SMS-krediter) skippas utskicket säkert utan kostnader
 * och loggas med status 'pending_credits' så inget betalt aktiveras.
 */
async function sendSubscriberConfirmationSms(params: {
  subscriberId: string;
  phone: string;
  attemptNumber: number;
}): Promise<BrevoSendSmsResult> {
  const content = buildSubscriberConfirmationSmsContent();

  const result = await sendBrevoTransactionalSms({
    to: params.phone,
    content,
    tag: "newsletter-sms-confirmation",
  });

  await logNewsletterEmailAttempt({
    subscriberId: params.subscriberId,
    recipientEmail: params.phone,
    emailType: "confirmation",
    provider: result.provider,
    status: result.success ? "sent" : "failed",
    providerMessageId: result.messageId,
    httpStatus: result.httpStatus,
    errorMessage: result.error,
    attemptNumber: params.attemptNumber,
  });

  const now = new Date().toISOString();
  try {
    if (result.success) {
      await db.execute({
        sql: `
          UPDATE newsletter_subscribers
          SET confirmation_sent_at = ?,
              confirmation_status = 'sent',
              confirmation_attempts = ?,
              confirmation_last_error = NULL,
              confirmation_message_id = ?,
              updated_at = ?
          WHERE id = ?
        `,
        args: [
          now,
          params.attemptNumber,
          result.messageId ?? null,
          now,
          params.subscriberId,
        ],
      });
    } else {
      const nextStatus = result.skippedNoCredits ? "pending_credits" : "failed";
      await db.execute({
        sql: `
          UPDATE newsletter_subscribers
          SET confirmation_status = ?,
              confirmation_attempts = ?,
              confirmation_last_error = ?,
              updated_at = ?
          WHERE id = ?
        `,
        args: [
          nextStatus,
          params.attemptNumber,
          result.error ?? "Okänt SMS-utskicksfel",
          now,
          params.subscriberId,
        ],
      });
    }
  } catch (updateErr) {
    console.error(
      "[Newsletter] Kunde inte uppdatera SMS confirmation_status i databasen:",
      updateErr
    );
  }

  return result;
}

export interface SubscribeNewsletterInput {
  channel: NewsletterChannel;
  value: string;
  countryDialCode?: string | null;
  language?: string | null;
  source?: string;
}

export interface SubscribeNewsletterResult {
  success: boolean;
  status: number;
  code:
    | "SUBSCRIBED"
    | "REACTIVATED"
    | "DUPLICATE"
    | "INVALID_CHANNEL"
    | "INVALID_EMAIL"
    | "INVALID_PHONE"
    | "SERVER_ERROR";
  subscriberId?: string;
  channel?: NewsletterChannel;
  contactValue?: string;
  confirmationEmailSent?: boolean;
  confirmationSmsSent?: boolean;
  smsSkippedNoCredits?: boolean;
  confirmationProvider?: string;
  confirmationMessageId?: string;
  confirmationError?: string;
  supportNotified?: boolean;
  message: string;
}

/**
 * Fullständigt registreringsflöde för nyhetsbrevsprenumerationer i sidfoten:
 * 1. Validera och normalisera kontaktuppgift (e-post, telefonnummer/SMS eller WhatsApp)
 * 2. Kontrollera och förhindra dubbla registreringar
 * 3. Spara först i databasen (newsletter_subscribers)
 * 4. Skicka automatiskt bekräftelsemejl från noreply@noweste.com via Brevo (endast en gång)
 * 5. Skicka registreringsuppgifterna till support@noweste.com
 */
export async function subscribeToNewsletter(
  input: SubscribeNewsletterInput
): Promise<SubscribeNewsletterResult> {
  const validation = validateAndNormalizeContact({
    channel: input.channel,
    value: input.value,
    countryDialCode: input.countryDialCode,
  });

  if (!validation.valid) {
    const code = validation.errorCode ?? "INVALID_EMAIL";
    return {
      success: false,
      status: 400,
      code,
      message:
        code === "INVALID_EMAIL"
          ? "Ange en giltig e-postadress."
          : code === "INVALID_PHONE"
            ? "Ange ett giltigt telefonnummer."
            : "Ogiltig registreringskanal.",
    };
  }

  await ensureNewsletterTable();

  const channel = input.channel;
  const source = input.source?.trim() || "footer";
  const language = input.language?.trim() || "sv";
  const now = new Date().toISOString();

  // Kontrollera om kontaktuppgiften redan är registrerad på denna kanal
  const existingRes = await db.execute({
    sql: `
      SELECT id, status, unsubscribe_token, confirmation_sent_at, confirmation_attempts
      FROM newsletter_subscribers
      WHERE channel = ? AND normalized_value = ?
      LIMIT 1
    `,
    args: [channel, validation.normalizedValue],
  });

  let subscriberId: string;
  let unsubscribeToken: string;
  let reactivated = false;
  let alreadyConfirmed = false;
  let previousAttempts = 0;

  if (existingRes.rows.length > 0) {
    const existing = existingRes.rows[0];
    const existingStatus = String(existing.status ?? "active");
    alreadyConfirmed = Boolean(existing.confirmation_sent_at);
    previousAttempts = Number(existing.confirmation_attempts ?? 0);

    if (existingStatus === "active") {
      return {
        success: false,
        status: 409,
        code: "DUPLICATE",
        channel,
        contactValue: validation.displayValue,
        message:
          channel === "email"
            ? "Den här e-postadressen är redan registrerad för nyhetsbrevet."
            : channel === "whatsapp"
              ? "Det här WhatsApp-numret är redan registrerat för nyhetsbrevet."
              : "Det här telefonnumret är redan registrerat för SMS-nyhetsbrevet.",
      };
    }

    // Återaktivera tidigare avregistrerad prenumerant (återställ confirmation_sent_at så ny bekräftelse skickas en gång)
    subscriberId = String(existing.id);
    unsubscribeToken = String(existing.unsubscribe_token);
    reactivated = true;
    alreadyConfirmed = false;

    await db.execute({
      sql: `
        UPDATE newsletter_subscribers
        SET status = 'active',
            contact_value = ?,
            country_code = ?,
            language = ?,
            source = ?,
            confirmation_sent_at = NULL,
            confirmation_status = ?,
            confirmation_last_error = NULL,
            updated_at = ?
        WHERE id = ?
      `,
      args: [
        validation.displayValue,
        validation.countryCode,
        language,
        source,
        channel === "email" || channel === "sms" ? "pending" : "not_applicable",
        now,
        subscriberId,
      ],
    });
  } else {
    subscriberId = `nl-${crypto.randomUUID().slice(0, 12)}`;
    unsubscribeToken = crypto.randomBytes(24).toString("hex");

    try {
      await db.execute({
        sql: `
          INSERT INTO newsletter_subscribers
            (id, channel, contact_value, normalized_value, country_code, language, source, status, unsubscribe_token, confirmation_status, confirmation_attempts, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, 0, ?, ?)
        `,
        args: [
          subscriberId,
          channel,
          validation.displayValue,
          validation.normalizedValue,
          validation.countryCode,
          language,
          source,
          unsubscribeToken,
          channel === "email" || channel === "sms" ? "pending" : "not_applicable",
          now,
          now,
        ],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("unique")) {
        return {
          success: false,
          status: 409,
          code: "DUPLICATE",
          channel,
          contactValue: validation.displayValue,
          message:
            channel === "email"
              ? "Den här e-postadressen är redan registrerad för nyhetsbrevet."
              : "Det här telefonnumret är redan registrerat för nyhetsbrevet.",
        };
      }
      throw err;
    }
  }

  // Skicka bekräftelse via Brevo (e-post eller SMS, aldrig dubbelt) samt supportnotis parallellt
  const shouldSendEmailConfirmation = channel === "email" && !alreadyConfirmed;
  const shouldSendSmsConfirmation = channel === "sms" && !alreadyConfirmed;

  const [supportRes, confirmationRes, smsConfirmationRes] = await Promise.all([
    sendSupportNotificationEmail({
      subscriberId,
      channel,
      contactValue: validation.displayValue,
      countryCode: validation.countryCode,
      language,
      source,
      createdAt: now,
      reactivated,
    }),
    shouldSendEmailConfirmation
      ? sendSubscriberConfirmationEmail({
          subscriberId,
          email: validation.normalizedValue,
          unsubscribeToken,
          attemptNumber: previousAttempts + 1,
        })
      : Promise.resolve<BrevoSendResult>({
          success: false,
          provider: "none",
        }),
    shouldSendSmsConfirmation
      ? sendSubscriberConfirmationSms({
          subscriberId,
          phone: validation.normalizedValue,
          attemptNumber: previousAttempts + 1,
        })
      : Promise.resolve<BrevoSendSmsResult>({
          success: false,
          provider: "none",
        }),
  ]);

  if (supportRes.success) {
    try {
      await db.execute({
        sql: `
          UPDATE newsletter_subscribers
          SET support_notified_at = ?,
              updated_at = ?
          WHERE id = ?
        `,
        args: [new Date().toISOString(), new Date().toISOString(), subscriberId],
      });
    } catch (updateErr) {
      console.error(
        "[Newsletter] Kunde inte uppdatera support_notified_at:",
        updateErr
      );
    }
  }

  const activeConfirmation = shouldSendSmsConfirmation
    ? smsConfirmationRes
    : confirmationRes;
  const shouldSendAnyConfirmation =
    shouldSendEmailConfirmation || shouldSendSmsConfirmation;

  return {
    success: true,
    status: reactivated ? 200 : 201,
    code: reactivated ? "REACTIVATED" : "SUBSCRIBED",
    subscriberId,
    channel,
    contactValue: validation.displayValue,
    confirmationEmailSent: shouldSendEmailConfirmation
      ? confirmationRes.success
      : false,
    confirmationSmsSent: shouldSendSmsConfirmation
      ? smsConfirmationRes.success
      : false,
    smsSkippedNoCredits: shouldSendSmsConfirmation
      ? Boolean(smsConfirmationRes.skippedNoCredits)
      : undefined,
    confirmationProvider: shouldSendAnyConfirmation
      ? activeConfirmation.provider
      : undefined,
    confirmationMessageId: activeConfirmation.messageId,
    confirmationError:
      shouldSendAnyConfirmation && !activeConfirmation.success
        ? activeConfirmation.error
        : undefined,
    supportNotified: supportRes.success,
    message:
      channel === "email"
        ? confirmationRes.success
          ? "Tack! Din prenumeration är bekräftad och ett bekräftelsemejl har skickats."
          : "Tack! Din prenumeration är sparad. Bekräftelsemejlet kunde inte skickas just nu men har köats för omförsök."
        : channel === "sms"
          ? smsConfirmationRes.success
            ? "Tack! Din SMS-prenumeration är bekräftad och ett bekräftelse-SMS har skickats."
            : "Tack! Ditt telefonnummer är registrerat för Nowestes SMS-nyhetsbrev."
          : "Tack! Din anmälan är mottagen.",
  };
}

/**
 * Försöker skicka om misslyckade eller väntande bekräftelsemejl via Brevo.
 * Skickar aldrig om mejl till prenumeranter som redan har fått confirmation_sent_at satt.
 */
export async function retryFailedConfirmationEmails(options?: {
  subscriberId?: string;
  limit?: number;
}): Promise<{
  checked: number;
  sent: number;
  failed: number;
  details: Array<{
    subscriberId: string;
    email: string;
    success: boolean;
    provider: string;
    messageId?: string;
    error?: string;
  }>;
}> {
  await ensureNewsletterTable();

  const limit = Math.min(Math.max(options?.limit ?? 20, 1), 100);

  const res = options?.subscriberId
    ? await db.execute({
        sql: `
          SELECT id, normalized_value, unsubscribe_token, confirmation_attempts
          FROM newsletter_subscribers
          WHERE id = ?
            AND channel = 'email'
            AND status = 'active'
            AND confirmation_sent_at IS NULL
            AND confirmation_attempts < ?
          LIMIT 1
        `,
        args: [options.subscriberId, MAX_CONFIRMATION_ATTEMPTS],
      })
    : await db.execute({
        sql: `
          SELECT id, normalized_value, unsubscribe_token, confirmation_attempts
          FROM newsletter_subscribers
          WHERE channel = 'email'
            AND status = 'active'
            AND confirmation_sent_at IS NULL
            AND confirmation_attempts < ?
          ORDER BY created_at ASC
          LIMIT ?
        `,
        args: [MAX_CONFIRMATION_ATTEMPTS, limit],
      });

  let sent = 0;
  let failed = 0;
  const details: Array<{
    subscriberId: string;
    email: string;
    success: boolean;
    provider: string;
    messageId?: string;
    error?: string;
  }> = [];

  for (const row of res.rows) {
    const subscriberId = String(row.id);
    const email = String(row.normalized_value);
    const unsubscribeToken = String(row.unsubscribe_token);
    const attempts = Number(row.confirmation_attempts ?? 0);

    const sendRes = await sendSubscriberConfirmationEmail({
      subscriberId,
      email,
      unsubscribeToken,
      attemptNumber: attempts + 1,
    });

    if (sendRes.success) {
      sent++;
    } else {
      failed++;
    }

    details.push({
      subscriberId,
      email,
      success: sendRes.success,
      provider: sendRes.provider,
      messageId: sendRes.messageId,
      error: sendRes.error,
    });
  }

  return {
    checked: res.rows.length,
    sent,
    failed,
    details,
  };
}

/**
 * Returnerar diagnostik för Brevo-konfiguration, avsändarverifiering samt senaste utskicksloggar.
 */
export async function getNewsletterEmailDiagnostics() {
  await ensureNewsletterTable();

  const config = getBrevoConfigStatus();
  const [senderVerification, smsCredits, countsRes, recentLogsRes] =
    await Promise.all([
      checkBrevoSenderVerification(),
      checkBrevoSmsCredits(),
      db.execute(`
      SELECT
        COUNT(*) AS total_subscribers,
        SUM(CASE WHEN channel = 'email' AND status = 'active' THEN 1 ELSE 0 END) AS active_email_subscribers,
        SUM(CASE WHEN channel = 'email' AND status = 'active' AND confirmation_sent_at IS NOT NULL THEN 1 ELSE 0 END) AS confirmed_emails,
        SUM(CASE WHEN channel = 'email' AND status = 'active' AND confirmation_sent_at IS NULL THEN 1 ELSE 0 END) AS pending_or_failed_confirmations
      FROM newsletter_subscribers
    `),
    db.execute(`
      SELECT id, subscriber_id, recipient_email, email_type, provider, status, provider_message_id, http_status, error_message, attempt_number, created_at
      FROM newsletter_email_logs
      ORDER BY created_at DESC
      LIMIT 25
    `),
  ]);

  const row = countsRes.rows[0] ?? {};

  return {
    brevo: {
      ...config,
      senderVerification,
      smsCredits,
    },
    stats: {
      totalSubscribers: Number(row.total_subscribers ?? 0),
      activeEmailSubscribers: Number(row.active_email_subscribers ?? 0),
      confirmedEmails: Number(row.confirmed_emails ?? 0),
      pendingOrFailedConfirmations: Number(
        row.pending_or_failed_confirmations ?? 0
      ),
    },
    recentLogs: recentLogsRes.rows.map((r) => ({
      id: String(r.id ?? ""),
      subscriberId: String(r.subscriber_id ?? ""),
      recipientEmail: String(r.recipient_email ?? ""),
      emailType: String(r.email_type ?? ""),
      provider: String(r.provider ?? ""),
      status: String(r.status ?? ""),
      providerMessageId:
        typeof r.provider_message_id === "string"
          ? r.provider_message_id
          : null,
      httpStatus:
        r.http_status !== null && r.http_status !== undefined
          ? Number(r.http_status)
          : null,
      errorMessage:
        typeof r.error_message === "string" ? r.error_message : null,
      attemptNumber: Number(r.attempt_number ?? 1),
      createdAt: String(r.created_at ?? ""),
    })),
  };
}

/**
 * 1-klicks avregistrering från nyhetsbrevet via unik token.
 */
export async function unsubscribeNewsletterByToken(
  token: string
): Promise<{ success: boolean; contactValue?: string }> {
  await ensureNewsletterTable();
  const clean = token.trim();
  if (!clean) return { success: false };

  const found = await db.execute({
    sql: `SELECT id, channel, contact_value FROM newsletter_subscribers WHERE unsubscribe_token = ? LIMIT 1`,
    args: [clean],
  });

  if (found.rows.length === 0) {
    return { success: false };
  }

  const now = new Date().toISOString();
  await db.execute({
    sql: `
      UPDATE newsletter_subscribers
      SET status = 'unsubscribed',
          updated_at = ?
      WHERE unsubscribe_token = ?
    `,
    args: [now, clean],
  });

  const channel = String(found.rows[0].channel ?? "");
  const contactValue = String(found.rows[0].contact_value ?? "");
  if (channel === "email" && contactValue) {
    await blacklistBrevoContact(contactValue).catch(() => {});
  }

  return {
    success: true,
    contactValue,
  };
}
