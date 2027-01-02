import type { Product } from "@/types";
import type { CouponTierPercent, CouponVisualTheme } from "@/lib/coupons";
import {
  buildCouponCountdownUrl,
  buildCouponImageUrl,
  buildCouponOfferUrl,
} from "@/lib/couponVisuals";
import {
  renderNowesteEmailLayout,
  resolvePublicEmailAppUrl,
} from "@/lib/emailLayout";
import type {
  EmailContentTheme,
  EmailLayoutVariant,
} from "@/lib/emailRecommendations";

export type AutomatedEmailType =
  | "auto"
  | "recommendations"
  | "popular"
  | "welcome"
  | "registration_confirmation"
  | "coupon_campaign"
  | "abandoned_cart"
  | "new_arrivals"
  | "promotions"
  | "personal_reminder"
  | "login_member"
  | "post_purchase";

export interface EmailCouponOffer {
  code: string;
  discountPercent: CouponTierPercent;
  /** Internt fält — visas aldrig för kunden i e-post eller kupongbilder. */
  maxDeductionSek?: number;
  expiresAt?: string | null;
  campaignLabel?: string | null;
  categoryLabel?: string | null;
  categorySlug?: string | null;
  restrictToCategory?: boolean;
  imageUrl?: string | null;
  offerUrl?: string | null;
  visualTheme?: CouponVisualTheme | null;
  minOrderSek?: number | null;
  termsText?: string | null;
  updatedAt?: string | null;
}

export interface EmailProductCard {
  name: string;
  slug: string;
  price: number;
  compare_price?: number | null;
  imageUrl?: string | null;
  categoryName?: string | null;
  isDiscounted?: boolean;
  discountPercent?: number | null;
  badgeLabel?: string | null;
}

export interface RenderEmailInput {
  type: AutomatedEmailType;
  customerName?: string | null;
  customerEmail: string;
  unsubscribeUrl: string;
  appUrl: string;
  contentTheme?: EmailContentTheme;
  layoutVariant?: EmailLayoutVariant;
  showDiscounts?: boolean;
  customSubject?: string;
  customHeadline?: string;
  customMessage?: string;
  preheader?: string;
  heroBg?: string;
  heroTag?: string;
  sectionTitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  promoCode?: string;
  discountBadge?: string;
  couponOffer?: EmailCouponOffer;
  bonusCouponOffer?: EmailCouponOffer;
  welcomeOfferPending?: boolean;
  /** Publik bekräftelselänk som slutför registreringsbekräftelsen och visar kundens aktuella erbjudanden på webbplatsen. */
  confirmationUrl?: string;
  orderNumber?: string;
  products?: EmailProductCard[];
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSek(amount: number): string {
  return `${Math.round(amount).toLocaleString("sv-SE")} kr`;
}

function resolveCardPricing(
  item: EmailProductCard,
  showDiscounts: boolean
): {
  hasDiscount: boolean;
  discountPct: number | null;
  badge: string | null;
} {
  const validCompare =
    showDiscounts &&
    typeof item.compare_price === "number" &&
    Number.isFinite(item.compare_price) &&
    Number.isFinite(item.price) &&
    item.price > 0 &&
    item.compare_price > item.price;

  const computedPct = validCompare
    ? Math.round(((item.compare_price! - item.price) / item.compare_price!) * 100)
    : null;
  const hasDiscount = Boolean(validCompare && computedPct !== null && computedPct >= 1);
  const badge = hasDiscount
    ? `-${computedPct}%`
    : item.badgeLabel && !item.badgeLabel.startsWith("-")
      ? item.badgeLabel
      : null;

  return {
    hasDiscount,
    discountPct: hasDiscount ? computedPct : null,
    badge,
  };
}

/**
 * Converts catalog `Product[]` items into email cards with accurate prices.
 *
 * Inputs: `products` (`Product[]`), optional `limit` (default 6), optional `showDiscounts` (default false).
 * Output: `EmailProductCard[]`.
 * Failure modes: none (pure function).
 */
export function productsToEmailCards(
  products: Product[],
  limit = 6,
  showDiscounts = false
): EmailProductCard[] {
  return products.slice(0, limit).map((p) => {
    const firstValidImg = p.images?.find(
      (img) =>
        img.url &&
        /^https?:\/\//i.test(img.url) &&
        !img.url.includes("picsum.photos")
    )?.url;
    const validDiscount =
      showDiscounts &&
      typeof p.compare_price === "number" &&
      Number.isFinite(p.compare_price) &&
      p.price > 0 &&
      p.compare_price > p.price;
    const pct = validDiscount
      ? Math.round(((p.compare_price! - p.price) / p.compare_price!) * 100)
      : null;
    const exposeDiscount = Boolean(validDiscount && pct !== null && pct >= 1);

    return {
      name: p.name,
      slug: p.slug,
      price: p.price,
      compare_price: exposeDiscount ? p.compare_price : null,
      imageUrl: firstValidImg ?? p.images?.[0]?.url ?? null,
      categoryName: p.category?.name ?? null,
      isDiscounted: exposeDiscount,
      discountPercent: exposeDiscount ? pct : null,
      badgeLabel: exposeDiscount && pct ? `-${pct}%` : null,
    };
  });
}

function renderPriceRowHtml(
  item: EmailProductCard,
  showDiscounts: boolean,
  size: "normal" | "large" = "normal"
): string {
  const { hasDiscount, discountPct } = resolveCardPricing(item, showDiscounts);
  const priceSize = size === "large" ? "18px" : "15px";

  return `
    <div style="margin-top:6px;">
      <span style="font-size:${priceSize};font-weight:800;color:${hasDiscount ? "#fa6338" : "#111111"};">
        ${formatSek(item.price)}
      </span>
      ${
        hasDiscount
          ? `<span style="font-size:12px;color:#999999;text-decoration:line-through;margin-left:6px;">${formatSek(item.compare_price!)}</span>`
          : ""
      }
      ${
        discountPct
          ? `<span style="display:inline-block;margin-left:6px;padding:1px 5px;border:1px solid #fa6338;color:#fa6338;font-size:10px;font-weight:700;">-${discountPct}%</span>`
          : ""
      }
    </div>
  `;
}

function renderBadgeChipHtml(
  item: EmailProductCard,
  showDiscounts: boolean
): string {
  const { hasDiscount, badge } = resolveCardPricing(item, showDiscounts);
  if (!badge) return "";

  const bg = hasDiscount ? "#fa6338" : "#111111";
  return `
    <div style="margin-bottom:5px;">
      <span style="display:inline-block;background-color:${bg};color:#ffffff;font-size:9.5px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;padding:2px 6px;">
        ${escapeHtml(badge)}
      </span>
    </div>
  `;
}

function renderGrid2ColHtml(
  products: EmailProductCard[],
  appUrl: string,
  showDiscounts: boolean
): string {
  const rows: string[] = [];
  for (let i = 0; i < products.length; i += 2) {
    const pair = products.slice(i, i + 2);
    const cells = pair
      .map((item) => {
        const href = `${appUrl}/products/${encodeURIComponent(item.slug)}`;
        return `
          <td class="nw-stack" width="50%" valign="top" style="padding:6px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#ffffff;border:1px solid #ececec;">
              <tr>
                <td style="background-color:#f7f7f7;padding:0;text-align:center;">
                  <a href="${href}" style="display:block;text-decoration:none;">
                    ${
                      item.imageUrl
                        ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" width="258" style="display:block;width:100%;height:255px;object-fit:cover;border:0;" />`
                        : `<div style="height:220px;line-height:220px;color:#8c8c8c;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">NOWESTE</div>`
                    }
                  </a>
                </td>
              </tr>
              <tr>
                <td style="padding:12px 12px 14px 12px;">
                  ${renderBadgeChipHtml(item, showDiscounts)}
                  ${
                    item.categoryName
                      ? `<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;color:#888888;margin-bottom:3px;font-weight:600;">${escapeHtml(item.categoryName)}</div>`
                      : ""
                  }
                  <a href="${href}" style="display:block;color:#222222;text-decoration:none;font-size:13px;font-weight:600;line-height:18px;min-height:36px;max-height:36px;overflow:hidden;">
                    ${escapeHtml(item.name)}
                  </a>
                  ${renderPriceRowHtml(item, showDiscounts)}
                  <div style="margin-top:12px;">
                    <a href="${href}" style="display:block;text-align:center;background-color:#111111;color:#ffffff;text-decoration:none;font-size:10.5px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;padding:9px 12px;">
                      Se produkt
                    </a>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        `;
      })
      .join("");

    const paddedCells =
      pair.length === 1
        ? `${cells}<td class="nw-stack" width="50%" style="padding:6px;"></td>`
        : cells;
    rows.push(`<tr>${paddedCells}</tr>`);
  }

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:12px 0 8px 0;">
      ${rows.join("")}
    </table>
  `;
}

function renderFeaturedHeroHtml(
  products: EmailProductCard[],
  appUrl: string,
  showDiscounts: boolean
): string {
  const [hero, ...rest] = products;
  if (!hero) return "";

  const heroHref = `${appUrl}/products/${encodeURIComponent(hero.slug)}`;
  const heroCard = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:12px 0 10px 0;background-color:#ffffff;border:1px solid #e8e8e8;">
      <tr>
        <td style="padding:0;text-align:center;background-color:#f7f7f7;">
          <a href="${heroHref}" style="display:block;text-decoration:none;">
            ${
              hero.imageUrl
                ? `<img src="${escapeHtml(hero.imageUrl)}" alt="${escapeHtml(hero.name)}" width="548" style="display:block;width:100%;max-height:360px;object-fit:cover;border:0;" />`
                : `<div style="height:220px;line-height:220px;color:#8c8c8c;font-size:12px;font-weight:700;letter-spacing:2px;">NOWESTE</div>`
            }
          </a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:18px 22px 20px 22px;">
          ${renderBadgeChipHtml(hero, showDiscounts)}
          ${
            hero.categoryName
              ? `<div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#888888;margin-bottom:4px;font-weight:600;">${escapeHtml(hero.categoryName)}</div>`
              : ""
          }
          <a href="${heroHref}" style="display:block;color:#111111;text-decoration:none;font-size:17px;font-weight:700;line-height:23px;">
            ${escapeHtml(hero.name)}
          </a>
          ${renderPriceRowHtml(hero, showDiscounts, "large")}
          <div style="margin-top:14px;">
            <a href="${heroHref}" style="display:inline-block;background-color:#111111;color:#ffffff;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:10px 26px;">
              Se produkten
            </a>
          </div>
        </td>
      </tr>
    </table>
  `;

  return rest.length > 0
    ? `${heroCard}${renderGrid2ColHtml(rest, appUrl, showDiscounts)}`
    : heroCard;
}

function renderLookbookSplitHtml(
  products: EmailProductCard[],
  appUrl: string,
  showDiscounts: boolean
): string {
  const rows = products
    .map((item, idx) => {
      const href = `${appUrl}/products/${encodeURIComponent(item.slug)}`;
      const imageFirst = idx % 2 === 0;
      const imgCell = `
        <td class="nw-stack" width="46%" valign="top" style="background-color:#f7f7f7;padding:0;">
          <a href="${href}" style="display:block;text-decoration:none;">
            ${
              item.imageUrl
                ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" width="248" style="display:block;width:100%;height:220px;object-fit:cover;border:0;" />`
                : `<div style="height:220px;line-height:220px;text-align:center;color:#8c8c8c;font-size:11px;font-weight:700;letter-spacing:2px;">NOWESTE</div>`
            }
          </a>
        </td>
      `;
      const textCell = `
        <td class="nw-stack" width="54%" valign="middle" style="padding:18px 20px;background-color:#ffffff;">
          ${renderBadgeChipHtml(item, showDiscounts)}
          ${
            item.categoryName
              ? `<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;color:#888888;margin-bottom:4px;font-weight:600;">${escapeHtml(item.categoryName)}</div>`
              : ""
          }
          <a href="${href}" style="display:block;color:#111111;text-decoration:none;font-size:15px;font-weight:700;line-height:21px;">
            ${escapeHtml(item.name)}
          </a>
          ${renderPriceRowHtml(item, showDiscounts)}
          <div style="margin-top:14px;">
            <a href="${href}" style="display:inline-block;background-color:#111111;color:#ffffff;text-decoration:none;font-size:10.5px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;padding:9px 20px;">
              Upptäck
            </a>
          </div>
        </td>
      `;

      return `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 12px 0;border:1px solid #ececec;background-color:#ffffff;">
          <tr>
            ${imageFirst ? `${imgCell}${textCell}` : `${textCell}${imgCell}`}
          </tr>
        </table>
      `;
    })
    .join("");

  return `<div style="margin:14px 0 8px 0;">${rows}</div>`;
}

function renderProductsByLayout(
  products: EmailProductCard[],
  appUrl: string,
  layoutVariant: EmailLayoutVariant,
  showDiscounts: boolean
): string {
  if (!products || products.length === 0) return "";
  if (layoutVariant === "featured_hero") {
    return renderFeaturedHeroHtml(products, appUrl, showDiscounts);
  }
  if (layoutVariant === "lookbook_split") {
    return renderLookbookSplitHtml(products, appUrl, showDiscounts);
  }
  return renderGrid2ColHtml(products, appUrl, showDiscounts);
}

function formatCouponExpirySv(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("sv-SE", {
    timeZone: "Europe/Stockholm",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderCouponTicketHtml(
  coupon: EmailCouponOffer,
  appUrl: string,
  variant: "primary" | "bonus" = "primary"
): string {
  const cleanUrl = appUrl.replace(/\/+$/, "");
  const offerClickUrl = buildCouponOfferUrl(cleanUrl, coupon.code, {
    offerPath: coupon.offerUrl,
    destination: "offer",
  });
  const cartApplyUrl = buildCouponOfferUrl(cleanUrl, coupon.code, {
    destination: "cart",
  });
  const couponImageUrl = buildCouponImageUrl(cleanUrl, coupon);
  const countdownGifUrl = coupon.expiresAt
    ? buildCouponCountdownUrl(cleanUrl, {
        code: coupon.code,
        expiresAt: coupon.expiresAt,
        label: variant === "bonus" ? "BONUSKUPONG GÄLLER I" : "ERBJUDANDET GÄLLER I",
      })
    : null;
  const expiryText = formatCouponExpirySv(coupon.expiresAt);
  const label = coupon.campaignLabel?.trim() || "TIDSBEGRÄNSAD KUPONG";
  const categoryLabel = coupon.categoryLabel?.trim();
  const isAccent = coupon.discountPercent >= 20;
  const badgeColor = isAccent ? "#F93A00" : "#111111";

  const altText = `${coupon.discountPercent} % RABATT hos Noweste · Rabattkod: ${coupon.code}${expiryText ? ` · Gäller t.o.m. ${expiryText}` : ""}`;
  const countdownAlt = expiryText
    ? `Nedräkning till erbjudandets sluttid: gäller t.o.m. ${expiryText}`
    : "Tidsbegränsat erbjudande hos Noweste";

  const termsParts: string[] = [];
  if (expiryText) {
    termsParts.push(`Gäller t.o.m. ${expiryText}`);
  } else {
    termsParts.push("Begränsad giltighetstid");
  }
  if (coupon.minOrderSek && coupon.minOrderSek > 0) {
    termsParts.push(`Min. ordervärde ${Math.ceil(coupon.minOrderSek)} kr`);
  }
  if (coupon.restrictToCategory && coupon.categoryLabel?.trim()) {
    termsParts.push(`Gäller kategori: ${coupon.categoryLabel.trim()}`);
  }
  if (coupon.termsText?.trim()) {
    termsParts.push(coupon.termsText.trim());
  } else {
    termsParts.push("Gäller 1 gång i kassan");
  }

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 24px 0;border:1px solid #F0D8C4;border-radius:12px;overflow:hidden;background-color:#ffffff;">
      ${
        countdownGifUrl
          ? `<!-- Live Temu-Style Animated GIF Countdown -->
      <tr>
        <td style="padding:0;background-color:#FB7701;text-align:center;">
          <a href="${escapeHtml(offerClickUrl)}" style="display:block;text-decoration:none;">
            <img src="${escapeHtml(countdownGifUrl)}" alt="${escapeHtml(countdownAlt)}" width="546" style="display:block;width:100%;max-width:546px;height:auto;margin:0 auto;border:0;" />
          </a>
        </td>
      </tr>`
          : ""
      }
      <!-- Dynamic Visual Temu-Style Coupon Ticket -->
      <tr>
        <td style="padding:12px 14px 4px 14px;background-color:#ffffff;text-align:center;">
          <a href="${escapeHtml(offerClickUrl)}" style="display:block;text-decoration:none;">
            <img src="${escapeHtml(couponImageUrl)}" alt="${escapeHtml(altText)}" width="518" style="display:block;width:100%;height:auto;border:0;border-radius:8px;" />
          </a>
        </td>
      </tr>
      <!-- Clean Temu-Style White Action & Code Panel -->
      <tr>
        <td style="padding:14px 18px 20px 18px;background-color:#ffffff;">
          <!-- Category & Offer Pill Row -->
          <div style="margin:0 0 12px 0;">
            <span style="display:inline-block;background-color:#FFF4EB;color:#D95300;border-radius:999px;padding:4px 10px;font-size:10.5px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;">
              ${escapeHtml(categoryLabel ? `${categoryLabel} · ${label}` : label)}
            </span>
          </div>

          <!-- Coupon Code Box with Discount Highlight -->
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FFFBF7;border:1.5px dashed #FB7701;border-radius:8px;margin:0 0 12px 0;">
            <tr>
              <td valign="middle" style="padding:12px 14px;text-align:left;">
                <div style="font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8C6B53;margin:0 0 3px 0;">
                  RABATTKOD
                </div>
                <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:17px;font-weight:800;letter-spacing:1.4px;color:#111111;">
                  ${escapeHtml(coupon.code)}
                </div>
              </td>
              <td valign="middle" align="right" style="padding:12px 14px;white-space:nowrap;">
                <span style="display:inline-block;background-color:${isAccent ? "#FB7701" : "#111111"};color:#ffffff;border-radius:6px;padding:6px 12px;font-size:13px;font-weight:800;letter-spacing:0.4px;">
                  ${coupon.discountPercent} % RABATT
                </span>
              </td>
            </tr>
          </table>

          <!-- Terms & Expiry -->
          <div style="margin:0 0 16px 0;font-size:11.5px;line-height:18px;color:#666666;">
            ${escapeHtml(termsParts.join(" · "))}
          </div>

          <!-- Primary Temu-Orange Pill CTA + Secondary Cart Link -->
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td align="center">
                <a href="${escapeHtml(offerClickUrl)}" class="nw-btn" style="display:block;width:100%;box-sizing:border-box;background-color:#FB7701;color:#ffffff;text-decoration:none;font-size:14px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;padding:14px 24px;border-radius:999px;text-align:center;">
                  Aktivera kupong nu
                </a>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding-top:10px;">
                <a href="${escapeHtml(cartApplyUrl)}" style="font-size:12px;font-weight:600;color:#555555;text-decoration:underline;">
                  Gå direkt till kundvagnen &rarr;
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
}

function renderCategoryQuickStripHtml(appUrl: string): string {
  const cleanUrl = appUrl.replace(/\/+$/, "");
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 4px 0;border-top:1px solid #ececec;padding-top:18px;">
      <tr>
        <td align="center" style="padding:0 0 10px 0;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#767676;">
          Utforska sortimentet
        </td>
      </tr>
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td width="25%" align="center" style="padding:3px;">
                <a href="${escapeHtml(cleanUrl)}/products?sort=new" style="display:block;padding:9px 4px;background-color:#ffffff;border:1px solid #e2e2e2;font-size:10.5px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#111111;text-decoration:none;">Nyheter</a>
              </td>
              <td width="25%" align="center" style="padding:3px;">
                <a href="${escapeHtml(cleanUrl)}/products?featured=true" style="display:block;padding:9px 4px;background-color:#ffffff;border:1px solid #e2e2e2;font-size:10.5px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#111111;text-decoration:none;">Toppsäljare</a>
              </td>
              <td width="25%" align="center" style="padding:3px;">
                <a href="${escapeHtml(cleanUrl)}/products?sale=true" style="display:block;padding:9px 4px;background-color:#ffffff;border:1px solid #fa6338;font-size:10.5px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#fa6338;text-decoration:none;">Erbjudanden</a>
              </td>
              <td width="25%" align="center" style="padding:3px;">
                <a href="${escapeHtml(cleanUrl)}/kategorier" style="display:block;padding:9px 4px;background-color:#ffffff;border:1px solid #e2e2e2;font-size:10.5px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#111111;text-decoration:none;">Kategorier</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
}

function renderShell(params: {
  preheader: string;
  heroBg?: string;
  heroTone?: "light" | "dark";
  heroTag: string;
  heroTitle: string;
  heroSubtitle: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryCta?: { label: string; url: string };
  appUrl: string;
  unsubscribeUrl?: string;
  footerNoteHtml?: string;
}): string {
  return renderNowesteEmailLayout({
    preheader: params.preheader,
    title: "Noweste",
    appUrl: params.appUrl,
    heroBg: params.heroBg,
    heroTone: params.heroTone,
    heroTag: params.heroTag,
    heroTitle: params.heroTitle,
    heroSubtitle: params.heroSubtitle,
    heroCta: { label: params.ctaLabel, url: params.ctaUrl },
    bodyHtml: params.bodyHtml,
    primaryCta: { label: params.ctaLabel, url: params.ctaUrl },
    secondaryCta: params.secondaryCta,
    footerNoteHtml:
      params.footerNoteHtml ||
      "Du får detta mejl från <strong>noreply@noweste.com</strong> eftersom du har ett registrerat konto hos Noweste och godkänt marknadsföring via e-post.",
    unsubscribeUrl: params.unsubscribeUrl,
  });
}

function buildProductsPlainText(
  products: EmailProductCard[],
  appUrl: string,
  showDiscounts: boolean
): string {
  return products
    .map((p) => {
      const { hasDiscount, discountPct } = resolveCardPricing(p, showDiscounts);
      const priceText = hasDiscount
        ? `${formatSek(p.price)} (ord. ${formatSek(p.compare_price!)}, -${discountPct}%)`
        : formatSek(p.price);
      return `- ${p.name} — ${priceText} (${appUrl}/products/${p.slug})`;
    })
    .join("\n");
}

/**
 * Renders a varied, SHEIN-inspired Noweste automated marketing email in HTML and plain text.
 * Discount badges, strikethrough prices, and promo code blocks are only rendered when
 * `showDiscounts` is enabled and the underlying product discount is verified.
 *
 * Inputs: `RenderEmailInput`.
 * Output: `RenderedEmail` (`{ subject, html, text }`).
 * Failure modes: none (pure function).
 */
export function renderAutomatedEmail(input: RenderEmailInput): RenderedEmail {
  const firstName =
    input.customerName?.trim().split(/\s+/)[0] ||
    input.customerEmail.split("@")[0] ||
    "kund";
  const products = input.products ?? [];
  const effectiveTheme: EmailContentTheme =
    input.contentTheme ??
    (input.type === "promotions"
      ? "discounts"
      : input.type === "new_arrivals"
        ? "new_arrivals"
        : input.type === "popular"
          ? "popular"
          : "recommendations");
  const showDiscounts =
    input.showDiscounts !== undefined
      ? input.showDiscounts
      : effectiveTheme === "discounts";
  const layoutVariant: EmailLayoutVariant = input.layoutVariant ?? "grid_2col";

  const gridHtml = renderProductsByLayout(
    products,
    input.appUrl,
    layoutVariant,
    showDiscounts
  );
  const productsText = buildProductsPlainText(
    products,
    input.appUrl,
    showDiscounts
  );

  const couponBlockHtml = input.couponOffer
    ? `${renderCouponTicketHtml(input.couponOffer, input.appUrl, "primary")}${
        input.bonusCouponOffer
          ? renderCouponTicketHtml(input.bonusCouponOffer, input.appUrl, "bonus")
          : ""
      }`
    : input.promoCode && input.promoCode.trim()
      ? `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0 20px 0;background-color:#fafafa;border:1px dashed #222222;">
        <tr>
          <td align="center" style="padding:18px 16px;">
            <div style="font-size:10.5px;font-weight:700;letter-spacing:1.4px;color:#fa6338;text-transform:uppercase;">
              ${escapeHtml(input.discountBadge || "KAMPANJKOD")}
            </div>
            <div style="margin-top:6px;font-size:22px;font-weight:900;letter-spacing:3px;color:#111111;font-family:'SFMono-Regular',Consolas,Menlo,monospace;">
              ${escapeHtml(input.promoCode.trim())}
            </div>
          </td>
        </tr>
      </table>
    `
      : "";

  const formatSingleCouponPlainText = (
    offer: EmailCouponOffer,
    label: string
  ): string => {
    const condParts: string[] = [];
    const exp = formatCouponExpirySv(offer.expiresAt);
    if (exp) condParts.push(`Gäller t.o.m. ${exp}`);
    if (offer.minOrderSek && offer.minOrderSek > 0) {
      condParts.push(`Min. ordervärde ${Math.ceil(offer.minOrderSek)} kr`);
    }
    if (offer.restrictToCategory && offer.categoryLabel?.trim()) {
      condParts.push(`Gäller kategori: ${offer.categoryLabel.trim()}`);
    }
    if (offer.termsText?.trim()) {
      condParts.push(offer.termsText.trim());
    }
    return `${label}: ${offer.discountPercent} % RABATT\nRabattkod: ${offer.code}${condParts.length > 0 ? ` · ${condParts.join(" · ")}` : ""}\nAktivera kupong: ${buildCouponOfferUrl(input.appUrl, offer.code, { offerPath: offer.offerUrl, destination: "offer" })}\n`;
  };

  const couponPlainText = input.couponOffer
    ? `${formatSingleCouponPlainText(input.couponOffer, "Rabattkupong")}${
        input.bonusCouponOffer
          ? `\n${formatSingleCouponPlainText(input.bonusCouponOffer, "Bonuskupong")}`
          : ""
      }`
    : input.promoCode?.trim()
      ? `Kampanjkod: ${input.promoCode.trim()}\n`
      : "";

  const sectionColor =
    showDiscounts || Boolean(input.couponOffer) ? "#fa6338" : "#767676";

  const buildResult = (defaults: {
    subject: string;
    preheader: string;
    heroBg?: string;
    heroTone?: "light" | "dark";
    heroTag: string;
    heroTitle: string;
    heroSubtitle: string;
    intro: string;
    extraBodyHtml?: string;
    afterProductsHtml?: string;
    sectionTitle: string;
    ctaLabel: string;
    ctaUrl: string;
    secondaryCta?: { label: string; url: string };
    transactional?: boolean;
  }): RenderedEmail => {
    const subject = input.customSubject?.trim() || defaults.subject;
    const preheader = input.preheader?.trim() || defaults.preheader;
    const heroBg = input.heroBg?.trim() || defaults.heroBg;
    const heroTag = input.heroTag?.trim() || defaults.heroTag;
    const heroTitle = input.customHeadline?.trim() || defaults.heroTitle;
    const intro = input.customMessage?.trim() || defaults.intro;
    const sectionTitle = input.sectionTitle?.trim() || defaults.sectionTitle;
    const ctaLabel = input.ctaLabel?.trim() || defaults.ctaLabel;
    const ctaUrl = input.ctaUrl?.trim() || defaults.ctaUrl;

    const bodyHtml = `
      <p style="margin:0 0 8px 0;font-size:14.5px;line-height:22px;color:#111111;">
        Hej <strong>${escapeHtml(firstName)}</strong>,
      </p>
      <p style="margin:0 0 18px 0;font-size:13.5px;line-height:21px;color:#555555;">
        ${escapeHtml(intro)}
      </p>
      ${defaults.extraBodyHtml || ""}
      ${couponBlockHtml}
      ${
        products.length > 0
          ? `<div style="margin:24px 0 8px 0;padding-top:18px;border-top:1px solid #ececec;text-align:center;">
              <div style="font-size:10px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:${sectionColor};margin-bottom:4px;">UTVALT FRÅN NOWESTE</div>
              <h2 style="margin:0;font-size:18px;font-weight:900;letter-spacing:0.4px;text-transform:uppercase;color:#111111;">${escapeHtml(sectionTitle)}</h2>
            </div>${gridHtml}`
          : ""
      }
      ${defaults.afterProductsHtml || ""}
    `;

    return {
      subject,
      html: renderShell({
        preheader,
        heroBg,
        heroTone: defaults.heroTone,
        heroTag,
        heroTitle,
        heroSubtitle: defaults.heroSubtitle,
        bodyHtml,
        ctaLabel,
        ctaUrl,
        secondaryCta: defaults.secondaryCta,
        appUrl: input.appUrl,
        unsubscribeUrl: defaults.transactional ? undefined : input.unsubscribeUrl,
        footerNoteHtml: defaults.transactional
          ? `Detta är en automatisk registreringsbekräftelse skickad från <strong>noreply@noweste.com</strong> till <strong>${escapeHtml(input.customerEmail)}</strong>.`
          : undefined,
      }),
      text: `Hej ${firstName},\n\n${intro}\n${couponPlainText}\n${productsText ? `${sectionTitle}:\n${productsText}\n\n` : ""}${ctaLabel}: ${ctaUrl}${defaults.transactional ? "" : `\n\nAvregistrera: ${input.unsubscribeUrl}`}`,
    };
  };

  if (input.type === "registration_confirmation") {
    const cleanUrl = resolvePublicEmailAppUrl(input.appUrl);
    const registeredDateSv = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Europe/Stockholm",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const year = new Date().getFullYear();

    const subject =
      input.customSubject?.trim() ||
      `Välkommen till Noweste, ${firstName} – Registreringsbekräftelse`;
    const preheader =
      input.preheader?.trim() ||
      "Ditt konto hos Noweste är nu registrerat och aktivt.";
    const heading =
      input.customHeadline?.trim() || `Välkommen till Noweste, ${firstName}`;
    const intro =
      input.customMessage?.trim() ||
      (input.confirmationUrl
        ? "Tack för din registrering. Klicka på knappen nedan för att bekräfta din registrering och direkt se dina aktuella rabattkuponger och erbjudanden på Noweste."
        : "Tack för din registrering. Ditt personliga konto hos Noweste är nu skapat och redo att användas.");
    const confirmationHref = input.confirmationUrl?.trim() || null;
    const ctaLabel =
      input.ctaLabel?.trim() ||
      (confirmationHref
        ? "Bekräfta registrering & se erbjudanden"
        : "Logga in på mitt konto");
    const ctaUrl =
      input.ctaUrl?.trim() || confirmationHref || `${cleanUrl}/auth/login`;
    let exploreUrl = `${cleanUrl}/products`;
    if (confirmationHref) {
      try {
        const exploreParsed = new URL(confirmationHref);
        exploreParsed.searchParams.set("to", "/products");
        exploreUrl = exploreParsed.toString();
      } catch {
        exploreUrl = confirmationHref;
      }
    }

    // Stilren, seriös och kompakt registreringsbekräftelse utan extra ikon/logotyp
    // ovanför Noweste, utan onödiga symboler och med fullt skydd mot avklippning
    // på både mobil och dator (Gmail, Apple Mail, Outlook).
    const html = `<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(subject)}</title>
  <style>
    @media only screen and (max-width: 600px) {
      .rc-outer { padding: 0 !important; }
      .rc-card { width: 100% !important; border-left: 0 !important; border-right: 0 !important; border-radius: 0 !important; }
      .rc-pad { padding-left: 20px !important; padding-right: 20px !important; }
      .rc-h1 { font-size: 22px !important; line-height: 29px !important; }
      .rc-row-label { display: block !important; width: 100% !important; padding-bottom: 2px !important; }
      .rc-row-value { display: block !important; width: 100% !important; padding-top: 0 !important; }
      .rc-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">
    ${escapeHtml(preheader)}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f4f5;border-collapse:collapse;">
    <tr>
      <td align="center" class="rc-outer" style="padding:28px 12px;">
        <!--[if (gte mso 9)|(IE)]><table role="presentation" width="600" align="center" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
        <table role="presentation" class="rc-card" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e4e4e7;border-collapse:collapse;">
          <!-- Ren typografisk Noweste-sidhuvud utan extra ikon eller logotyp ovanför -->
          <tr>
            <td align="center" class="rc-pad" style="padding:28px 36px 22px 36px;background-color:#ffffff;border-bottom:1px solid #e4e4e7;">
              <a href="${escapeHtml(cleanUrl)}" style="display:inline-block;text-decoration:none;color:#111111;font-size:21px;font-weight:800;letter-spacing:6px;line-height:28px;text-transform:uppercase;">NOWESTE</a>
            </td>
          </tr>

          <!-- Huvudinnehåll -->
          <tr>
            <td class="rc-pad" style="padding:34px 36px 32px 36px;background-color:#ffffff;">
              <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#71717a;">
                Registreringsbekräftelse
              </p>
              <h1 class="rc-h1" style="margin:0 0 16px 0;font-size:24px;line-height:32px;font-weight:700;color:#111111;letter-spacing:-0.2px;">
                ${escapeHtml(heading)}
              </h1>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:24px;color:#3f3f46;">
                ${escapeHtml(intro)}
              </p>

              <!-- Kontosammanfattning -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 26px 0;background-color:#fafafa;border:1px solid #e4e4e7;border-collapse:collapse;">
                <tr>
                  <td colspan="2" style="padding:12px 18px;background-color:#f4f4f5;border-bottom:1px solid #e4e4e7;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#27272a;">
                    Kontosammanfattning
                  </td>
                </tr>
                <tr>
                  <td class="rc-row-label" width="160" valign="top" style="padding:12px 18px 8px 18px;font-size:13px;line-height:20px;color:#71717a;">
                    Kontostatus
                  </td>
                  <td class="rc-row-value" valign="top" style="padding:12px 18px 8px 18px;font-size:13px;line-height:20px;font-weight:700;color:#065f46;">
                    Aktivt medlemskonto
                  </td>
                </tr>
                <tr>
                  <td class="rc-row-label" width="160" valign="top" style="padding:10px 18px 8px 18px;font-size:13px;line-height:20px;color:#71717a;border-top:1px solid #e4e4e7;">
                    Registrerad e-post
                  </td>
                  <td class="rc-row-value" valign="top" style="padding:10px 18px 8px 18px;font-size:13px;line-height:20px;font-weight:600;color:#111111;border-top:1px solid #e4e4e7;word-break:break-word;overflow-wrap:anywhere;">
                    ${escapeHtml(input.customerEmail)}
                  </td>
                </tr>
                <tr>
                  <td class="rc-row-label" width="160" valign="top" style="padding:10px 18px 12px 18px;font-size:13px;line-height:20px;color:#71717a;border-top:1px solid #e4e4e7;">
                    Medlemskap
                  </td>
                  <td class="rc-row-value" valign="top" style="padding:10px 18px 12px 18px;font-size:13px;line-height:20px;font-weight:500;color:#18181b;border-top:1px solid #e4e4e7;">
                    Noweste Medlem (Registrerad ${escapeHtml(registeredDateSv)})
                  </td>
                </tr>
              </table>

              <!-- Vad som ingår i kontot -->
              <p style="margin:0 0 12px 0;font-size:12px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:#111111;">
                Dina fördelar som registrerad kund
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 28px 0;border-collapse:collapse;">
                <tr>
                  <td style="padding:12px 0;border-top:1px solid #ececee;">
                    <div style="font-size:14px;font-weight:600;line-height:20px;color:#111111;">Snabbare kassa och samlad orderhistorik</div>
                    <div style="margin-top:3px;font-size:13px;line-height:20px;color:#52525b;">Få en tydlig översikt över dina köp, kvitton och sparade uppgifter på ett och samma ställe.</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;border-top:1px solid #ececee;">
                    <div style="font-size:14px;font-weight:600;line-height:20px;color:#111111;">Spårbara leveranser</div>
                    <div style="margin-top:3px;font-size:13px;line-height:20px;color:#52525b;">Följ din leverans direkt i ditt konto från beställning till utlämning.</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;border-top:1px solid #ececee;border-bottom:1px solid #ececee;">
                    <div style="font-size:14px;font-weight:600;line-height:20px;color:#111111;">Personliga inställningar och favoriter</div>
                    <div style="margin-top:3px;font-size:13px;line-height:20px;color:#52525b;">Spara produkter i din önskelista och hantera dina kontoinställningar när det passar dig.</div>
                  </td>
                </tr>
              </table>

              <!-- Primär CTA -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 26px 0;border-collapse:collapse;">
                <tr>
                  <td align="left">
                    <a href="${escapeHtml(ctaUrl)}" class="rc-btn" style="display:inline-block;background-color:#111111;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;padding:14px 28px;border-radius:3px;">
                      ${escapeHtml(ctaLabel)}
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="left" style="padding-top:12px;">
                    <a href="${escapeHtml(exploreUrl)}" style="font-size:13px;font-weight:600;color:#111111;text-decoration:underline;">
                      Utforska Noweste
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12.5px;line-height:20px;color:#71717a;">
                Har du inte registrerat detta konto själv? Kontakta vår kundservice på
                <a href="mailto:support@noweste.com" style="color:#111111;font-weight:600;text-decoration:underline;">support@noweste.com</a>
                så hjälper vi dig direkt.
              </p>
            </td>
          </tr>

          <!-- Stilren och kompakt företagsfooter utan extra logotyper -->
          <tr>
            <td class="rc-pad" style="padding:22px 36px 26px 36px;background-color:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;line-height:20px;color:#71717a;">
              <p style="margin:0 0 8px 0;color:#27272a;font-weight:600;">
                Noweste &nbsp;|&nbsp; <a href="${escapeHtml(cleanUrl)}" style="color:#27272a;text-decoration:none;">noweste.com</a> &nbsp;|&nbsp; <a href="mailto:support@noweste.com" style="color:#111111;text-decoration:underline;">support@noweste.com</a>
              </p>
              <p style="margin:0 0 10px 0;font-size:11.5px;line-height:22px;">
                <a href="${escapeHtml(cleanUrl)}/konto" style="color:#52525b;text-decoration:none;margin-right:14px;">Mitt konto</a>
                <a href="${escapeHtml(cleanUrl)}/orders" style="color:#52525b;text-decoration:none;margin-right:14px;">Mina beställningar</a>
                <a href="${escapeHtml(cleanUrl)}/contact" style="color:#52525b;text-decoration:none;margin-right:14px;">Kundservice</a>
                <a href="${escapeHtml(cleanUrl)}/terms" style="color:#52525b;text-decoration:none;margin-right:14px;">Villkor</a>
                <a href="${escapeHtml(cleanUrl)}/privacy" style="color:#52525b;text-decoration:none;">Integritetspolicy</a>
              </p>
              <p style="margin:0 0 8px 0;font-size:11px;line-height:18px;color:#71717a;">
                Detta är en automatisk registreringsbekräftelse skickad från <strong>noreply@noweste.com</strong> till <strong>${escapeHtml(input.customerEmail)}</strong>.
              </p>
              <p style="margin:0;font-size:11px;color:#a1a1aa;">
                &copy; 2024&ndash;${year} Noweste. Alla rättigheter förbehållna.
              </p>
            </td>
          </tr>
        </table>
        <!--[if (gte mso 9)|(IE)]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

    const text = [
      "NOWESTE — Registreringsbekräftelse",
      "",
      `Hej ${firstName},`,
      "",
      intro,
      "",
      "Kontosammanfattning:",
      "- Kontostatus: Aktivt medlemskonto",
      `- Registrerad e-post: ${input.customerEmail}`,
      `- Medlemskap: Noweste Medlem (Registrerad ${registeredDateSv})`,
      "",
      `${ctaLabel}: ${ctaUrl}`,
      `Utforska Noweste: ${exploreUrl}`,
      "",
      "Har du inte registrerat detta konto själv? Kontakta kundservice på support@noweste.com.",
      "",
      `© 2024–${year} Noweste · noweste.com`,
    ].join("\n");

    return { subject, html, text };
  }

  if (input.type === "welcome") {
    const cleanUrl = input.appUrl.replace(/\/+$/, "");
    const hasDualCoupons = Boolean(input.couponOffer && input.bonusCouponOffer);
    const highestPct = Math.max(
      input.couponOffer?.discountPercent ?? 0,
      input.bonusCouponOffer?.discountPercent ?? 0
    );
    const primaryOfferUrl = input.couponOffer
      ? buildCouponOfferUrl(cleanUrl, input.couponOffer.code, {
          offerPath: input.couponOffer.offerUrl,
          destination: "offer",
        })
      : `${cleanUrl}/products`;

    return buildResult({
      subject: hasDualCoupons
        ? `Upp till ${highestPct} % rabatt hos Noweste, ${firstName}`
        : input.couponOffer
          ? `${input.couponOffer.discountPercent} % RABATT – Din rabattkupong hos Noweste, ${firstName}`
          : `Välkommen till Noweste, ${firstName}`,
      preheader: hasDualCoupons
        ? `${input.couponOffer!.discountPercent} % & ${input.bonusCouponOffer!.discountPercent} % RABATT – dina personliga kuponger är redo nu.`
        : input.couponOffer
          ? `${input.couponOffer.discountPercent} % RABATT (${input.couponOffer.code}) – din personliga rabattkupong efter registreringen är redo nu.`
          : "Utvalda favoriter hos Noweste.",
      heroTone: "dark",
      heroBg: "#111111",
      heroTag:
        input.couponOffer?.campaignLabel?.toUpperCase() ||
        input.couponOffer?.categoryLabel?.toUpperCase() ||
        (highestPct > 0 ? `VÄLKOMSTERBJUDANDE · ${highestPct} % RABATT` : "NOWESTE"),
      heroTitle: hasDualCoupons
        ? `UPP TILL ${highestPct} % RABATT FÖR NYA MEDLEMMAR`
        : input.couponOffer
          ? `${input.couponOffer.discountPercent} % RABATT FÖR DIG`
          : `VÄLKOMMEN, ${firstName.toUpperCase()}`,
      heroSubtitle: hasDualCoupons
        ? "Dina personliga rabattkuponger är aktiva nu. Använd dem direkt i kassan innan tiden löper ut."
        : "Din aktuella rabattkupong är aktiv nu. Använd den direkt i kassan innan tiden löper ut.",
      intro: hasDualCoupons
        ? "Tack för att du skapade ett konto hos Noweste. Nedan hittar du dina personliga rabattkuponger tillsammans med aktuella produkter ur vårt sortiment."
        : "Tack för att du bekräftade din registrering hos Noweste. Nedan hittar du din personliga rabattkupong tillsammans med utvalda produkter ur vårt sortiment.",
      sectionTitle: "Utvalda favoriter",
      afterProductsHtml: renderCategoryQuickStripHtml(cleanUrl),
      ctaLabel: "SHOPPA MED KUPONG",
      ctaUrl: primaryOfferUrl,
      secondaryCta: {
        label: "SE ALLA ERBJUDANDEN",
        url: `${cleanUrl}/products?sale=true`,
      },
    });
  }

  if (input.type === "coupon_campaign") {
    const cleanUrl = input.appUrl.replace(/\/+$/, "");
    const pct = input.couponOffer?.discountPercent ?? 15;
    const primaryOfferUrl = input.couponOffer
      ? buildCouponOfferUrl(cleanUrl, input.couponOffer.code, {
          offerPath: input.couponOffer.offerUrl,
          destination: "offer",
        })
      : `${cleanUrl}/products?sale=true`;

    return buildResult({
      subject: `${pct} % RABATT – ${input.couponOffer?.categoryLabel || "Utvalda favoriter"} hos Noweste`,
      preheader: `${pct} % RABATT med din personliga kupong – aktivera direkt i kassan.`,
      heroTone: "light",
      heroBg: "#ffffff",
      heroTag:
        input.couponOffer?.campaignLabel || `TIDSBEGRÄNSAD KAMPANJ · ${pct} % RABATT`,
      heroTitle: `${pct} % RABATT JUST NU`,
      heroSubtitle: `${input.couponOffer?.categoryLabel || "Utvalda favoriter"} · Aktivera din personliga kupong innan kampanjen avslutas.`,
      intro:
        "Din personliga rabattkupong är redo att användas. Klicka på kupongen nedan för att aktivera rabatten automatiskt i butiken och kassan.",
      sectionTitle: input.couponOffer?.categoryLabel || "Utvalda favoriter",
      afterProductsHtml: renderCategoryQuickStripHtml(cleanUrl),
      ctaLabel: "ANVÄND KUPONG NU",
      ctaUrl: primaryOfferUrl,
      secondaryCta: {
        label: "TILL KUNDVAGNEN",
        url: input.couponOffer
          ? `${cleanUrl}/cart?coupon=${encodeURIComponent(input.couponOffer.code)}`
          : `${cleanUrl}/cart`,
      },
    });
  }

  if (input.type === "abandoned_cart") {
    const cleanUrl = input.appUrl.replace(/\/+$/, "");
    const cartUrl = input.couponOffer
      ? `${cleanUrl}/cart?coupon=${encodeURIComponent(input.couponOffer.code)}`
      : `${cleanUrl}/cart`;
    const hasCoupon = Boolean(input.couponOffer);

    return buildResult({
      subject: hasCoupon
        ? `Du glömde något i varukorgen – få ${input.couponOffer!.discountPercent} % RABATT hos Noweste`
        : `${firstName}, dina favoriter väntar kvar i varukorgen hos Noweste`,
      preheader: hasCoupon
        ? `Slutför ditt köp med ${input.couponOffer!.discountPercent} % RABATT innan erbjudandet löper ut.`
        : "Dina utvalda produkter ligger kvar i din varukorg hos Noweste.",
      heroTone: "light",
      heroBg: "#ffffff",
      heroTag: "DIN VARUKORG VÄNTAR",
      heroTitle: hasCoupon
        ? `SLUTFÖR DITT KÖP MED ${input.couponOffer!.discountPercent} % RABATT`
        : "DINA FAVORITER LIGGER KVAR",
      heroSubtitle:
        "Vi har sparat produkterna i din varukorg så att du enkelt kan fortsätta där du slutade.",
      intro: hasCoupon
        ? "Du lämnade kvar produkter i din varukorg. Vi har reserverat en tidsbegränsad rabattkupong som du kan aktivera direkt i kassan."
        : "Du lämnade kvar produkter i din varukorg hos Noweste. Klicka nedan för att återgå direkt till varukorgen och slutföra din beställning.",
      sectionTitle: "Produkterna i din varukorg",
      afterProductsHtml: renderCategoryQuickStripHtml(cleanUrl),
      ctaLabel: "GÅ TILL MIN VARUKORG",
      ctaUrl: cartUrl,
      secondaryCta: {
        label: "FORTSÄTT HANDLA",
        url: `${cleanUrl}/products`,
      },
    });
  }

  if (input.type === "login_member") {
    return buildResult({
      subject: `Välkommen tillbaka, ${firstName} – Utvalda förslag hos Noweste`,
      preheader: "Aktuella produktrekommendationer utvalda för dig som medlem.",
      heroTone: "light",
      heroBg: "#ffffff",
      heroTag: "FÖR DIG SOM MEDLEM",
      heroTitle: "VÄLKOMMEN TILLBAKA TILL NOWESTE",
      heroSubtitle:
        "Snabb åtkomst till dina beställningar, önskelista och aktuella favoriter.",
      intro:
        "Här är ett aktuellt urval av produkter från Nowestes sortiment utvalda för dig som registrerad medlem.",
      sectionTitle: "Utvalda förslag för dig",
      ctaLabel: "SE MINA FÖRMÅNER",
      ctaUrl: `${input.appUrl}/konto`,
    });
  }

  if (input.type === "post_purchase") {
    const orderRef = input.orderNumber?.trim();
    return buildResult({
      subject: orderRef
        ? `Tack för din beställning (${orderRef}) — Utvalda favoriter för dig`
        : `Tack för din beställning, ${firstName} — Utvalda favoriter för dig`,
      preheader:
        "Fler utvalda produkter från Nowestes sortiment som kompletterar ditt köp.",
      heroTone: "light",
      heroBg: "#ffffff",
      heroTag: "UTVALT EFTER DITT KÖP",
      heroTitle: "TACK FÖR DIN BESTÄLLNING",
      heroSubtitle: orderRef
        ? `Medan vi förbereder order ${orderRef} har vi valt ut några aktuella favoriter för dig.`
        : "Medan vi förbereder din beställning har vi valt ut några aktuella favoriter för dig.",
      intro:
        "Tack för att du handlade hos Noweste. Här är ett varierat urval av andra produkter ur vårt aktuella sortiment som kan passa dig.",
      sectionTitle: "Rekommenderat för dig",
      ctaLabel: "UTFORSKA FLER FAVORITER",
      ctaUrl: `${input.appUrl}/products`,
    });
  }

  if (input.type === "personal_reminder") {
    return buildResult({
      subject: `${firstName}, nya favoriter hos Noweste`,
      preheader: "En personlig påminnelse från Noweste med aktuella produkter.",
      heroTone: "light",
      heroBg: "#ffffff",
      heroTag: "PERSONLIG PÅMINNELSE",
      heroTitle: "DINA FAVORITER VÄNTAR",
      heroSubtitle: "Se din önskelista eller upptäck aktuella produkter i lager.",
      intro:
        "Här är en påminnelse om att kika in på din önskelista eller upptäcka ett nytt urval av aktuella produkter hos Noweste.",
      sectionTitle: "Rekommenderat för dig",
      ctaLabel: "TILL MIN ÖNSKELISTA",
      ctaUrl: `${input.appUrl}/wishlist`,
    });
  }

  if (effectiveTheme === "discounts" && showDiscounts) {
    return buildResult({
      subject: "Aktuella rabatter hos Noweste — Utvalda prissänkningar",
      preheader: "Verkliga prissänkningar på utvalda favoriter i lager just nu.",
      heroTone: "dark",
      heroBg: "#111111",
      heroTag: input.discountBadge?.trim() || "UTVALDA ERBJUDANDEN",
      heroTitle: "UTVALDA KAMPANJPRISER JUST NU",
      heroSubtitle:
        "Handplockade produkter med aktiva prissänkningar så långt lagret räcker.",
      intro:
        "Just nu har vi utvalda prissänkningar i Nowestes sortiment. Alla priser speglar butikens aktuella priser.",
      sectionTitle: "Aktuella rabatter",
      ctaLabel: "SHOPPA ERBJUDANDEN",
      ctaUrl: `${input.appUrl}/products?sale=true`,
    });
  }

  if (effectiveTheme === "new_arrivals") {
    return buildResult({
      subject: "Nyheter hos Noweste — Veckans senaste produkter",
      preheader: "Nya produkter har landat i sortimentet hos Noweste.",
      heroTone: "light",
      heroBg: "#ffffff",
      heroTag: "NYINKOMMET",
      heroTitle: "SENASTE NYHETERNA JUST NU",
      heroSubtitle: "Säsongens nya produkter i lager hos Noweste.",
      intro:
        "Vi har fyllt på butiken med nya produkter från flera kategorier. Upptäck det senaste i vårt sortiment.",
      sectionTitle: "Nyinkommet i sortimentet",
      ctaLabel: "UPPTÄCK NYHETER",
      ctaUrl: `${input.appUrl}/products?sort=new`,
    });
  }

  if (effectiveTheme === "popular") {
    return buildResult({
      subject: "Populärt just nu hos Noweste — Kundernas favoriter",
      preheader: "En varierad mix av populära produkter från flera kategorier.",
      heroTone: "light",
      heroBg: "#ffffff",
      heroTag: "POPULÄRT JUST NU",
      heroTitle: "KUNDERNAS FAVORITER",
      heroSubtitle: "Efterfrågade produkter och omtyckta val över hela butiken.",
      intro:
        "Här är ett aktuellt urval av populära produkter ur Nowestes sortiment.",
      sectionTitle: "Populära val just nu",
      ctaLabel: "SE POPULÄRA PRODUKTER",
      ctaUrl: `${input.appUrl}/products?featured=true`,
    });
  }

  return buildResult({
    subject: "Handplockat för dig från Noweste",
    preheader: "Varierade produktrekommendationer ur Nowestes aktuella sortiment.",
    heroTone: "light",
    heroBg: "#ffffff",
    heroTag: "UTVALT FÖR DIG",
    heroTitle: "INSPIRATION & REKOMMENDATIONER",
    heroSubtitle: "En ny mix av produkter från olika kategorier i vårt sortiment.",
    intro:
      "Vi har satt ihop ett nytt urval av aktuella produkter från Nowestes sortiment.",
    sectionTitle: "Rekommenderat för dig",
    ctaLabel: "SE HELA SORTIMENTET",
    ctaUrl: `${input.appUrl}/products`,
  });
}
