import { Resend } from "resend";
import {
  getBrevoConfigStatus,
  sendBrevoTransactionalEmail,
} from "@/lib/brevoNewsletter";
import {
  escapeEmailHtml,
  getNowesteLogoBase64,
  NOWESTE_LOGO_CID,
  NOWESTE_LOGO_FILENAME,
  renderNowesteEmailLayout,
} from "@/lib/emailLayout";

import {
  getFormattedSenderAddress,
  getSenderEmail,
} from "@/lib/marketingConfig";

export const DEFAULT_EMAIL_FROM = "Noweste <noreply@noweste.com>";
export const DEFAULT_SENDER_EMAIL = "noreply@noweste.com";

function getResendApiKey(): string | null {
  const key = process.env.RESEND_API_KEY?.trim()
    .replace(/^["']|["']$/g, "")
    .trim();
  if (!key || /^(your_|re_xxx|placeholder|changeme)/i.test(key)) return null;
  return key;
}

// Initiera Resend med API-nyckel från miljövariabler
const resendKey = getResendApiKey();
const resend = resendKey ? new Resend(resendKey) : null;

/**
 * Returnerar avsändaradressen för samtliga e-postutskick från miljövariabler
 * (standard: Noweste <noreply@noweste.com>).
 */
export function getEmailFrom(): string {
  return getFormattedSenderAddress();
}

export function getEmailSenderAddress(): string {
  return getSenderEmail();
}

export const DEFAULT_PUBLIC_APP_URL = "https://nu75-shopnow.vercel.app";

function isLocalhostUrl(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i.test(
    url.trim()
  );
}

/**
 * Returnerar publik HTTPS-bas-URL för e-postlänkar och bilder.
 * Filtrerar alltid bort localhost/127.0.0.1 så att e-postklienter (t.ex. Gmail)
 * alltid kan ladda kupongbilder och länkar även när mejl skickas från lokal miljö.
 */
export function getAppUrl(): string {
  const emailPublic = process.env.EMAIL_PUBLIC_URL?.trim();
  if (emailPublic && !isLocalhostUrl(emailPublic)) {
    return emailPublic.replace(/\/+$/, "");
  }
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && !isLocalhostUrl(configured)) {
    return configured.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(
      /\/+$/,
      ""
    );
  }
  return DEFAULT_PUBLIC_APP_URL;
}

export function isEmailProviderConfigured(): boolean {
  return (
    getBrevoConfigStatus().activeTransport !== "none" ||
    Boolean(resend && getResendApiKey())
  );
}

export interface SendRawEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  headers?: Record<string, string>;
  tags?: string[];
  /**
   * Valfritt UTC ISO-8601-datum för schemalagt utskick (t.ex. 1 minut efter registrering).
   */
  scheduledAt?: string;
}

/**
 * Gemensam e-postutskickare från noreply@noweste.com.
 * Använder Brevo i första hand när BREVO_API_KEY/SMTP är konfigurerat, annars Resend.
 */
export async function sendRawEmail(
  options: SendRawEmailOptions
): Promise<{ success: boolean; id?: string; error?: string; scheduledAt?: string }> {
  if (getBrevoConfigStatus().activeTransport !== "none") {
    const brevoRes = await sendBrevoTransactionalEmail({
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      headers: options.headers,
      tags: options.tags,
      scheduledAt: options.scheduledAt,
    });
    if (brevoRes.success) {
      return {
        success: true,
        id: brevoRes.messageId,
        scheduledAt: brevoRes.scheduledAt,
      };
    }
    if (!resend || !process.env.RESEND_API_KEY) {
      return { success: false, error: brevoRes.error };
    }
    console.warn("[Email] Brevo misslyckades, provar Resend fallback:", brevoRes.error);
  }

  if (!resend || !process.env.RESEND_API_KEY) {
    console.warn("E-post skickades inte: varken Brevo eller RESEND_API_KEY är konfigurerat");
    return { success: false, error: "E-postkonfiguration saknas" };
  }

  try {
    const attachments: Array<{
      filename: string;
      content: Buffer;
      contentId?: string;
    }> = [];
    if (options.html.includes(NOWESTE_LOGO_CID)) {
      const logoBase64 = getNowesteLogoBase64();
      if (logoBase64) {
        attachments.push({
          filename: NOWESTE_LOGO_FILENAME,
          content: Buffer.from(logoBase64, "base64"),
          contentId: NOWESTE_LOGO_FILENAME,
        });
      }
    }

    const result = await resend.emails.send({
      from: getEmailFrom(),
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      headers: options.headers,
      attachments: attachments.length > 0 ? attachments : undefined,
      ...(options.scheduledAt ? { scheduledAt: options.scheduledAt } : {}),
    });

    if (result.error) {
      console.error("Resend returnerade fel:", result.error);
      return {
        success: false,
        error: result.error.message || "Resend-fel vid e-postutskick",
      };
    }

    return { success: true, id: result.data?.id };
  } catch (error) {
    console.error("Fel vid e-postutskick:", error);
    const errorMessage = error instanceof Error ? error.message : "Okänt fel";
    return { success: false, error: errorMessage };
  }
}

interface OrderConfirmationEmailData {
  to: string;
  orderNumber: string;
  customerName: string;
  total: number;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  deliveryNumber?: string;
}

/**
 * Skickar orderbekräftelse via e-post från noreply@noweste.com
 */
export async function sendOrderConfirmationEmail(
  data: OrderConfirmationEmailData
): Promise<{ success: boolean; error?: string }> {
  const appUrl = getAppUrl();
  const itemsList = data.items
    .map(
      (item) =>
        `• ${item.name} × ${item.quantity} - ${item.price.toLocaleString("sv-SE")} kr`
    )
    .join("\n");

  const itemsRowsHtml = data.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #ececec;font-size:13px;color:#222222;">${escapeEmailHtml(item.name)}</td>
        <td align="center" style="padding:10px 10px;border-bottom:1px solid #ececec;font-size:13px;color:#555555;">× ${item.quantity}</td>
        <td align="right" style="padding:10px 14px;border-bottom:1px solid #ececec;font-size:13px;font-weight:700;color:#111111;">${item.price.toLocaleString("sv-SE")} kr</td>
      </tr>`
    )
    .join("");

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;line-height:22px;color:#333333;">
      Hej <strong>${escapeEmailHtml(data.customerName)}</strong>!
    </p>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:#555555;">
      Din betalning har genomförts och vi har mottagit din beställning. Vi börjar behandla den omedelbart.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8f8f8;border:1px solid #ececec;border-left:4px solid #111111;margin:0 0 22px 0;">
      <tr>
        <td style="padding:16px 18px;font-size:13px;line-height:22px;color:#333333;">
          <div><strong style="color:#111111;">Ordernummer:</strong> ${escapeEmailHtml(data.orderNumber)}</div>
          ${data.deliveryNumber ? `<div><strong style="color:#111111;">Leveransnummer:</strong> ${escapeEmailHtml(data.deliveryNumber)}</div>` : ""}
          <div><strong style="color:#111111;">E-postadress:</strong> ${escapeEmailHtml(data.to)}</div>
        </td>
      </tr>
    </table>

    <h3 style="margin:0 0 10px 0;font-size:13px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#111111;">
      Dina produkter
    </h3>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;border:1px solid #ececec;margin:0 0 18px 0;">
      <thead>
        <tr style="background:#fafafa;">
          <th align="left" style="padding:10px 14px;border-bottom:1px solid #ececec;font-size:11px;text-transform:uppercase;letter-spacing:0.6px;color:#666666;">Produkt</th>
          <th align="center" style="padding:10px 10px;border-bottom:1px solid #ececec;font-size:11px;text-transform:uppercase;letter-spacing:0.6px;color:#666666;">Antal</th>
          <th align="right" style="padding:10px 14px;border-bottom:1px solid #ececec;font-size:11px;text-transform:uppercase;letter-spacing:0.6px;color:#666666;">Pris</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRowsHtml}
      </tbody>
    </table>

    <div style="text-align:right;font-size:17px;font-weight:900;color:#fa6338;margin:0 0 18px 0;">
      Totalt: ${data.total.toLocaleString("sv-SE")} kr <span style="font-size:12px;font-weight:400;color:#666666;">(inkl. frakt)</span>
    </div>

    <p style="margin:0;font-size:13px;line-height:21px;color:#555555;">
      Du kan följa din beställning och leveransstatus i realtid på vår hemsida.
    </p>
  `;

  const emailHtml = renderNowesteEmailLayout({
    preheader: `Orderbekräftelse ${data.orderNumber} — tack för din beställning hos Noweste!`,
    title: `Orderbekräftelse ${data.orderNumber} – Noweste`,
    appUrl,
    senderEmail: DEFAULT_SENDER_EMAIL,
    heroTag: "ORDERBEKRÄFTELSE",
    heroTitle: "TACK FÖR DIN BESTÄLLNING",
    heroSubtitle: `Ordernummer ${data.orderNumber} är mottagen och behandlas nu av vårt team.`,
    heroCta: { label: "SPÅRA MIN BESTÄLLNING", url: `${appUrl}/orders` },
    bodyHtml,
    primaryCta: { label: "SE MINA BESTÄLLNINGAR", url: `${appUrl}/orders` },
    footerNoteHtml: `Detta är en automatisk orderbekräftelse skickad från <strong>${DEFAULT_SENDER_EMAIL}</strong> till <strong>${escapeEmailHtml(data.to)}</strong>.`,
  });

  const emailText = `
Tack för din beställning, ${data.customerName}!

Din betalning har genomförts och vi har mottagit din beställning.

Ordernummer: ${data.orderNumber}
${data.deliveryNumber ? `Leveransnummer: ${data.deliveryNumber}` : ""}
E-post: ${data.to}

Dina produkter:
${itemsList}

Totalt: ${data.total.toLocaleString("sv-SE")} kr (inkl. frakt)

Du kan följa din beställning på: ${appUrl}/orders

Med vänliga hälsningar,
Noweste
    `;

  const res = await sendRawEmail({
    to: data.to,
    subject: `Orderbekräftelse - ${data.orderNumber}`,
    html: emailHtml,
    text: emailText,
  });

  if (res.success) {
    console.log("Orderbekräftelse skickad till", data.to, "- ID:", res.id);
  }
  return { success: res.success, error: res.error };
}

/**
 * Skickar leveransuppdatering via e-post från noreply@noweste.com
 */
export async function sendDeliveryUpdateEmail(
  to: string,
  data: {
    orderNumber: string;
    deliveryNumber: string;
    customerName: string;
    status: string;
    statusDescription: string;
    trackingUrl?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  const appUrl = getAppUrl();
  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;line-height:22px;color:#333333;">
      Hej <strong>${escapeEmailHtml(data.customerName)}</strong>,
    </p>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:#555555;">
      Din beställning <strong>${escapeEmailHtml(data.orderNumber)}</strong> har fått en ny leveransstatus.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#edf9f2;border:1px solid #d5eedf;border-left:4px solid #007d49;margin:0 0 22px 0;">
      <tr>
        <td style="padding:16px 18px;">
          <div style="font-size:15px;font-weight:800;color:#007d49;margin:0 0 6px 0;">${escapeEmailHtml(data.status)}</div>
          <div style="font-size:13px;line-height:20px;color:#333333;">${escapeEmailHtml(data.statusDescription)}</div>
          <div style="margin-top:10px;font-size:12px;color:#555555;">
            <strong>Ordernummer:</strong> ${escapeEmailHtml(data.orderNumber)} &nbsp;·&nbsp; <strong>Leveransnummer:</strong> ${escapeEmailHtml(data.deliveryNumber)}
          </div>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;line-height:21px;color:#555555;">
      Du kan alltid följa din leverans i realtid på vår hemsida.
    </p>
  `;

  const emailHtml = renderNowesteEmailLayout({
    preheader: `Leveransuppdatering för order ${data.orderNumber}: ${data.status}`,
    title: `Leveransuppdatering ${data.orderNumber} – Noweste`,
    appUrl,
    senderEmail: DEFAULT_SENDER_EMAIL,
    heroTag: "LEVERANSUPPDATERING",
    heroTitle: data.status.toUpperCase(),
    heroSubtitle: `Din beställning ${data.orderNumber} har uppdaterats.`,
    heroCta: data.trackingUrl
      ? { label: "SPÅRA FÖRSÄNDELSE", url: data.trackingUrl }
      : { label: "SE MINA BESTÄLLNINGAR", url: `${appUrl}/orders` },
    bodyHtml,
    primaryCta: { label: "SE MINA BESTÄLLNINGAR", url: `${appUrl}/orders` },
    footerNoteHtml: `Detta automatiska leveransmeddelande skickades från <strong>${DEFAULT_SENDER_EMAIL}</strong> till <strong>${escapeEmailHtml(to)}</strong>.`,
  });

  const res = await sendRawEmail({
    to,
    subject: `Leveransuppdatering - ${data.orderNumber}`,
    html: emailHtml,
  });

  if (res.success) {
    console.log("Leveransuppdatering skickad till", to, "- ID:", res.id);
  }
  return { success: res.success, error: res.error };
}
