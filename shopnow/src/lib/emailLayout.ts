import fs from "fs";
import path from "path";

export const NOWESTE_LOGO_FILENAME = "noweste-logo.png";
export const NOWESTE_LOGO_CID = `cid:${NOWESTE_LOGO_FILENAME}`;
export const NOWESTE_HOSTED_LOGO_URL =
  "https://noweste-bimi.mackybaraka4.workers.dev/noweste-logo.png";

let cachedLogoBase64: string | null | undefined;

/**
 * Läser in projektets riktiga PNG-logotyp (public/noweste-logo.png) som base64
 * så att den kan bäddas in i e-postutskick när ingen publik HTTPS-URL är satt.
 */
export function getNowesteLogoBase64(): string | null {
  if (cachedLogoBase64 !== undefined) return cachedLogoBase64;
  try {
    const candidates = [
      path.join(process.cwd(), "public", NOWESTE_LOGO_FILENAME),
      path.join(process.cwd(), "shopnow", "public", NOWESTE_LOGO_FILENAME),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        cachedLogoBase64 = fs.readFileSync(filePath).toString("base64");
        return cachedLogoBase64;
      }
    }
  } catch (err) {
    console.warn("[EmailLayout] Kunde inte läsa public/noweste-logo.png:", err);
  }
  cachedLogoBase64 = null;
  return null;
}

/**
 * Returnerar logotypens publika HTTPS PNG-URL för e-post (alltid PNG, aldrig SVG eller CID).
 * Undviker gem-ikon (bilaga) i Gmail och garanterar full synlighet i både ljust och mörkt läge.
 */
export function getNowesteEmailLogoSrc(appUrl: string): string {
  const configured = process.env.EMAIL_LOGO_URL?.trim();
  if (configured && /^https:\/\//i.test(configured) && !configured.endsWith(".svg")) {
    return configured;
  }
  if (NOWESTE_HOSTED_LOGO_URL) {
    return NOWESTE_HOSTED_LOGO_URL;
  }
  return `${appUrl.replace(/\/+$/, "")}/${NOWESTE_LOGO_FILENAME}`;
}

export function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface NowesteEmailLayoutOptions {
  preheader: string;
  title?: string;
  appUrl: string;
  senderEmail?: string;
  supportEmail?: string;
  heroBg?: string;
  heroTag: string;
  heroTitle: string;
  heroSubtitle?: string;
  heroCta?: { label: string; url: string };
  bodyHtml: string;
  primaryCta?: { label: string; url: string };
  secondaryCta?: { label: string; url: string };
  showQuickNav?: boolean;
  showTrustBar?: boolean;
  footerNoteHtml?: string;
  unsubscribeUrl?: string;
}

/**
 * Enhetlig e-postdesign för samtliga automatiska mejl från noreply@noweste.com:
 * orderbekräftelser, leveransmeddelanden, registreringsbekräftelser,
 * erbjudanden, rabattkuponger och kampanjer.
 */
export function renderNowesteEmailLayout(
  options: NowesteEmailLayoutOptions
): string {
  const appUrl = options.appUrl.replace(/\/+$/, "");
  const senderEmail = options.senderEmail || "noreply@noweste.com";
  const supportEmail = options.supportEmail || "support@noweste.com";
  const logoSrc = getNowesteEmailLogoSrc(appUrl);
  const year = new Date().getFullYear();
  const heroBg =
    options.heroBg ||
    "linear-gradient(135deg,#0f0f10 0%,#262629 100%)";
  const showQuickNav = options.showQuickNav !== false;
  const showTrustBar = options.showTrustBar !== false;

  return `<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeEmailHtml(options.title || "Noweste")}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .nw-container { width: 100% !important; border-radius: 0 !important; }
      .nw-pad { padding-left: 16px !important; padding-right: 16px !important; }
      .nw-stack { display: block !important; width: 100% !important; box-sizing: border-box !important; }
      .nw-hero-title { font-size: 22px !important; line-height: 28px !important; }
      .nw-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
      .nw-trust-cell { display: block !important; width: 100% !important; border-left: 0 !important; border-right: 0 !important; border-bottom: 1px solid #eaeaea !important; padding: 10px 4px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f2f2f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f1f22;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">
    ${escapeEmailHtml(options.preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f2f2f3;padding:24px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" class="nw-container" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e5e5e7;border-radius:12px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,0.06);">
          <!-- Top benefit strip -->
          <tr>
            <td align="center" style="background-color:#141416;color:#d8d8dc;font-size:10px;letter-spacing:1.2px;font-weight:700;padding:10px 16px;text-transform:uppercase;line-height:1.6;">
              FRI&nbsp;FRAKT&nbsp;ÖVER&nbsp;390&nbsp;KR &nbsp;·&nbsp; 30&nbsp;DAGARS&nbsp;ÖPPET&nbsp;KÖP &nbsp;·&nbsp; SPÅRBAR&nbsp;LEVERANS
            </td>
          </tr>

          <!-- Noweste Official Logo Header (crisp in both Light & Dark Mode) -->
          <tr>
            <td align="center" bgcolor="#ffffff" style="padding:18px 24px;background-color:#ffffff;border-bottom:1px solid #efefef;">
              <a href="${escapeEmailHtml(appUrl)}" style="display:inline-block;text-decoration:none;color:#000000;">
                <img src="${escapeEmailHtml(logoSrc)}" alt="NOWESTE" width="320" style="display:block;width:100%;max-width:320px;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;font-size:24px;font-weight:900;letter-spacing:5px;line-height:48px;color:#000000;" />
              </a>
            </td>
          </tr>
          ${
            showQuickNav
              ? `<tr>
            <td align="center" style="padding:12px 16px;background-color:#111113;border-bottom:1px solid #242428;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;line-height:1.9;">
              <a href="${escapeEmailHtml(appUrl)}/products?sort=new" style="color:#ffffff;text-decoration:none;margin:0 10px;white-space:nowrap;">Nyheter</a>
              <a href="${escapeEmailHtml(appUrl)}/products?featured=true" style="color:#ffffff;text-decoration:none;margin:0 10px;white-space:nowrap;">Toppsäljare</a>
              <a href="${escapeEmailHtml(appUrl)}/products?sale=true" style="color:#ff724c;text-decoration:none;margin:0 10px;white-space:nowrap;">Erbjudanden</a>
              <a href="${escapeEmailHtml(appUrl)}/kategorier" style="color:#ffffff;text-decoration:none;margin:0 10px;white-space:nowrap;">Kategorier</a>
            </td>
          </tr>`
              : ""
          }

          <!-- Hero Banner -->
          <tr>
            <td align="center" class="nw-pad" style="background-color:#111113;background-image:${heroBg};padding:38px 32px;color:#ffffff;">
              <div style="display:inline-block;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.34);border-radius:999px;padding:5px 14px;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;margin-bottom:14px;color:#ffffff;">
                ${escapeEmailHtml(options.heroTag)}
              </div>
              <h1 class="nw-hero-title" style="margin:0;font-size:26px;line-height:33px;font-weight:900;letter-spacing:0.3px;color:#ffffff;">
                ${escapeEmailHtml(options.heroTitle)}
              </h1>
              ${
                options.heroSubtitle
                  ? `<p style="margin:12px auto 0 auto;max-width:450px;font-size:14px;line-height:22px;color:rgba(255,255,255,0.9);">
                ${escapeEmailHtml(options.heroSubtitle)}
              </p>`
                  : ""
              }
              ${
                options.heroCta
                  ? `<div style="margin-top:22px;">
                <a href="${escapeEmailHtml(options.heroCta.url)}" class="nw-btn" style="display:inline-block;background-color:#ffffff;color:#111113;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase;padding:14px 34px;border-radius:6px;">
                  ${escapeEmailHtml(options.heroCta.label)}
                </a>
              </div>`
                  : ""
              }
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td class="nw-pad" style="padding:30px 26px 28px 26px;">
              ${options.bodyHtml}
              ${
                options.primaryCta || options.secondaryCta
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px;">
                <tr>
                  <td align="center">
                    ${
                      options.primaryCta
                        ? `<a href="${escapeEmailHtml(options.primaryCta.url)}" class="nw-btn" style="display:inline-block;background-color:#111113;color:#ffffff;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;padding:14px 34px;border-radius:6px;">
                      ${escapeEmailHtml(options.primaryCta.label)}
                    </a>`
                        : ""
                    }
                    ${
                      options.secondaryCta
                        ? `<div style="margin-top:12px;">
                      <a href="${escapeEmailHtml(options.secondaryCta.url)}" style="display:inline-block;color:#111113;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;padding:10px 24px;border:1px solid #d4d4d8;border-radius:6px;background-color:#fafafa;">
                        ${escapeEmailHtml(options.secondaryCta.label)}
                      </a>
                    </div>`
                        : ""
                    }
                  </td>
                </tr>
              </table>`
                  : ""
              }
            </td>
          </tr>

          ${
            showTrustBar
              ? `<!-- Trust Icons Bar -->
          <tr>
            <td style="background-color:#fafafa;border-top:1px solid #eeeeee;border-bottom:1px solid #eeeeee;padding:18px 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td class="nw-trust-cell" width="33%" align="center" style="font-size:11px;color:#55555a;padding:4px 8px;">
                    <strong style="display:block;color:#111113;font-size:12px;margin-bottom:2px;">&#10003; Fri frakt</strong>
                    På beställningar över 390 kr
                  </td>
                  <td class="nw-trust-cell" width="33%" align="center" style="font-size:11px;color:#55555a;padding:4px 8px;border-left:1px solid #e6e6e8;border-right:1px solid #e6e6e8;">
                    <strong style="display:block;color:#111113;font-size:12px;margin-bottom:2px;">&#8634; 30 dagars öppet köp</strong>
                    Trygg &amp; enkel retur
                  </td>
                  <td class="nw-trust-cell" width="33%" align="center" style="font-size:11px;color:#55555a;padding:4px 8px;">
                    <strong style="display:block;color:#111113;font-size:12px;margin-bottom:2px;">&#128274; Trygg kassa</strong>
                    Krypterad &amp; säker betalning
                  </td>
                </tr>
              </table>
            </td>
          </tr>`
              : ""
          }

          <!-- Footer -->
          <tr>
            <td align="center" class="nw-pad" style="padding:24px 26px 28px 26px;background-color:#ffffff;color:#787880;font-size:11px;line-height:19px;">
              <div style="margin-bottom:12px;">
                <a href="${escapeEmailHtml(appUrl)}/orders" style="color:#3f3f46;text-decoration:none;font-weight:600;margin:0 9px;">Mina beställningar</a>
                <a href="${escapeEmailHtml(appUrl)}/account" style="color:#3f3f46;text-decoration:none;font-weight:600;margin:0 9px;">Mitt konto</a>
                <a href="${escapeEmailHtml(appUrl)}/contact" style="color:#3f3f46;text-decoration:none;font-weight:600;margin:0 9px;">Kundservice</a>
                <a href="${escapeEmailHtml(appUrl)}/privacy" style="color:#3f3f46;text-decoration:none;font-weight:600;margin:0 9px;">Integritetspolicy</a>
              </div>
              ${
                options.footerNoteHtml
                  ? `<p style="margin:6px 0;">${options.footerNoteHtml}</p>`
                  : `<p style="margin:6px 0;">Detta automatiska e-postmeddelande skickades från <strong>${escapeEmailHtml(senderEmail)}</strong>.</p>`
              }
              <p style="margin:6px 0;">
                Har du frågor? Kontakta vår kundservice på
                <a href="mailto:${escapeEmailHtml(supportEmail)}" style="color:#111113;font-weight:600;text-decoration:underline;">${escapeEmailHtml(supportEmail)}</a>.
              </p>
              ${
                options.unsubscribeUrl
                  ? `<p style="margin:10px 0 4px 0;">
                Vill du inte längre ta emot erbjudanden och kampanjer?
                <a href="${escapeEmailHtml(options.unsubscribeUrl)}" style="color:#111113;font-weight:700;text-decoration:underline;">Avregistrera dig här</a>.
              </p>`
                  : ""
              }
              <p style="margin:12px 0 0 0;color:#a1a1aa;font-size:10.5px;">
                © ${year} Noweste · noweste.com · Alla rättigheter förbehållna.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
