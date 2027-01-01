import fs from "fs";
import path from "path";

export const NOWESTE_LOGO_FILENAME = "noweste-logo.png";
export const NOWESTE_LOGO_CID = `cid:${NOWESTE_LOGO_FILENAME}`;
export const NOWESTE_HOSTED_LOGO_URL =
  "https://noweste-bimi.mackybaraka4.workers.dev/noweste-logo.png";

export type NowesteEmailIconName = "shipping" | "delivery-return" | "lock";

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
 * Normaliserar appUrl till en publik HTTPS-adress så att e-postklienter alltid
 * kan hämta bilder, ikoner, logotyper och länkar.
 */
export function resolvePublicEmailAppUrl(rawUrl: string): string {
  const cleaned = (rawUrl || "").trim().replace(/\/+$/, "");
  if (
    cleaned &&
    !/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i.test(
      cleaned
    )
  ) {
    return cleaned;
  }
  const envPublic = process.env.EMAIL_PUBLIC_URL?.trim();
  if (envPublic && !/localhost|127\.0\.0\.1/i.test(envPublic)) {
    return envPublic.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(
      /\/+$/,
      ""
    );
  }
  return "https://nu75-shopnow.vercel.app";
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
  return `${resolvePublicEmailAppUrl(appUrl)}/${NOWESTE_LOGO_FILENAME}`;
}

/**
 * Returnerar publik HTTPS-URL till Nowestes enhetliga, professionella
 * monokroma PNG-ikoner i /public/email-icons/.
 */
export function getNowesteEmailIconUrl(
  appUrl: string,
  icon: NowesteEmailIconName
): string {
  return `${resolvePublicEmailAppUrl(appUrl)}/email-icons/${icon}.png`;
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
  heroTone?: "light" | "dark";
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

function isLightHeroBg(heroBg?: string): boolean {
  if (!heroBg) return true;
  const trimmed = heroBg.trim().toLowerCase();
  return (
    trimmed === "#ffffff" ||
    trimmed === "#fff" ||
    trimmed === "#fafafa" ||
    trimmed === "#f7f7f7" ||
    trimmed === "#f5f5f5" ||
    trimmed === "white"
  );
}

/**
 * Enhetlig, professionell e-handelsdesign för samtliga utskick från noreply@noweste.com
 * med SHEIN:s strama kommersiella layoutprinciper och Nowestes företagsidentitet:
 * ren vit bakgrund, skarpa linjer, tydlig typografi, konsekventa ikoner och företagsfooter.
 */
export function renderNowesteEmailLayout(
  options: NowesteEmailLayoutOptions
): string {
  const appUrl = resolvePublicEmailAppUrl(options.appUrl);
  const senderEmail = options.senderEmail || "noreply@noweste.com";
  const supportEmail = options.supportEmail || "support@noweste.com";
  const logoSrc = getNowesteEmailLogoSrc(appUrl);
  const year = new Date().getFullYear();

  const useDarkHero =
    options.heroTone === "dark" ||
    (options.heroTone === undefined &&
      Boolean(options.heroBg) &&
      !isLightHeroBg(options.heroBg));

  const showQuickNav = options.showQuickNav !== false;

  const heroSectionBg = useDarkHero ? "#111111" : "#ffffff";
  const heroTagColor = useDarkHero ? "#fa6338" : "#fa6338";
  const heroTitleColor = useDarkHero ? "#ffffff" : "#111111";
  const heroSubtitleColor = useDarkHero ? "#d4d4d4" : "#555555";
  const heroBorderBottom = useDarkHero ? "none" : "1px solid #ececec";
  const heroBtnBg = useDarkHero ? "#ffffff" : "#111111";
  const heroBtnColor = useDarkHero ? "#111111" : "#ffffff";

  return `<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeEmailHtml(options.title || "Noweste")}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .nw-outer { padding: 0 !important; }
      .nw-container { width: 100% !important; border-left: 0 !important; border-right: 0 !important; }
      .nw-pad { padding-left: 16px !important; padding-right: 16px !important; }
      .nw-stack { display: block !important; width: 100% !important; box-sizing: border-box !important; }
      .nw-hero-title { font-size: 22px !important; line-height: 28px !important; }
      .nw-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
      .nw-nav-link { margin: 0 7px !important; font-size: 10.5px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,Helvetica,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#222222;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">
    ${escapeEmailHtml(options.preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f5f5;">
    <tr>
      <td align="center" class="nw-outer" style="padding:16px 10px;">
        <table role="presentation" class="nw-container" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e6e6e6;">
          <!-- Top Utility Bar -->
          <tr>
            <td align="center" bgcolor="#111111" style="background-color:#111111;color:#ffffff;font-size:10px;letter-spacing:1.2px;font-weight:700;padding:9px 14px;text-transform:uppercase;line-height:1.5;">
              FRI FRAKT ÖVER 390 KR &nbsp;|&nbsp; 30 DAGARS ÖPPET KÖP &nbsp;|&nbsp; SPÅRBAR LEVERANS
            </td>
          </tr>

          <!-- Noweste Official Logo Header -->
          <tr>
            <td align="center" bgcolor="#ffffff" style="padding:20px 24px 16px 24px;background-color:#ffffff;">
              <a href="${escapeEmailHtml(appUrl)}" style="display:inline-block;text-decoration:none;color:#111111;">
                <img src="${escapeEmailHtml(logoSrc)}" alt="NOWESTE" width="176" style="display:block;width:176px;max-width:100%;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;font-size:22px;font-weight:900;letter-spacing:5px;line-height:36px;color:#111111;" />
              </a>
            </td>
          </tr>
          ${
            showQuickNav
              ? `<!-- Clean Commercial Category Navigation -->
          <tr>
            <td align="center" bgcolor="#ffffff" style="padding:11px 14px;background-color:#ffffff;border-top:1px solid #ececec;border-bottom:1px solid #ececec;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;line-height:1.8;">
              <a href="${escapeEmailHtml(appUrl)}/products?sort=new" class="nw-nav-link" style="color:#222222;text-decoration:none;margin:0 12px;white-space:nowrap;">Nyheter</a>
              <a href="${escapeEmailHtml(appUrl)}/products?featured=true" class="nw-nav-link" style="color:#222222;text-decoration:none;margin:0 12px;white-space:nowrap;">Toppsäljare</a>
              <a href="${escapeEmailHtml(appUrl)}/products?sale=true" class="nw-nav-link" style="color:#fa6338;text-decoration:none;margin:0 12px;white-space:nowrap;">Erbjudanden</a>
              <a href="${escapeEmailHtml(appUrl)}/kategorier" class="nw-nav-link" style="color:#222222;text-decoration:none;margin:0 12px;white-space:nowrap;">Kategorier</a>
            </td>
          </tr>`
              : `<tr><td style="border-top:1px solid #ececec;font-size:0;line-height:0;">&nbsp;</td></tr>`
          }

          <!-- Editorial Campaign Header -->
          <tr>
            <td align="center" bgcolor="${heroSectionBg}" class="nw-pad" style="background-color:${heroSectionBg};padding:32px 32px 30px 32px;border-bottom:${heroBorderBottom};">
              <div style="font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:${heroTagColor};margin:0 0 10px 0;">
                ${escapeEmailHtml(options.heroTag)}
              </div>
              <h1 class="nw-hero-title" style="margin:0;font-size:26px;line-height:33px;font-weight:900;letter-spacing:0.6px;color:${heroTitleColor};text-transform:uppercase;">
                ${escapeEmailHtml(options.heroTitle)}
              </h1>
              ${
                options.heroSubtitle
                  ? `<p style="margin:10px auto 0 auto;max-width:460px;font-size:14px;line-height:21px;color:${heroSubtitleColor};">
                ${escapeEmailHtml(options.heroSubtitle)}
              </p>`
                  : ""
              }
              ${
                options.heroCta
                  ? `<div style="margin-top:20px;">
                <a href="${escapeEmailHtml(options.heroCta.url)}" class="nw-btn" style="display:inline-block;background-color:${heroBtnBg};color:${heroBtnColor};text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;padding:13px 34px;">
                  ${escapeEmailHtml(options.heroCta.label)}
                </a>
              </div>`
                  : ""
              }
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td bgcolor="#ffffff" class="nw-pad" style="background-color:#ffffff;padding:28px 26px 30px 26px;">
              ${options.bodyHtml}
              ${
                options.primaryCta || options.secondaryCta
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:26px;">
                <tr>
                  <td align="center">
                    ${
                      options.primaryCta
                        ? `<a href="${escapeEmailHtml(options.primaryCta.url)}" class="nw-btn" style="display:inline-block;background-color:#111111;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;padding:14px 36px;">
                      ${escapeEmailHtml(options.primaryCta.label)}
                    </a>`
                        : ""
                    }
                    ${
                      options.secondaryCta
                        ? `<div style="margin-top:12px;">
                      <a href="${escapeEmailHtml(options.secondaryCta.url)}" style="display:inline-block;color:#111111;text-decoration:none;font-size:11.5px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:10px 26px;border:1px solid #222222;background-color:#ffffff;">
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

          <!-- Professional Corporate Footer -->
          <tr>
            <td align="center" bgcolor="#fafafa" class="nw-pad" style="padding:26px 28px 30px 28px;background-color:#fafafa;border-top:1px solid #e6e6e6;color:#666666;font-size:11.5px;line-height:19px;">
              <!-- Footer Brand Logo -->
              <div style="margin:0 0 16px 0;">
                <a href="${escapeEmailHtml(appUrl)}" style="display:inline-block;text-decoration:none;">
                  <img src="${escapeEmailHtml(logoSrc)}" alt="NOWESTE" width="114" style="display:block;width:114px;max-width:100%;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;font-size:15px;font-weight:900;letter-spacing:4px;color:#111111;" />
                </a>
              </div>

              <!-- Customer Service & Legal Navigation -->
              <div style="margin:0 0 14px 0;padding-bottom:14px;border-bottom:1px solid #e6e6e6;font-size:11px;line-height:22px;">
                <a href="${escapeEmailHtml(appUrl)}/orders" style="color:#222222;text-decoration:none;font-weight:600;margin:0 8px;white-space:nowrap;">Mina beställningar</a>
                <a href="${escapeEmailHtml(appUrl)}/konto" style="color:#222222;text-decoration:none;font-weight:600;margin:0 8px;white-space:nowrap;">Mitt konto</a>
                <a href="${escapeEmailHtml(appUrl)}/shipping" style="color:#222222;text-decoration:none;font-weight:600;margin:0 8px;white-space:nowrap;">Frakt &amp; leverans</a>
                <a href="${escapeEmailHtml(appUrl)}/returns" style="color:#222222;text-decoration:none;font-weight:600;margin:0 8px;white-space:nowrap;">Retur &amp; reklamation</a>
                <a href="${escapeEmailHtml(appUrl)}/contact" style="color:#222222;text-decoration:none;font-weight:600;margin:0 8px;white-space:nowrap;">Kundservice</a>
                <a href="${escapeEmailHtml(appUrl)}/terms" style="color:#222222;text-decoration:none;font-weight:600;margin:0 8px;white-space:nowrap;">Användarvillkor</a>
                <a href="${escapeEmailHtml(appUrl)}/privacy" style="color:#222222;text-decoration:none;font-weight:600;margin:0 8px;white-space:nowrap;">Integritetspolicy</a>
              </div>

              <!-- Company & Contact Information -->
              <p style="margin:0 0 6px 0;color:#444444;font-size:11.5px;">
                <strong>Noweste</strong> &nbsp;|&nbsp; <a href="${escapeEmailHtml(appUrl)}" style="color:#444444;text-decoration:none;">noweste.com</a> &nbsp;|&nbsp; Kundservice: <a href="mailto:${escapeEmailHtml(supportEmail)}" style="color:#111111;font-weight:600;text-decoration:underline;">${escapeEmailHtml(supportEmail)}</a>
              </p>

              ${
                options.footerNoteHtml
                  ? `<p style="margin:6px 0;font-size:11px;color:#767676;">${options.footerNoteHtml}</p>`
                  : `<p style="margin:6px 0;font-size:11px;color:#767676;">Detta automatiska e-postmeddelande skickades från <strong>${escapeEmailHtml(senderEmail)}</strong>. Svara inte direkt på detta mejl — kontakta kundservice på <a href="mailto:${escapeEmailHtml(supportEmail)}" style="color:#222222;text-decoration:underline;">${escapeEmailHtml(supportEmail)}</a> vid frågor.</p>`
              }

              ${
                options.unsubscribeUrl
                  ? `<p style="margin:12px 0 6px 0;font-size:11px;color:#555555;">
                Vill du ändra dina e-postinställningar eller sluta ta emot erbjudanden?
                <a href="${escapeEmailHtml(options.unsubscribeUrl)}" style="color:#111111;font-weight:700;text-decoration:underline;">Avregistrera dig här</a>
                &nbsp;|&nbsp;
                <a href="${escapeEmailHtml(appUrl)}/account" style="color:#555555;text-decoration:underline;">Hantera utskick</a>
              </p>`
                  : ""
              }

              <p style="margin:12px 0 0 0;color:#8c8c8c;font-size:10.5px;">
                &copy; 2024&ndash;${year} Noweste. Alla rättigheter förbehållna.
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
