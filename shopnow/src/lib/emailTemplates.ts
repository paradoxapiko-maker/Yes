import type { Product } from "@/types";
import type { CouponVisualTheme } from "@/lib/coupons";
import {
  buildCouponImageUrl,
  buildCouponOfferUrl,
} from "@/lib/couponVisuals";
import { renderNowesteEmailLayout } from "@/lib/emailLayout";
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
  | "new_arrivals"
  | "promotions"
  | "personal_reminder"
  | "login_member"
  | "post_purchase";

export interface EmailCouponOffer {
  code: string;
  discountPercent: 15 | 20 | 30 | 40;
  maxDeductionSek: number;
  expiresAt?: string | null;
  campaignLabel?: string | null;
  categoryLabel?: string | null;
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
      <span style="display:inline-block;background:${bg};color:#ffffff;font-size:9px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;padding:2px 6px;">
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
          <td class="nw-stack" width="50%" valign="top" style="padding:7px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border:1px solid #e9e9ec;border-radius:10px;overflow:hidden;">
              <tr>
                <td style="background:#f5f5f7;padding:0;text-align:center;">
                  <a href="${href}" style="display:block;text-decoration:none;">
                    ${
                      item.imageUrl
                        ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" width="256" style="display:block;width:100%;height:245px;object-fit:cover;border:0;" />`
                        : `<div style="height:200px;line-height:200px;color:#8e8e93;font-size:12px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;">NOWESTE</div>`
                    }
                  </a>
                </td>
              </tr>
              <tr>
                <td style="padding:12px 12px 14px 12px;">
                  ${renderBadgeChipHtml(item, showDiscounts)}
                  ${
                    item.categoryName
                      ? `<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;color:#888890;margin-bottom:3px;font-weight:600;">${escapeHtml(item.categoryName)}</div>`
                      : ""
                  }
                  <a href="${href}" style="display:block;color:#111113;text-decoration:none;font-size:13.5px;font-weight:700;line-height:19px;min-height:38px;max-height:38px;overflow:hidden;">
                    ${escapeHtml(item.name)}
                  </a>
                  ${renderPriceRowHtml(item, showDiscounts)}
                  <div style="margin-top:11px;">
                    <a href="${href}" style="display:block;text-align:center;background-color:#111113;color:#ffffff;text-decoration:none;font-size:10.5px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:9px 12px;border-radius:6px;">
                      Se produkt &rarr;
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
      pair.length === 1 ? `${cells}<td class="nw-stack" width="50%" style="padding:7px;"></td>` : cells;
    rows.push(`<tr>${paddedCells}</tr>`);
  }

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:12px 0 10px 0;">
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
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:12px 0 10px 0;background:#ffffff;border:1px solid #e6e6e9;border-radius:10px;overflow:hidden;">
      <tr>
        <td style="padding:0;text-align:center;background:#f4f4f6;">
          <a href="${heroHref}" style="display:block;text-decoration:none;">
            ${
              hero.imageUrl
                ? `<img src="${escapeHtml(hero.imageUrl)}" alt="${escapeHtml(hero.name)}" width="548" style="display:block;width:100%;max-height:360px;object-fit:cover;border:0;" />`
                : `<div style="height:220px;line-height:220px;color:#8e8e93;font-size:13px;font-weight:600;letter-spacing:1.2px;">NOWESTE</div>`
            }
          </a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:18px 22px 20px 22px;">
          ${renderBadgeChipHtml(hero, showDiscounts)}
          ${
            hero.categoryName
              ? `<div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#888890;margin-bottom:4px;font-weight:600;">${escapeHtml(hero.categoryName)}</div>`
              : ""
          }
          <a href="${heroHref}" style="display:block;color:#111113;text-decoration:none;font-size:17px;font-weight:800;line-height:23px;">
            ${escapeHtml(hero.name)}
          </a>
          ${renderPriceRowHtml(hero, showDiscounts, "large")}
          <div style="margin-top:14px;">
            <a href="${heroHref}" style="display:inline-block;background-color:#111113;color:#ffffff;text-decoration:none;font-size:11px;font-weight:800;letter-spacing:1.1px;text-transform:uppercase;padding:10px 24px;border-radius:6px;">
              Se produkten &rarr;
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
        <td class="nw-stack" width="46%" valign="top" style="background:#f5f5f7;padding:0;">
          <a href="${href}" style="display:block;text-decoration:none;">
            ${
              item.imageUrl
                ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" width="248" style="display:block;width:100%;height:220px;object-fit:cover;border:0;" />`
                : `<div style="height:220px;line-height:220px;text-align:center;color:#8e8e93;font-size:12px;font-weight:600;letter-spacing:1px;">NOWESTE</div>`
            }
          </a>
        </td>
      `;
      const textCell = `
        <td class="nw-stack" width="54%" valign="middle" style="padding:18px 20px;background:#ffffff;">
          ${renderBadgeChipHtml(item, showDiscounts)}
          ${
            item.categoryName
              ? `<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;color:#888890;margin-bottom:4px;font-weight:600;">${escapeHtml(item.categoryName)}</div>`
              : ""
          }
          <a href="${href}" style="display:block;color:#111113;text-decoration:none;font-size:15px;font-weight:700;line-height:21px;">
            ${escapeHtml(item.name)}
          </a>
          ${renderPriceRowHtml(item, showDiscounts)}
          <div style="margin-top:14px;">
            <a href="${href}" style="display:inline-block;background:#111113;color:#ffffff;text-decoration:none;font-size:10.5px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:9px 18px;border-radius:6px;">
              Upptäck &rarr;
            </a>
          </div>
        </td>
      `;

      return `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 12px 0;border:1px solid #e9e9ec;border-radius:10px;overflow:hidden;background:#ffffff;">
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
  const expiryText = formatCouponExpirySv(coupon.expiresAt);
  const label = coupon.campaignLabel?.trim() || "TIDSBEGRÄNSAD KUPONG";
  const categoryLabel = coupon.categoryLabel?.trim();

  const accentBg =
    coupon.visualTheme === "candlelight"
      ? "#b45309"
      : coupon.visualTheme === "emerald_fresh"
        ? "#0f766e"
        : coupon.discountPercent >= 40
          ? "#be123c"
          : coupon.discountPercent >= 30
            ? "#d9480f"
            : coupon.discountPercent >= 20
              ? "#fa6338"
              : "#111113";
  const ctaBg = variant === "bonus" ? "#fa6338" : "#111113";
  const altText = `${coupon.discountPercent} % rabatt hos Noweste (−${coupon.maxDeductionSek} kr) · Kod: ${coupon.code}${expiryText ? ` · Gäller t.o.m. ${expiryText}` : ""}`;

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:12px 0 18px 0;border:2px solid ${accentBg};border-radius:12px;overflow:hidden;background-color:#ffffff;">
      <tr>
        <td style="padding:0;background-color:#111113;text-align:center;">
          <a href="${escapeHtml(offerClickUrl)}" style="display:block;text-decoration:none;">
            <img src="${escapeHtml(couponImageUrl)}" alt="${escapeHtml(altText)}" width="548" style="display:block;width:100%;height:auto;border:0;" />
          </a>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 14px;background-color:#fafafa;border-top:2px dashed ${accentBg};">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td class="nw-stack" valign="middle" style="padding:2px 8px 2px 0;text-align:left;">
                <div style="font-size:10px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:${accentBg};">
                  ${escapeHtml(categoryLabel ? `${categoryLabel} · ${label}` : label)}
                </div>
                <div style="margin-top:4px;font-size:13px;font-weight:800;color:#111113;">
                  <span style="display:inline-block;background-color:#111113;color:#ffffff;padding:2px 7px;border-radius:4px;font-size:12px;font-weight:900;margin-right:6px;">${coupon.discountPercent} %</span>
                  <span style="color:${accentBg};font-weight:900;margin-right:6px;">−${coupon.maxDeductionSek} kr</span>
                  <span style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:14px;letter-spacing:1.4px;background:#ffffff;border:1px solid #d4d4d8;padding:2px 7px;border-radius:4px;">${escapeHtml(coupon.code)}</span>
                </div>
                <div style="margin-top:4px;font-size:11px;font-weight:600;color:#52525b;">
                  ${expiryText ? `T.o.m. ${escapeHtml(expiryText)}` : "Begränsad tid"}${coupon.minOrderSek && coupon.minOrderSek > 0 ? ` · Min. ${Math.ceil(coupon.minOrderSek)} kr` : ""}
                </div>
              </td>
              <td class="nw-stack" valign="middle" align="right" style="padding:4px 0 2px 0;white-space:nowrap;">
                <a href="${escapeHtml(offerClickUrl)}" class="nw-btn" style="display:inline-block;background-color:${ctaBg};color:#ffffff;text-decoration:none;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:10px 16px;border-radius:6px;">
                  Aktivera kupong &rarr;
                </a>
                <div style="margin-top:5px;text-align:right;">
                  <a href="${escapeHtml(cartApplyUrl)}" style="font-size:10.5px;font-weight:700;color:#52525b;text-decoration:underline;">
                    Direkt till kundvagn &rarr;
                  </a>
                </div>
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
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0 6px 0;">
      <tr>
        <td align="center" style="padding:14px 12px;background-color:#fafafa;border:1px solid #ececef;border-radius:8px;">
          <div style="font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#71717a;margin-bottom:10px;">
            Snabbgenvägar till Noweste
          </div>
          <a href="${escapeHtml(cleanUrl)}/products?sort=new" style="display:inline-block;margin:3px 4px;padding:7px 14px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:999px;font-size:11px;font-weight:700;color:#111113;text-decoration:none;">Nyheter</a>
          <a href="${escapeHtml(cleanUrl)}/products?featured=true" style="display:inline-block;margin:3px 4px;padding:7px 14px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:999px;font-size:11px;font-weight:700;color:#111113;text-decoration:none;">Toppsäljare</a>
          <a href="${escapeHtml(cleanUrl)}/products?sale=true" style="display:inline-block;margin:3px 4px;padding:7px 14px;background-color:#fff5f2;border:1px solid #fdba74;border-radius:999px;font-size:11px;font-weight:700;color:#ea580c;text-decoration:none;">Erbjudanden</a>
          <a href="${escapeHtml(cleanUrl)}/kategorier" style="display:inline-block;margin:3px 4px;padding:7px 14px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:999px;font-size:11px;font-weight:700;color:#111113;text-decoration:none;">Alla kategorier</a>
        </td>
      </tr>
    </table>
  `;
}

function renderShell(params: {
  preheader: string;
  heroBg: string;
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
      return `• ${p.name} — ${priceText} (${appUrl}/products/${p.slug})`;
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
    "vän";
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
      <div style="margin:16px 0 20px 0;padding:18px;background:#fff5f2;border:2px dashed #fa6338;border-radius:10px;text-align:center;">
        <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#fa6338;text-transform:uppercase;">
          ${escapeHtml(input.discountBadge || "EXKLUSIV KAMPANJKOD")}
        </div>
        <div style="margin-top:6px;font-size:24px;font-weight:900;letter-spacing:3px;color:#111113;font-family:'SFMono-Regular',Consolas,Menlo,monospace;">
          ${escapeHtml(input.promoCode.trim())}
        </div>
      </div>
    `
      : "";

  const formatSingleCouponPlainText = (
    offer: EmailCouponOffer,
    label: string
  ): string =>
    `${label}: ${offer.discountPercent} % rabatt (−${offer.maxDeductionSek} kr)\nKod: ${offer.code}${formatCouponExpirySv(offer.expiresAt) ? ` · Gäller t.o.m. ${formatCouponExpirySv(offer.expiresAt)}` : ""}\nAktivera: ${buildCouponOfferUrl(input.appUrl, offer.code, { offerPath: offer.offerUrl, destination: "offer" })}\n`;

  const couponPlainText = input.couponOffer
    ? `${formatSingleCouponPlainText(input.couponOffer, "Rabattkupong")}${
        input.bonusCouponOffer
          ? `\n${formatSingleCouponPlainText(input.bonusCouponOffer, "Bonuskupong")}`
          : ""
      }`
    : input.promoCode?.trim()
      ? `Kampanjkod: ${input.promoCode.trim()}\n`
      : "";

  const sectionColor = showDiscounts || Boolean(input.couponOffer) ? "#fa6338" : "#111113";

  const buildResult = (defaults: {
    subject: string;
    preheader: string;
    heroBg: string;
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
      <p style="margin:0 0 10px 0;font-size:15px;line-height:23px;color:#111113;">
        Hej <strong>${escapeHtml(firstName)}</strong>,
      </p>
      <p style="margin:0 0 16px 0;font-size:14px;line-height:22px;color:#4b4b52;">
        ${escapeHtml(intro)}
      </p>
      ${defaults.extraBodyHtml || ""}
      ${couponBlockHtml}
      ${
        products.length > 0
          ? `<div style="margin:22px 0 6px 0;text-align:center;">
              <span style="display:inline-block;font-size:10px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${sectionColor};margin-bottom:4px;">UTVALT FRÅN NOWESTE</span>
              <h2 style="margin:0;font-size:18px;font-weight:900;letter-spacing:0.2px;color:#111113;">${escapeHtml(sectionTitle)}</h2>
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
      text: `Hej ${firstName}!\n\n${intro}\n${couponPlainText}\n${productsText ? `${sectionTitle}:\n${productsText}\n\n` : ""}${ctaLabel}: ${ctaUrl}${defaults.transactional ? "" : `\n\nAvregistrera: ${input.unsubscribeUrl}`}`,
    };
  };

  if (input.type === "registration_confirmation") {
    const cleanUrl = input.appUrl.replace(/\/+$/, "");
    const registeredDateSv = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Europe/Stockholm",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const extraBodyHtml = `
      <!-- Kontosammanfattning -->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fafafa;border:1px solid #e6e6e9;border-radius:10px;overflow:hidden;margin:0 0 20px 0;">
        <tr>
          <td style="padding:14px 18px;background-color:#111113;color:#ffffff;font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;">
            Kontosammanfattning · Noweste
          </td>
        </tr>
        <tr>
          <td style="padding:16px 18px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:13px;line-height:22px;color:#27272a;">
              <tr>
                <td style="padding:5px 0;color:#71717a;width:150px;">Kontostatus</td>
                <td style="padding:5px 0;font-weight:700;">
                  <span style="display:inline-block;background-color:#e9f8ef;color:#007d49;border:1px solid #bfe8cf;border-radius:999px;padding:1px 10px;font-size:11px;font-weight:800;letter-spacing:0.4px;">&#10003; Aktivt medlemskonto</span>
                </td>
              </tr>
              <tr>
                <td style="padding:5px 0;color:#71717a;border-top:1px solid #efefef;">Registrerad e-post</td>
                <td style="padding:5px 0;font-weight:700;color:#111113;border-top:1px solid #efefef;">${escapeHtml(input.customerEmail)}</td>
              </tr>
              <tr>
                <td style="padding:5px 0;color:#71717a;border-top:1px solid #efefef;">Medlemskap</td>
                <td style="padding:5px 0;font-weight:600;color:#111113;border-top:1px solid #efefef;">Noweste Medlem (Registrerad ${escapeHtml(registeredDateSv)})</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <!-- Dina medlemsförmåner -->
      <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#111113;margin:0 0 10px 0;">
        Dina fördelar som registrerad kund
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px 0;">
        <tr>
          <td class="nw-stack" width="33%" valign="top" style="padding:0 5px 8px 0;">
            <div style="background-color:#ffffff;border:1px solid #e9e9ec;border-radius:8px;padding:13px 12px;height:100%;">
              <div style="font-size:12px;font-weight:800;color:#111113;margin-bottom:4px;">Snabbare kassa</div>
              <div style="font-size:11.5px;line-height:17px;color:#62626a;">Smidigare köp och sparad orderhistorik på ett ställe.</div>
            </div>
          </td>
          <td class="nw-stack" width="33%" valign="top" style="padding:0 5px 8px 5px;">
            <div style="background-color:#ffffff;border:1px solid #e9e9ec;border-radius:8px;padding:13px 12px;height:100%;">
              <div style="font-size:12px;font-weight:800;color:#111113;margin-bottom:4px;">Spårbara leveranser</div>
              <div style="font-size:11.5px;line-height:17px;color:#62626a;">Följ varje steg av din leverans direkt i ditt konto.</div>
            </div>
          </td>
          <td class="nw-stack" width="34%" valign="top" style="padding:0 0 8px 5px;">
            <div style="background-color:#ffffff;border:1px solid #e9e9ec;border-radius:8px;padding:13px 12px;height:100%;">
              <div style="font-size:12px;font-weight:800;color:#111113;margin-bottom:4px;">Personliga förmåner</div>
              <div style="font-size:11.5px;line-height:17px;color:#62626a;">Spara favoriter i din önskelista och ta del av medlemserbjudanden.</div>
            </div>
          </td>
        </tr>
      </table>

      <p style="margin:0;font-size:12px;line-height:19px;color:#71717a;">
        Har du inte registrerat detta konto själv? Kontakta vår kundservice direkt på
        <a href="mailto:support@noweste.com" style="color:#111113;font-weight:600;text-decoration:underline;">support@noweste.com</a>
        så hjälper vi dig omgående.
      </p>
    `;

    return buildResult({
      subject: `Välkommen till Noweste, ${firstName}! – Registreringsbekräftelse`,
      preheader:
        "Välkommen till Noweste! Ditt konto är nu aktivt och redo att användas.",
      heroBg: "linear-gradient(135deg,#0f0f10 0%,#26262b 100%)",
      heroTag: "✓ VÄLKOMMEN TILL NOWESTE",
      heroTitle: `VÄLKOMMEN, ${firstName.toUpperCase()}!`,
      heroSubtitle:
        "Ditt personliga Noweste-konto är nu skapat och redo att användas.",
      intro:
        "Välkommen till Noweste! Ditt konto är registrerat och klart att använda.",
      extraBodyHtml,
      sectionTitle: "",
      ctaLabel: "LOGGA IN PÅ MITT KONTO",
      ctaUrl: `${cleanUrl}/auth/login`,
      secondaryCta: {
        label: "UTFORSKA NOWESTE",
        url: `${cleanUrl}/products`,
      },
      transactional: true,
    });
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
          ? `${input.couponOffer.discountPercent} % rabatt hos Noweste, ${firstName}`
          : `Välkommen till Noweste, ${firstName}`,
      preheader: hasDualCoupons
        ? `${input.couponOffer!.discountPercent} % & ${input.bonusCouponOffer!.discountPercent} % rabattkuponger redo nu.`
        : input.couponOffer
          ? `${input.couponOffer.discountPercent} % rabatt (−${input.couponOffer.maxDeductionSek} kr) redo nu.`
          : "Utvalda favoriter hos Noweste.",
      heroBg: "linear-gradient(135deg,#111113 0%,#c2410c 55%,#fa6338 100%)",
      heroTag:
        input.couponOffer?.categoryLabel?.toUpperCase() ||
        (highestPct > 0 ? `UPP TILL ${highestPct} % RABATT` : "NOWESTE"),
      heroTitle:
        highestPct > 0
          ? `UPP TILL ${highestPct} % RABATT`
          : `VÄLKOMMEN, ${firstName.toUpperCase()}`,
      heroSubtitle: "Klicka på en kupong för direkt rabatt i butiken.",
      intro: "Välj din kupong och shoppa direkt.",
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
    const ded = input.couponOffer?.maxDeductionSek ?? 2;
    const heroBgByPct: Record<number, string> = {
      15: "linear-gradient(135deg,#111113 0%,#333338 100%)",
      20: "linear-gradient(125deg,#fa6338 0%,#ea580c 100%)",
      30: "linear-gradient(125deg,#c2410c 0%,#e11d48 100%)",
      40: "linear-gradient(125deg,#be123c 0%,#7c3aed 100%)",
    };
    const primaryOfferUrl = input.couponOffer
      ? buildCouponOfferUrl(cleanUrl, input.couponOffer.code, {
          offerPath: input.couponOffer.offerUrl,
          destination: "offer",
        })
      : `${cleanUrl}/products?sale=true`;

    return buildResult({
      subject: `${pct} % rabatt (−${ded} kr) – ${input.couponOffer?.categoryLabel || "Utvalda favoriter"} hos Noweste`,
      preheader: `${pct} % rabattkupong (−${ded} kr) – aktivera med ett klick.`,
      heroBg: heroBgByPct[pct] ?? heroBgByPct[15],
      heroTag:
        input.couponOffer?.campaignLabel || `TIDSBEGRÄNSAD KUPONG · ${pct} %`,
      heroTitle: `${pct} % RABATT JUST NU`,
      heroSubtitle: `${input.couponOffer?.categoryLabel || "Utvalda favoriter"} · Direkt avdrag i kassan.`,
      intro: "Klicka på kupongen nedan för att aktivera rabatten direkt.",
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

  if (input.type === "login_member") {
    return buildResult({
      subject: `Välkommen tillbaka, ${firstName}! Nya förslag väntar`,
      preheader: "Varierade produktrekommendationer utvalda för dig som medlem.",
      heroBg: "linear-gradient(135deg,#111111 0%,#3a3a3a 100%)",
      heroTag: "FÖR DIG SOM MEDLEM",
      heroTitle: "VÄLKOMMEN TILLBAKA TILL NOWESTE",
      heroSubtitle:
        "Snabb åtkomst till dina beställningar, önskelista och nya favoriter.",
      intro:
        "Kul att se dig inloggad! Här är ett fräscht urval av produkter från Nowestes sortiment utvalda för dig som registrerad kund.",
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
        : `Tack för din beställning, ${firstName}! Här är fler favoriter`,
      preheader:
        "Inspireras av fler utvalda produkter som passar efter ditt senaste köp hos Noweste.",
      heroBg: "linear-gradient(135deg,#111111 0%,#2d2d2d 100%)",
      heroTag: "UTVALT EFTER DITT KÖP",
      heroTitle: "TACK FÖR DIN BESTÄLLNING",
      heroSubtitle: orderRef
        ? `Medan vi gör i ordning order ${orderRef} har vi samlat några varierade favoriter åt dig.`
        : "Medan vi förbereder ditt paket har vi samlat några varierade favoriter åt dig.",
      intro:
        "Vi hoppas att du blir riktigt nöjd med ditt köp! Här är ett personligt, varierat urval av andra produkter från Nowestes sortiment som du kanske också gillar.",
      sectionTitle: "Rekommenderat för dig",
      ctaLabel: "UTFORSKA FLER FAVORITER",
      ctaUrl: `${input.appUrl}/products`,
    });
  }

  if (input.type === "personal_reminder") {
    return buildResult({
      subject: `${firstName}, upptäck nya favoriter hos Noweste`,
      preheader: "En personlig påminnelse från Noweste — kika in på nya favoriter!",
      heroBg: "linear-gradient(135deg,#222222 0%,#52525b 100%)",
      heroTag: "PERSONLIG PÅMINNELSE",
      heroTitle: "DINA FAVORITER VÄNTAR PÅ DIG",
      heroSubtitle: "Säkra dina favoriter innan de säljer slut.",
      intro:
        "Vi ville bara skicka en vänlig påminnelse om att kika in på din önskelista eller utforska ett nytt urval av produkter i butiken.",
      sectionTitle: "Rekommenderat för dig",
      ctaLabel: "TILL MIN ÖNSKELISTA",
      ctaUrl: `${input.appUrl}/wishlist`,
    });
  }

  if (effectiveTheme === "discounts" && showDiscounts) {
    return buildResult({
      subject: "Aktuella rabatter hos Noweste — Utvalda prissänkningar",
      preheader: "Verkliga prissänkningar på utvalda favoriter i lager just nu.",
      heroBg: "linear-gradient(125deg,#fa6338 0%,#e21882 100%)",
      heroTag: input.discountBadge?.trim() || "UTVALDA ERBJUDANDEN",
      heroTitle: "UTVALDA KAMPANJPRISER JUST NU",
      heroSubtitle:
        "Handplockade produkter med riktiga, aktiva rabatter så långt lagret räcker.",
      intro:
        "Just nu har vi utvalda prissänkningar i Nowestes sortiment. Alla priser speglar butikens verkliga priser just nu.",
      sectionTitle: "Aktuella rabatter",
      ctaLabel: "SHOPPA ERBJUDANDEN",
      ctaUrl: `${input.appUrl}/products?sale=true`,
    });
  }

  if (effectiveTheme === "new_arrivals") {
    return buildResult({
      subject: "Nyheter hos Noweste — Se veckans senaste produkter",
      preheader: "Helt nya produkter har landat hos Noweste — se nyheterna först!",
      heroBg: "linear-gradient(135deg,#4c1d95 0%,#7c3aed 100%)",
      heroTag: "NYINKOMMET",
      heroTitle: "SENASTE NYHETERNA JUST NU",
      heroSubtitle: "Säsongens fräschaste stilar, direkt till din inkorg.",
      intro:
        "Vi har fyllt på butiken med nya produkter från flera kategorier! Upptäck de senaste nyheterna innan favoriterna tar slut.",
      sectionTitle: "Nyinkommet i sortimentet",
      ctaLabel: "UPPTÄCK NYHETER",
      ctaUrl: `${input.appUrl}/products?sort=new`,
    });
  }

  if (effectiveTheme === "popular") {
    return buildResult({
      subject: "Populärt just nu hos Noweste — Kundernas favoriter",
      preheader: "En varierad mix av populära produkter från flera kategorier.",
      heroBg: "linear-gradient(135deg,#0f766e 0%,#0891b2 100%)",
      heroTag: "POPULÄRT JUST NU",
      heroTitle: "KUNDERNAS FAVORITER",
      heroSubtitle: "Trendande produkter och omtyckta val över hela butiken.",
      intro:
        "Här är en handplockad blandning av populära produkter från Nowestes sortiment — varierad så varje utskick känns nytt.",
      sectionTitle: "Populära val just nu",
      ctaLabel: "SE POPULÄRA PRODUKTER",
      ctaUrl: `${input.appUrl}/products?featured=true`,
    });
  }

  // recommendations (default & safe fallback when no active discounts exist)
  return buildResult({
    subject: "Handplockat för dig från Noweste",
    preheader: "Varierade produktrekommendationer ur Nowestes aktuella sortiment.",
    heroBg: "linear-gradient(135deg,#111111 0%,#2d2d2d 100%)",
    heroTag: "UTVALT FÖR DIG",
    heroTitle: "INSPIRATION & REKOMMENDATIONER",
    heroSubtitle: "En ny mix av produkter från olika kategorier — för dig.",
    intro:
      "Vi har satt ihop ett nytt urval av produkter från Nowestes sortiment som du kanske gillar — med fräscha förslag i varje mejl.",
    sectionTitle: "Rekommenderat för dig",
    ctaLabel: "SE HELA SORTIMENTET",
    ctaUrl: `${input.appUrl}/products`,
  });
}
