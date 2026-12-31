import { NextRequest, NextResponse } from "next/server";
import {
  getBrevoConfigStatus,
  NEWSLETTER_SENDER_EMAIL,
  sendBrevoTransactionalEmail,
} from "@/lib/brevoNewsletter";
import { getAppUrl, sendRawEmail } from "@/lib/email";
import { renderNowesteEmailLayout } from "@/lib/emailLayout";

export const dynamic = "force-dynamic";

const SUPPORT_EMAIL = "support@noweste.com";

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const PARTNER_TYPE_LABELS: Record<string, string> = {
  creator: "Influencer / Kreatör",
  affiliate: "Affiliate / Innehållssajt",
  business: "Företagssamarbete",
  other: "Annat samarbete",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Ogiltigt begäransformat." },
        { status: 400 }
      );
    }

    const payload =
      body && typeof body === "object"
        ? (body as Record<string, unknown>)
        : {};

    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";
    const channel =
      typeof payload.channel === "string" ? payload.channel.trim() : "";
    const partnerType =
      typeof payload.partnerType === "string"
        ? payload.partnerType.trim()
        : "";
    const message =
      typeof payload.message === "string" ? payload.message.trim() : "";

    if (!name || name.length > 200) {
      return NextResponse.json(
        { success: false, error: "Ange ditt namn eller företagsnamn." },
        { status: 400 }
      );
    }

    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { success: false, error: "Ange en giltig e-postadress." },
        { status: 400 }
      );
    }

    if (!channel || channel.length > 300) {
      return NextResponse.json(
        { success: false, error: "Ange din webbplats eller kanal." },
        { status: 400 }
      );
    }

    if (!partnerType || partnerType.length > 100) {
      return NextResponse.json(
        { success: false, error: "Välj en samarbetsform." },
        { status: 400 }
      );
    }

    if (!message || message.length > 5000) {
      return NextResponse.json(
        { success: false, error: "Beskriv din kanal och idé i meddelandefältet." },
        { status: 400 }
      );
    }

    const partnerTypeLabel = PARTNER_TYPE_LABELS[partnerType] ?? partnerType;
    const formattedTime = new Date().toLocaleString("sv-SE", {
      timeZone: "Europe/Stockholm",
    });

    const subject = `Ny intresseanmälan (${partnerTypeLabel}) – ${name}`;

    const html = renderNowesteEmailLayout({
      preheader: `Ny intresseanmälan från ${name} (${partnerTypeLabel})`,
      title: `Intresseanmälan – ${name}`,
      appUrl: getAppUrl(),
      senderEmail: NEWSLETTER_SENDER_EMAIL,
      supportEmail: SUPPORT_EMAIL,
      heroTag: "INTRESSEANMÄLAN – PARTNERPROGRAM",
      heroTitle: "NY INTRESSEANMÄLAN MOTTAGEN",
      heroSubtitle: "En besökare har skickat in en intresseanmälan via formuläret på webbplatsen.",
      showQuickNav: false,
      showTrustBar: false,
      bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;font-size:13px;border:1px solid #ececec;">
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;width:170px;">Namn / Företag</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;font-weight:600;color:#111111;">${escapeHtml(name)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">E-postadress</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;"><a href="mailto:${escapeHtml(email)}" style="color:#111111;">${escapeHtml(email)}</a></td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">Webbplats / Kanal</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;">${escapeHtml(channel)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;">Samarbetsform</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;">${escapeHtml(partnerTypeLabel)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;border-bottom:1px solid #ececec;font-weight:700;vertical-align:top;">Meddelande</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececec;white-space:pre-line;line-height:1.6;">${escapeHtml(message)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#fafafa;font-weight:700;">Tidpunkt</td>
          <td style="padding:10px 14px;">${escapeHtml(formattedTime)}</td>
        </tr>
      </table>`,
      footerNoteHtml: `Automatiskt meddelande skickat från <strong>${NEWSLETTER_SENDER_EMAIL}</strong> · Svara direkt på detta mejl för att kontakta avsändaren.`,
    });

    const text = [
      "NOWESTE – Ny intresseanmälan (Partnerprogram)",
      "",
      `Namn / Företag: ${name}`,
      `E-postadress: ${email}`,
      `Webbplats / Kanal: ${channel}`,
      `Samarbetsform: ${partnerTypeLabel}`,
      `Tidpunkt: ${formattedTime}`,
      "",
      "Meddelande:",
      message,
    ].join("\n");

    const brevoStatus = getBrevoConfigStatus();
    let success = false;
    let provider = "brevo_api";
    let messageId: string | undefined;
    let error: string | undefined;

    if (brevoStatus.activeTransport !== "none") {
      const res = await sendBrevoTransactionalEmail({
        to: SUPPORT_EMAIL,
        toName: "Noweste Support",
        subject,
        html,
        text,
        replyTo: { email, name },
        tags: ["affiliate-interest"],
      });
      success = res.success;
      provider = res.provider;
      messageId = res.messageId;
      error = res.error;
    } else {
      const res = await sendRawEmail({
        to: SUPPORT_EMAIL,
        subject,
        html,
        text,
      });
      success = res.success;
      provider = "resend";
      messageId = res.id;
      error = res.error;
    }

    if (!success) {
      console.error("[Affiliate Interest] Utskick till support@noweste.com misslyckades:", error);
      return NextResponse.json(
        {
          success: false,
          error:
            "Kunde inte skicka din intresseanmälan just nu. Försök igen om en stund eller mejla support@noweste.com direkt.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        provider,
        messageId,
        recipient: SUPPORT_EMAIL,
        message: "Tack för din intresseanmälan! Dina uppgifter har skickats.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/affiliate/interest error:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Något gick fel vid skickandet. Försök igen om en stund.",
      },
      { status: 500 }
    );
  }
}
