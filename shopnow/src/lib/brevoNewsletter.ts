import nodemailer from "nodemailer";
import {
  getNowesteLogoBase64,
  NOWESTE_LOGO_CID,
  NOWESTE_LOGO_FILENAME,
} from "@/lib/emailLayout";

import {
  getBrevoMarketingListId,
  getSenderEmail,
  getSenderName,
} from "@/lib/marketingConfig";

export const NEWSLETTER_SENDER_NAME = "Noweste";
export const NEWSLETTER_SENDER_EMAIL = "noreply@noweste.com";
export const NEWSLETTER_SMS_SENDER_DEFAULT = "Noweste";
export const NEWSLETTER_CONTACT_PHONE_DEFAULT = "0727603299";

const BREVO_API_BASE = "https://api.brevo.com/v3";
const DEFAULT_BREVO_SMTP_HOST = "smtp-relay.brevo.com";
const DEFAULT_BREVO_SMTP_PORT = 587;

export type BrevoTransportMethod = "brevo_api" | "brevo_smtp" | "brevo_sms" | "none";

export interface BrevoSendEmailOptions {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: { email: string; name?: string };
  headers?: Record<string, string>;
  tags?: string[];
  attachments?: Array<{ name: string; content: string }>;
  /**
   * Valfritt UTC ISO-8601-datum för schemalagt utskick via Brevo API v3
   * (t.ex. 1 minut efter registreringsbekräftelse). Utelämnas för direktutskick.
   */
  scheduledAt?: string;
}

export interface BrevoSendResult {
  success: boolean;
  provider: BrevoTransportMethod;
  messageId?: string;
  httpStatus?: number;
  error?: string;
  retryable?: boolean;
  scheduledAt?: string;
}

export interface BrevoConfigStatus {
  apiConfigured: boolean;
  smtpConfigured: boolean;
  activeTransport: BrevoTransportMethod;
  senderEmail: string;
  smtpHost: string;
  smtpPort: number;
}

function cleanEnvValue(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = cleanEnvValue(value);
  if (!trimmed) return true;
  return /^(your_|xkeysib-xxx|re_xxx|placeholder|changeme)/i.test(trimmed);
}

function getBrevoApiKey(): string | null {
  const key = cleanEnvValue(process.env.BREVO_API_KEY);
  if (!key || isPlaceholder(key)) return null;
  return key;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 12_000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function getBrevoSmtpConfig(): {
  host: string;
  port: number;
  user: string;
  pass: string;
} | null {
  const host =
    cleanEnvValue(process.env.BREVO_SMTP_HOST) ||
    cleanEnvValue(process.env.SMTP_HOST) ||
    DEFAULT_BREVO_SMTP_HOST;
  const portRaw =
    cleanEnvValue(process.env.BREVO_SMTP_PORT) ||
    cleanEnvValue(process.env.SMTP_PORT) ||
    String(DEFAULT_BREVO_SMTP_PORT);
  const port = Number.parseInt(portRaw, 10) || DEFAULT_BREVO_SMTP_PORT;
  const user =
    cleanEnvValue(process.env.BREVO_SMTP_USER) ||
    cleanEnvValue(process.env.SMTP_USER);
  const pass =
    cleanEnvValue(process.env.BREVO_SMTP_PASS) ||
    cleanEnvValue(process.env.BREVO_SMTP_KEY) ||
    cleanEnvValue(process.env.SMTP_PASS);

  if (!user || !pass || isPlaceholder(user) || isPlaceholder(pass)) {
    return null;
  }

  return { host, port, user, pass };
}

export function getBrevoConfigStatus(): BrevoConfigStatus {
  const apiConfigured = Boolean(getBrevoApiKey());
  const smtp = getBrevoSmtpConfig();
  const smtpConfigured = Boolean(smtp);

  return {
    apiConfigured,
    smtpConfigured,
    activeTransport: apiConfigured
      ? "brevo_api"
      : smtpConfigured
        ? "brevo_smtp"
        : "none",
    senderEmail: getSenderEmail(),
    smtpHost: smtp?.host || DEFAULT_BREVO_SMTP_HOST,
    smtpPort: smtp?.port || DEFAULT_BREVO_SMTP_PORT,
  };
}

/**
 * Kontrollerar via Brevos API att noreply@noweste.com finns registrerad och aktiv som avsändare.
 */
export async function checkBrevoSenderVerification(): Promise<{
  checked: boolean;
  verified: boolean;
  senderEmail: string;
  active?: boolean;
  error?: string;
}> {
  const senderEmail = getSenderEmail();
  const apiKey = getBrevoApiKey();
  if (!apiKey) {
    return {
      checked: false,
      verified: false,
      senderEmail,
      error: "BREVO_API_KEY saknas i miljövariablerna.",
    };
  }

  try {
    const response = await fetchWithTimeout(
      `${BREVO_API_BASE}/senders`,
      {
        method: "GET",
        headers: {
          accept: "application/json",
          "api-key": apiKey,
        },
        cache: "no-store",
      },
      8_000
    );

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      return {
        checked: true,
        verified: false,
        senderEmail,
        error: `Brevo API svarade med HTTP ${response.status}: ${bodyText.slice(0, 200)}`,
      };
    }

    const data = (await response.json()) as {
      senders?: Array<{ email?: string; active?: boolean; name?: string }>;
    };

    const match = data.senders?.find(
      (s) => s.email?.toLowerCase() === senderEmail.toLowerCase()
    );

    if (!match) {
      return {
        checked: true,
        verified: false,
        senderEmail,
        active: false,
        error: `Avsändaren ${senderEmail} hittades inte bland verifierade avsändare i Brevo.`,
      };
    }

    return {
      checked: true,
      verified: Boolean(match.active),
      senderEmail,
      active: Boolean(match.active),
      error: match.active
        ? undefined
        : `Avsändaren ${senderEmail} är registrerad i Brevo men ännu inte aktiverad/verifierad.`,
    };
  } catch (error) {
    return {
      checked: true,
      verified: false,
      senderEmail,
      error: error instanceof Error ? error.message : "Okänt nätverksfel mot Brevo",
    };
  }
}

/**
 * Normaliserar en framtida ISO-8601 UTC-tidpunkt för Brevo `scheduledAt`.
 * Returnerar undefined om tidpunkten är ogiltig eller redan har passerat.
 */
export function normalizeBrevoScheduledAt(
  scheduledAt?: string,
  nowMs = Date.now()
): string | undefined {
  if (!scheduledAt) return undefined;
  const trimmed = scheduledAt.trim();
  if (!trimmed) return undefined;
  const parsedMs = Date.parse(trimmed);
  if (!Number.isFinite(parsedMs) || parsedMs <= nowMs + 5_000) {
    return undefined;
  }
  return new Date(parsedMs).toISOString();
}

async function sendViaBrevoApi(
  apiKey: string,
  options: BrevoSendEmailOptions
): Promise<BrevoSendResult> {
  const normalizedScheduledAt = normalizeBrevoScheduledAt(options.scheduledAt);

  const buildPayload = (scheduledAtIso?: string): Record<string, unknown> => {
    const payload: Record<string, unknown> = {
      sender: {
        name: getSenderName(),
        email: getSenderEmail(),
      },
      to: [
        {
          email: options.to,
          ...(options.toName ? { name: options.toName } : {}),
        },
      ],
      subject: options.subject,
      htmlContent: options.html,
    };

    if (options.text) {
      payload.textContent = options.text;
    }
    if (options.replyTo) {
      payload.replyTo = options.replyTo;
    }
    if (options.headers && Object.keys(options.headers).length > 0) {
      payload.headers = options.headers;
    }
    if (options.tags && options.tags.length > 0) {
      payload.tags = options.tags;
    }
    if (scheduledAtIso) {
      payload.scheduledAt = scheduledAtIso;
    }

    const attachments: Array<{ name: string; content: string }> = [
      ...(options.attachments ?? []),
    ];
    if (
      options.html.includes(NOWESTE_LOGO_CID) &&
      !attachments.some((a) => a.name === NOWESTE_LOGO_FILENAME)
    ) {
      const logoBase64 = getNowesteLogoBase64();
      if (logoBase64) {
        attachments.push({ name: NOWESTE_LOGO_FILENAME, content: logoBase64 });
      }
    }
    if (attachments.length > 0) {
      payload.attachment = attachments;
    }

    return payload;
  };

  const postToBrevo = async (
    scheduledAtIso?: string
  ): Promise<BrevoSendResult> => {
    try {
      const response = await fetchWithTimeout(
        `${BREVO_API_BASE}/smtp/email`,
        {
          method: "POST",
          headers: {
            accept: "application/json",
            "content-type": "application/json",
            "api-key": apiKey,
          },
          body: JSON.stringify(buildPayload(scheduledAtIso)),
        },
        12_000
      );

      const rawText = await response.text().catch(() => "");
      let parsed: Record<string, unknown> = {};
      try {
        parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        parsed = {};
      }

      if (!response.ok) {
        const apiMsg =
          typeof parsed.message === "string"
            ? parsed.message
            : rawText.slice(0, 300) || `HTTP ${response.status}`;
        const apiCode =
          typeof parsed.code === "string" ? ` (${parsed.code})` : "";
        const retryable = response.status >= 500 || response.status === 429;
        return {
          success: false,
          provider: "brevo_api",
          httpStatus: response.status,
          error: `Brevo API fel ${response.status}${apiCode}: ${apiMsg}`,
          retryable,
        };
      }

      const messageId =
        typeof parsed.messageId === "string" ? parsed.messageId : undefined;

      return {
        success: true,
        provider: "brevo_api",
        httpStatus: response.status,
        messageId,
        retryable: false,
        scheduledAt: scheduledAtIso,
      };
    } catch (error) {
      return {
        success: false,
        provider: "brevo_api",
        error:
          error instanceof Error
            ? `Nätverksfel mot Brevo API: ${error.message}`
            : "Okänt nätverksfel mot Brevo API",
        retryable: true,
      };
    }
  };

  const firstAttempt = await postToBrevo(normalizedScheduledAt);
  if (firstAttempt.success || !normalizedScheduledAt) {
    return firstAttempt;
  }

  // Om Brevo avvisar scheduledAt (t.ex. p.g.a. klockavvikelse eller kort marginal),
  // skicka omedelbart så att utskicket alltid levereras inom 1 minut.
  const isScheduleError =
    firstAttempt.httpStatus === 400 &&
    /schedule/i.test(firstAttempt.error ?? "");
  if (isScheduleError) {
    console.warn(
      "[Brevo] scheduledAt avvisades, skickar direkt som fallback inom 1 minut:",
      firstAttempt.error
    );
    return postToBrevo(undefined);
  }

  return firstAttempt;
}

async function sendViaBrevoSmtp(
  smtp: { host: string; port: number; user: string; pass: string },
  options: BrevoSendEmailOptions
): Promise<BrevoSendResult> {
  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    const smtpAttachments: Array<{
      filename: string;
      content: Buffer;
      cid?: string;
    }> = [];
    if (options.html.includes(NOWESTE_LOGO_CID)) {
      const logoBase64 = getNowesteLogoBase64();
      if (logoBase64) {
        smtpAttachments.push({
          filename: NOWESTE_LOGO_FILENAME,
          content: Buffer.from(logoBase64, "base64"),
          cid: NOWESTE_LOGO_FILENAME,
        });
      }
    }

    const info = await transporter.sendMail({
      from: `${getSenderName()} <${getSenderEmail()}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      replyTo: options.replyTo
        ? options.replyTo.name
          ? `${options.replyTo.name} <${options.replyTo.email}>`
          : options.replyTo.email
        : undefined,
      headers: options.headers,
      attachments: smtpAttachments.length > 0 ? smtpAttachments : undefined,
    });

    return {
      success: true,
      provider: "brevo_smtp",
      messageId: info.messageId,
      retryable: false,
    };
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Okänt Brevo SMTP-fel";
    return {
      success: false,
      provider: "brevo_smtp",
      error: `Brevo SMTP fel: ${msg}`,
      retryable: true,
    };
  }
}

/**
 * Skickar transaktionellt e-postmeddelande via Brevo (HTTP API v3 i första hand,
 * Brevo SMTP i andra hand) med automatiskt omförsök vid tillfälliga fel.
 * Avsändare är alltid noreply@noweste.com.
 */
export async function sendBrevoTransactionalEmail(
  options: BrevoSendEmailOptions
): Promise<BrevoSendResult> {
  const apiKey = getBrevoApiKey();
  const smtp = getBrevoSmtpConfig();

  if (!apiKey && !smtp) {
    return {
      success: false,
      provider: "none",
      error:
        "Brevo är inte konfigurerat. Ange BREVO_API_KEY (eller BREVO_SMTP_USER + BREVO_SMTP_PASS) i miljövariablerna.",
      retryable: true,
    };
  }

  // 1. Försök via Brevo Transactional Email API v3 (med 1 snabbt omförsök vid tillfälligt fel)
  if (apiKey) {
    let result = await sendViaBrevoApi(apiKey, options);
    if (result.success) return result;

    if (result.retryable) {
      await new Promise((r) => setTimeout(r, 600));
      result = await sendViaBrevoApi(apiKey, options);
      if (result.success) return result;
    }

    // Om Brevo API misslyckades och Brevo SMTP finns konfigurerat, prova SMTP som backup
    if (smtp) {
      console.warn(
        "[Brevo] API-utskick misslyckades, provar Brevo SMTP fallback:",
        result.error
      );
      const smtpResult = await sendViaBrevoSmtp(smtp, options);
      if (smtpResult.success) return smtpResult;
      return {
        ...smtpResult,
        error: `${result.error} | SMTP fallback: ${smtpResult.error}`,
      };
    }

    return result;
  }

  // 2. Brevo SMTP direkt om endast SMTP är konfigurerat
  let smtpResult = await sendViaBrevoSmtp(smtp!, options);
  if (!smtpResult.success && smtpResult.retryable) {
    await new Promise((r) => setTimeout(r, 600));
    smtpResult = await sendViaBrevoSmtp(smtp!, options);
  }
  return smtpResult;
}

export interface BrevoSmsCreditsStatus {
  checked: boolean;
  hasCredits: boolean;
  smsCredits: number;
  planTypes: string[];
  sender: string;
  contactPhone: string;
  error?: string;
}

export interface BrevoSendSmsOptions {
  to: string;
  content: string;
  tag?: string;
}

export interface BrevoSendSmsResult extends BrevoSendResult {
  skippedNoCredits?: boolean;
  smsCreditsRemaining?: number;
}

export function getNewsletterSmsSender(): string {
  const raw =
    process.env.BREVO_SMS_SENDER?.trim() || NEWSLETTER_SMS_SENDER_DEFAULT;
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "").slice(0, 11);
  return cleaned || NEWSLETTER_SMS_SENDER_DEFAULT;
}

export function getNewsletterContactPhone(): string {
  return (
    process.env.NEWSLETTER_CONTACT_PHONE?.trim() ||
    NEWSLETTER_CONTACT_PHONE_DEFAULT
  );
}

/**
 * Kontrollerar tillgängliga SMS-krediter på Brevo-kontot utan att aktivera
 * några betalda abonnemang, uppgraderingar eller extra kostnader.
 */
export async function checkBrevoSmsCredits(): Promise<BrevoSmsCreditsStatus> {
  const sender = getNewsletterSmsSender();
  const contactPhone = getNewsletterContactPhone();
  const apiKey = getBrevoApiKey();

  if (!apiKey) {
    return {
      checked: false,
      hasCredits: false,
      smsCredits: 0,
      planTypes: [],
      sender,
      contactPhone,
      error: "BREVO_API_KEY saknas i miljövariablerna.",
    };
  }

  try {
    const response = await fetch(`${BREVO_API_BASE}/account`, {
      method: "GET",
      headers: {
        accept: "application/json",
        "api-key": apiKey,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      return {
        checked: true,
        hasCredits: false,
        smsCredits: 0,
        planTypes: [],
        sender,
        contactPhone,
        error: `Brevo API svarade med HTTP ${response.status}: ${bodyText.slice(0, 200)}`,
      };
    }

    const data = (await response.json()) as {
      plan?: Array<{
        type?: string;
        credits?: number;
        creditsType?: string;
      }>;
    };

    const plans = Array.isArray(data.plan) ? data.plan : [];
    const planTypes = plans
      .map((p) => String(p.type ?? "").trim())
      .filter(Boolean);

    const smsCredits = plans.reduce((sum, p) => {
      const type = String(p.type ?? "").toLowerCase();
      const creditsType = String(p.creditsType ?? "").toLowerCase();
      if (type === "sms" || creditsType === "sms") {
        return sum + Math.max(0, Number(p.credits ?? 0));
      }
      return sum;
    }, 0);

    return {
      checked: true,
      hasCredits: smsCredits > 0,
      smsCredits,
      planTypes,
      sender,
      contactPhone,
    };
  } catch (error) {
    return {
      checked: true,
      hasCredits: false,
      smsCredits: 0,
      planTypes: [],
      sender,
      contactPhone,
      error:
        error instanceof Error
          ? error.message
          : "Okänt nätverksfel mot Brevo API",
    };
  }
}

/**
 * Skickar transaktionellt bekräftelse-SMS via Brevo API v3 endast om
 * förbetalda SMS-krediter finns på kontot. Aktiverar aldrig betalda
 * abonnemang eller automatiska uppgraderingar på Free Plan.
 */
export async function sendBrevoTransactionalSms(
  options: BrevoSendSmsOptions
): Promise<BrevoSendSmsResult> {
  const apiKey = getBrevoApiKey();
  if (!apiKey) {
    return {
      success: false,
      provider: "none",
      error: "BREVO_API_KEY saknas i miljövariablerna.",
      retryable: false,
    };
  }

  const creditStatus = await checkBrevoSmsCredits();
  if (!creditStatus.checked) {
    return {
      success: false,
      provider: "brevo_sms",
      error: creditStatus.error || "Kunde inte kontrollera Brevo SMS-krediter.",
      retryable: true,
    };
  }

  if (!creditStatus.hasCredits) {
    return {
      success: false,
      provider: "brevo_sms",
      skippedNoCredits: true,
      smsCreditsRemaining: 0,
      retryable: false,
      error:
        "Brevo Free Plan inkluderar 0 SMS-krediter. SMS-utskick skippades utan att aktivera betalda tjänster eller extra kostnader.",
    };
  }

  const sender = getNewsletterSmsSender();
  const payload: Record<string, unknown> = {
    type: "transactional",
    unicodeEnabled: true,
    sender,
    recipient: options.to,
    content: options.content,
  };

  if (options.tag) {
    payload.tag = options.tag;
  }

  try {
    const response = await fetch(`${BREVO_API_BASE}/transactionalSMS/sms`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify(payload),
    });

    const rawText = await response.text().catch(() => "");
    let parsed: Record<string, unknown> = {};
    try {
      parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }

    if (!response.ok) {
      const apiMsg =
        typeof parsed.message === "string"
          ? parsed.message
          : rawText.slice(0, 300) || `HTTP ${response.status}`;
      const apiCode =
        typeof parsed.code === "string" ? ` (${parsed.code})` : "";
      const retryable = response.status >= 500 || response.status === 429;
      return {
        success: false,
        provider: "brevo_sms",
        httpStatus: response.status,
        error: `Brevo SMS API fel ${response.status}${apiCode}: ${apiMsg}`,
        retryable,
      };
    }

    const messageId =
      parsed.messageId !== undefined ? String(parsed.messageId) : undefined;
    const remaining =
      typeof parsed.remainingCredits === "number"
        ? parsed.remainingCredits
        : undefined;

    return {
      success: true,
      provider: "brevo_sms",
      httpStatus: response.status,
      messageId,
      smsCreditsRemaining: remaining,
      retryable: false,
    };
  } catch (error) {
    return {
      success: false,
      provider: "brevo_sms",
      error:
        error instanceof Error
          ? `Nätverksfel mot Brevo SMS API: ${error.message}`
          : "Okänt nätverksfel mot Brevo SMS API",
      retryable: true,
    };
  }
}

export interface BrevoContactSyncInput {
  email: string;
  name?: string | null;
  segment?: string | null;
  marketingOptIn: boolean;
  consentedAt?: string | null;
  lastCouponCode?: string | null;
  listIds?: number[];
}

/**
 * Synkroniserar en kunds kontaktprofil, segment och samtyckesstatus till Brevo Contacts API
 * (`POST /v3/contacts` med `updateEnabled: true`). Påverkar aldrig flödet vid nätverksfel.
 *
 * Inputs: `BrevoContactSyncInput`.
 * Output: `{ synced: boolean; error?: string }`.
 * Failure modes: fångar fel och returnerar `{ synced: false, error }`.
 */
export async function syncBrevoContact(
  input: BrevoContactSyncInput
): Promise<{ synced: boolean; error?: string }> {
  const apiKey = getBrevoApiKey();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (!apiKey || !normalizedEmail) {
    return { synced: false, error: "Brevo API-nyckel eller e-post saknas" };
  }

  const attributes: Record<string, string | boolean> = {
    MARKETING_OPT_IN: Boolean(input.marketingOptIn),
  };
  if (input.name?.trim()) {
    const parts = input.name.trim().split(/\s+/);
    attributes.FIRSTNAME = parts[0];
    if (parts.length > 1) {
      attributes.LASTNAME = parts.slice(1).join(" ");
    }
  }
  if (input.segment) {
    attributes.SEGMENT = input.segment;
  }
  if (input.consentedAt) {
    attributes.CONSENTED_AT = input.consentedAt;
  }
  if (input.lastCouponCode) {
    attributes.LAST_COUPON_CODE = input.lastCouponCode;
  }

  const configuredListId = getBrevoMarketingListId();
  const listIds =
    input.listIds && input.listIds.length > 0
      ? input.listIds
      : configuredListId && input.marketingOptIn
        ? [configuredListId]
        : undefined;

  const payload: Record<string, unknown> = {
    email: normalizedEmail,
    attributes,
    emailBlacklisted: !input.marketingOptIn,
    updateEnabled: true,
    ...(listIds ? { listIds } : {}),
  };

  try {
    const response = await fetchWithTimeout(
      `${BREVO_API_BASE}/contacts`,
      {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "api-key": apiKey,
        },
        body: JSON.stringify(payload),
      },
      5_000
    );

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      return {
        synced: false,
        error: `Brevo Contacts API ${response.status}: ${bodyText.slice(0, 200)}`,
      };
    }

    return { synced: true };
  } catch (error) {
    return {
      synced: false,
      error:
        error instanceof Error
          ? error.message
          : "Nätverksfel vid synk mot Brevo Contacts",
    };
  }
}

/**
 * Svartlistar omedelbart en e-postadress för marknadsföringsutskick i Brevo
 * när kunden avregistrerar sig.
 *
 * Inputs: `email` string.
 * Output: `{ synced: boolean; error?: string }`.
 * Failure modes: fångar fel internt och kastar aldrig.
 */
export async function blacklistBrevoContact(
  email: string
): Promise<{ synced: boolean; error?: string }> {
  return syncBrevoContact({
    email,
    marketingOptIn: false,
    segment: "unsubscribed",
  });
}
