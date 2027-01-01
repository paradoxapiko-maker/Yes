import crypto from "crypto";
import { db } from "@/lib/db";
import { getProductsServer } from "@/lib/catalog";
import { isHiddenTestProductSlug } from "@/lib/hiddenProducts";
import { diversifyProducts } from "@/lib/productVariation";
import type { Product } from "@/types";

export type EmailContentTheme =
  | "recommendations"
  | "popular"
  | "new_arrivals"
  | "discounts";

export type EmailLayoutVariant =
  | "grid_2col"
  | "featured_hero"
  | "lookbook_split";

export type EmailRequestType =
  | "auto"
  | "welcome"
  | "registration_confirmation"
  | "coupon_campaign"
  | "abandoned_cart"
  | "new_arrivals"
  | "promotions"
  | "personal_reminder"
  | "login_member"
  | "post_purchase"
  | "recommendations"
  | "popular";

export interface EmailCopyVariant {
  key: string;
  subject: string;
  preheader: string;
  heroBg: string;
  heroTag: string;
  heroTitle: string;
  heroSubtitle: string;
  intro: string;
  sectionTitle: string;
  ctaLabel: string;
  ctaPath: string;
}

export interface VerifiedDiscountInfo {
  isDiscounted: boolean;
  discountPercent: number | null;
}

export interface SelectedEmailProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_price: number | null;
  imageUrl: string | null;
  categoryName: string | null;
  isDiscounted: boolean;
  discountPercent: number | null;
  badgeLabel: string | null;
}

export interface EmailHistorySnapshot {
  recentThemes: EmailContentTheme[];
  recentLayoutVariants: EmailLayoutVariant[];
  recentCopyVariants: string[];
  recentProductIds: Set<string>;
  recentProductSlugs: Set<string>;
  recentPromoCodes: Set<string>;
  lastDiscountSentAt: string | null;
  sendsSinceLastDiscount: number;
  /** Senaste utskickstidpunkt (ms) per produkt-ID för att prioritera minst nyligen visade produkter. */
  productLastSentAt?: ReadonlyMap<string, number>;
  /** Produkt-ID:n som skickades i allra senaste utskicket (undviks alltid i direkt efterföljande utskick). */
  lastDispatchProductIds?: ReadonlySet<string>;
}

export interface CustomerInterestSignals {
  preferredCategorySlugs?: readonly string[];
  viewedProductIds?: readonly string[];
  purchasedCategorySlugs?: readonly string[];
  purchasedProductIds?: readonly string[];
}

export interface SelectRecommendationsInput {
  requestedType: EmailRequestType;
  catalog: readonly Product[];
  popularCounts?: ReadonlyMap<string, number>;
  history?: EmailHistorySnapshot;
  customerInterest?: CustomerInterestSignals;
  desiredCount?: number;
  promoCode?: string;
  discountBadge?: string;
  nowMs?: number;
  preferVariationIndex?: number;
  excludeProductIds?: ReadonlySet<string>;
  /** Valfri kategorislug från aktiv rabattkupong för extra relevans i produkturvalet. */
  couponCategorySlug?: string | null;
  /** Valfri lista med produkt-ID:n som en produktbegränsad rabattkupong gäller för. */
  allowedProductIds?: readonly string[];
}

export interface SelectRecommendationsResult {
  requestedType: EmailRequestType;
  resolvedTheme: EmailContentTheme;
  layoutVariant: EmailLayoutVariant;
  copyVariant: EmailCopyVariant;
  showDiscounts: boolean;
  discountFallback: boolean;
  fallbackReason:
    | "no_active_discounts"
    | "discount_cooldown"
    | "promo_code_reused"
    | null;
  verifiedDiscountCount: number;
  maxDiscountPercent: number | null;
  promoCodeToShow: string | null;
  products: SelectedEmailProduct[];
}

export const DISCOUNT_MIN_GAP_SENDS = 2; // Minst 2 andra utskick mellan rabattutskick
export const DISCOUNT_MIN_COOLDOWN_MS = 5 * 24 * 60 * 60 * 1000; // Minst 5 dagar mellan rabattutskick
export const PRODUCT_REPEAT_COOLDOWN_DAYS = 30;
export const PROMO_REPEAT_COOLDOWN_DAYS = 21;
export const NEW_ARRIVAL_MAX_AGE_DAYS = 45;

const LAYOUT_VARIANTS: readonly EmailLayoutVariant[] = [
  "grid_2col",
  "featured_hero",
  "lookbook_split",
];

const ROTATION_ORDER: readonly EmailContentTheme[] = [
  "recommendations",
  "new_arrivals",
  "popular",
  "discounts",
];

const globalForRecs = globalThis as typeof globalThis & {
  __emailProductHistoryReady?: boolean;
};

/**
 * Ensures the additive `email_product_history` table exists for tracking which
 * products, themes, and promo codes have already been sent.
 *
 * Inputs: none.
 * Output: Promise<void>.
 * Failure modes: throws if the database connection fails.
 */
export async function ensureEmailProductHistoryTable(): Promise<void> {
  if (globalForRecs.__emailProductHistoryReady) return;

  await db.execute(`
    CREATE TABLE IF NOT EXISTS email_product_history (
      id TEXT PRIMARY KEY,
      campaign_id TEXT,
      recipient_key TEXT NOT NULL DEFAULT '__global__',
      theme TEXT NOT NULL,
      layout_variant TEXT,
      copy_variant TEXT,
      product_id TEXT NOT NULL,
      product_slug TEXT NOT NULL,
      is_discounted INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT,
      sent_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_email_product_history_recipient_sent
    ON email_product_history (recipient_key, sent_at DESC)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_email_product_history_product
    ON email_product_history (product_slug, sent_at DESC)
  `);

  globalForRecs.__emailProductHistoryReady = true;
}

/**
 * Evaluates whether a product has a real, active, verified price discount.
 * Never returns true for missing, zero, negative, out-of-stock, inactive,
 * or hidden test products, or rounding artifacts below 1%.
 *
 * Inputs: `product` (`Product`).
 * Output: `{ isDiscounted, discountPercent }`.
 * Failure modes: none (pure function).
 */
export function getVerifiedDiscountInfo(
  product: Pick<
    Product,
    "price" | "compare_price" | "stock" | "is_active" | "slug"
  >
): VerifiedDiscountInfo {
  if (
    product.is_active === 0 ||
    !Number.isFinite(product.stock) ||
    product.stock <= 0 ||
    isHiddenTestProductSlug(product.slug)
  ) {
    return { isDiscounted: false, discountPercent: null };
  }

  const price = product.price;
  const comparePrice = product.compare_price;

  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    typeof comparePrice !== "number" ||
    !Number.isFinite(comparePrice) ||
    comparePrice <= price
  ) {
    return { isDiscounted: false, discountPercent: null };
  }

  const discountPercent = Math.round(
    ((comparePrice - price) / comparePrice) * 100
  );
  if (discountPercent < 1) {
    return { isDiscounted: false, discountPercent: null };
  }

  return { isDiscounted: true, discountPercent };
}

/**
 * Returns true if a product is eligible to appear in marketing emails
 * (active, in stock, positive price, and not a hidden test product).
 *
 * Inputs: `product` (`Product`).
 * Output: boolean.
 * Failure modes: none (pure function).
 */
export function isEligibleEmailProduct(product: Product): boolean {
  if (product.is_active === 0) return false;
  if (!Number.isFinite(product.stock) || product.stock <= 0) return false;
  if (!Number.isFinite(product.price) || product.price <= 0) return false;
  if (!product.slug || isHiddenTestProductSlug(product.slug)) return false;
  return true;
}

function getBestImageUrl(product: Product): string | null {
  const valid = product.images?.find(
    (img) =>
      img.url &&
      /^https?:\/\//i.test(img.url) &&
      !img.url.includes("picsum.photos")
  )?.url;
  return valid ?? null;
}

function toSelectedEmailProduct(
  product: Product,
  options: { showDiscounts: boolean; theme: EmailContentTheme }
): SelectedEmailProduct {
  const discount = getVerifiedDiscountInfo(product);
  const exposeDiscount = options.showDiscounts && discount.isDiscounted;

  let badgeLabel: string | null = null;
  if (exposeDiscount && discount.discountPercent) {
    badgeLabel = `-${discount.discountPercent}%`;
  } else if (options.theme === "new_arrivals") {
    badgeLabel = "NYHET";
  } else if (options.theme === "popular") {
    badgeLabel = "POPULÄR";
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    compare_price: exposeDiscount ? product.compare_price : null,
    imageUrl: getBestImageUrl(product),
    categoryName: product.category?.name ?? null,
    isDiscounted: exposeDiscount,
    discountPercent: exposeDiscount ? discount.discountPercent : null,
    badgeLabel,
  };
}

function pickVariantExcludingRecent<T extends { key?: string } | string>(
  pool: readonly T[],
  recent: readonly string[],
  preferIndex?: number
): T {
  if (pool.length === 1) return pool[0];

  const getKey = (item: T): string =>
    typeof item === "string" ? item : item.key ?? "";

  if (
    typeof preferIndex === "number" &&
    Number.isFinite(preferIndex) &&
    preferIndex >= 0
  ) {
    return pool[Math.floor(preferIndex) % pool.length];
  }

  const lastKey = recent[0];
  const recentSet = new Set(recent.slice(0, Math.max(1, pool.length - 1)));
  const fresh = pool.filter((item) => !recentSet.has(getKey(item)));
  if (fresh.length > 0) {
    return fresh[0];
  }
  const notLast = pool.filter((item) => getKey(item) !== lastKey);
  return notLast[0] ?? pool[0];
}

function buildCopyVariants(
  theme: EmailContentTheme,
  maxDiscountPercent: number | null,
  discountBadge?: string
): EmailCopyVariant[] {
  const cleanBadge = discountBadge?.trim();

  if (theme === "discounts") {
    const dynamicSaving = maxDiscountPercent
      ? `Spara upp till ${maxDiscountPercent}%`
      : "Aktuella kampanjpriser";
    return [
      {
        key: "disc_flash",
        subject: `${dynamicSaving} på utvalda favoriter hos Noweste`,
        preheader: `${dynamicSaving} på riktiga kampanjvaror i lager just nu.`,
        heroBg: "#111111",
        heroTag: cleanBadge || "UTVALDA ERBJUDANDEN",
        heroTitle: dynamicSaving.toUpperCase(),
        heroSubtitle:
          "Handplockade produkter med sänkt pris just nu — gäller så långt lagret räcker.",
        intro:
          "Vi har valt ut några av de mest intressanta produkterna i Nowestes sortiment som har ett verkligt, aktivt kampanjpris just nu.",
        sectionTitle: "Aktuella rabatter just nu",
        ctaLabel: "SHOPPA ERBJUDANDEN",
        ctaPath: "/products?sale=true",
      },
      {
        key: "disc_curated",
        subject: `Veckans utvalda prissänkningar – ${dynamicSaving}`,
        preheader: "Begränsat urval med aktuella rabatter från Nowestes sortiment.",
        heroBg: "#111111",
        heroTag: cleanBadge || "KAMPANJURVAL",
        heroTitle: "RÄTT PRIS PÅ RÄTT FAVORITER",
        heroSubtitle:
          "Utvalda erbjudanden utplockade för dig — bara aktuella rabatter med korrekta priser.",
        intro:
          "I det här utskicket lyfter vi fram ett urval av produkter som faktiskt är prissänkta i butiken just nu.",
        sectionTitle: "Verifierade kampanjpriser",
        ctaLabel: "SE ALLA ERBJUDANDEN",
        ctaPath: "/products?sale=true",
      },
      {
        key: "disc_weekend",
        subject: `Extra bra priser idag: ${dynamicSaving} hos Noweste`,
        preheader: "Ta en titt på våra aktuella prissänkningar innan favoriterna tar slut.",
        heroBg: "#111111",
        heroTag: cleanBadge || "AKTUELLA PRISSÄNKNINGAR",
        heroTitle: "PASSA PÅ MEDAN LAGRET RÄCKER",
        heroSubtitle:
          "En mix av kategorier med riktiga rabatter — fri frakt över 390 kr.",
        intro:
          "Här är dagens utvalda rabatter ur vårt aktiva sortiment. Priserna speglar alltid butikens verkliga priser just nu.",
        sectionTitle: "Prissänkta favoriter",
        ctaLabel: "UPPTÄCK KAMPANJEN",
        ctaPath: "/products?sale=true",
      },
    ];
  }

  if (theme === "new_arrivals") {
    return [
      {
        key: "new_fresh",
        subject: "Nyheter hos Noweste — Upptäck det senaste i butiken",
        preheader: "Fräscha nyheter från flera kategorier har landat hos Noweste.",
        heroBg: "#ffffff",
        heroTag: "NYINKOMMET",
        heroTitle: "SENASTE NYHETERNA JUST NU",
        heroSubtitle:
          "En varierad mix av nyanlända stilar och produkter — direkt till din inkorg.",
        intro:
          "Vi har fyllt på sortimentet med nya favoriter. Här är ett blandat urval av det senaste som precis landat i butiken.",
        sectionTitle: "Nyinkommet i sortimentet",
        ctaLabel: "UPPTÄCK NYHETER",
        ctaPath: "/products?sort=new",
      },
      {
        key: "new_drop",
        subject: "Nytt i lager: Säsongens färskaste favoriter",
        preheader: "Kika in på de senaste produkterna innan de blir utsålda.",
        heroBg: "#ffffff",
        heroTag: "NYTT SLÄPP",
        heroTitle: "FRÄSCHA FAVORITER I LAGER",
        heroSubtitle:
          "Noga utvalda nyheter från Nowestes senaste uppdateringar.",
        intro:
          "Dags för något nytt! Vi har valt ut helt nya produkter som du inte sett i våra tidigare utskick.",
        sectionTitle: "Veckans nya produkter",
        ctaLabel: "SE NYHETERNA",
        ctaPath: "/products?sort=new",
      },
      {
        key: "new_style",
        subject: "Har du sett veckans nyheter hos Noweste?",
        preheader: "Inspiration från flera kategorier i vårt senaste sortiment.",
        heroBg: "#ffffff",
        heroTag: "SENASTE INSPIRATIONEN",
        heroTitle: "NYTT & INSPIRERANDE",
        heroSubtitle:
          "Upptäck nya kombinationer och vardagsfavoriter i olika kategorier.",
        intro:
          "Här får du en snabb förhandstitt på nyheterna i sortimentet — varierat utvalda så varje mejl bjuder på ny inspiration.",
        sectionTitle: "Nya favoriter att upptäcka",
        ctaLabel: "UTFORSKA NYHETER",
        ctaPath: "/products?sort=new",
      },
    ];
  }

  if (theme === "popular") {
    return [
      {
        key: "pop_bestsellers",
        subject: "Populärt just nu hos Noweste — Favoriterna alla kollar på",
        preheader: "Se en varierad mix av våra mest populära produkter just nu.",
        heroBg: "#ffffff",
        heroTag: "POPULÄRT JUST NU",
        heroTitle: "KUNDERNAS FAVORITER",
        heroSubtitle:
          "En noggrant varierad lista med omtyckta produkter över flera kategorier.",
        intro:
          "Nyfiken på vad som sticker ut i butiken? Vi har samlat ett urval av populära favoriter som vi inte tipsat om nyligen.",
        sectionTitle: "Populära val just nu",
        ctaLabel: "SE POPULÄRA PRODUKTER",
        ctaPath: "/products?featured=true",
      },
      {
        key: "pop_trending",
        subject: "Veckans mest omtyckta produkter i butiken",
        preheader: "Trendande produkter från olika kategorier hos Noweste.",
        heroBg: "#ffffff",
        heroTag: "TRENDING",
        heroTitle: "DET MEST EFTERFRÅGADE",
        heroSubtitle:
          "Handplockat från vårt populäraste sortiment — alltid uppdaterat.",
        intro:
          "Vi har valt ut produkter som fortsätter att väcka uppmärksamhet i butiken, mixade från olika kategorier för en fräsch överblick.",
        sectionTitle: "Topplista just nu",
        ctaLabel: "UTFORSKA TOPPLISTAN",
        ctaPath: "/products?featured=true",
      },
      {
        key: "pop_editors",
        subject: "Upptäck favoriterna som sticker ut hos Noweste",
        preheader: "Varierade storsäljare och trendande val från hela sortimentet.",
        heroBg: "#ffffff",
        heroTag: "REDAKTIONENS VAL",
        heroTitle: "STILSÄKRA FAVORITER",
        heroSubtitle:
          "Upptäck populära nyckelprodukter med snabb och spårbar leverans.",
        intro:
          "Den här gången fokuserar vi på säkra kort och omtyckta favoriter ur vårt sortiment — utan att upprepa förra utskicket.",
        sectionTitle: "Omtyckta produkter",
        ctaLabel: "SHOPPA FAVORITER",
        ctaPath: "/products?featured=true",
      },
    ];
  }

  // recommendations (vanliga produktrekommendationer)
  return [
    {
      key: "rec_curated",
      subject: "Handplockat för dig från Noweste",
      preheader: "Varierade produktrekommendationer ur Nowestes aktuella sortiment.",
      heroBg: "#ffffff",
      heroTag: "UTVALT FÖR DIG",
      heroTitle: "INSPIRATION & REKOMMENDATIONER",
      heroSubtitle:
        "En ny mix av produkter från olika kategorier — speciellt sammansatt för dig.",
      intro:
        "Vi har plockat ihop ett fräscht urval av produkter från Nowestes sortiment som du kanske gillar — med nya förslag varje gång.",
      sectionTitle: "Rekommenderat för dig",
      ctaLabel: "SE HELA SORTIMENTET",
      ctaPath: "/products",
    },
    {
      key: "rec_mix",
      subject: "Dagens inspiration: Nya produktförslag från Noweste",
      preheader: "En varierad blandning av stil, funktion och vardagsfavoriter.",
      heroBg: "#ffffff",
      heroTag: "DAGENS MIX",
      heroTitle: "NÅGOT NYTT ATT UPPTÄCKA",
      heroSubtitle:
        "Utforska en handplockad blandning från flera delar av butiken.",
      intro:
        "Ingen gillar när varje mejl ser likadant ut. Här är ett helt nytt urval av produkter utvalda för att inspirera dig idag.",
      sectionTitle: "Utvalda rekommendationer",
      ctaLabel: "UTFORSKA BUTIKEN",
      ctaPath: "/products",
    },
    {
      key: "rec_style",
      subject: "Utforska en ny mix av favoriter hos Noweste",
      preheader: "Våra senaste produktförslag anpassade för variation och relevans.",
      heroBg: "#ffffff",
      heroTag: "PERSONLIG MIX",
      heroTitle: "FRÄSCHA FÖRSLAG I BUTIKEN",
      heroSubtitle:
        "Alltid aktuella priser, varierade kategorier och fri frakt över 390 kr.",
      intro:
        "Här kommer veckans varierade produktförslag — en noggrann blandning av stilar och kategorier ur vårt aktiva lager.",
      sectionTitle: "Förslag ur sortimentet",
      ctaLabel: "BLÄDDRA BLAND PRODUKTER",
      ctaPath: "/products",
    },
  ];
}

function emptyHistory(): EmailHistorySnapshot {
  return {
    recentThemes: [],
    recentLayoutVariants: [],
    recentCopyVariants: [],
    recentProductIds: new Set<string>(),
    recentProductSlugs: new Set<string>(),
    recentPromoCodes: new Set<string>(),
    lastDiscountSentAt: null,
    sendsSinceLastDiscount: Number.POSITIVE_INFINITY,
    productLastSentAt: new Map<string, number>(),
    lastDispatchProductIds: new Set<string>(),
  };
}

/**
 * Loads recent email send history from `email_campaigns` and `email_product_history`
 * to enforce discount cooldowns and avoid repeating products, offers, or layouts.
 *
 * Inputs: `recipientKey` (`"__global__"` for campaigns or user id/email), optional `nowMs`,
 * optional `additionalRecipientKeys` (e.g. `["__global__"]` so broadcast sends are also
 * remembered for an individual recipient).
 * Output: `EmailHistorySnapshot`.
 * Failure modes: returns an empty history snapshot if tables cannot be read.
 */
export async function loadEmailHistorySnapshot(
  recipientKey = "__global__",
  nowMs = Date.now(),
  options?: { additionalRecipientKeys?: readonly string[] }
): Promise<EmailHistorySnapshot> {
  try {
    await ensureEmailProductHistoryTable();

    const productCutoffIso = new Date(
      nowMs - PRODUCT_REPEAT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();
    const promoCutoffIso = new Date(
      nowMs - PROMO_REPEAT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    const keys = Array.from(
      new Set(
        [recipientKey, ...(options?.additionalRecipientKeys ?? [])]
          .map((k) => k.trim())
          .filter(Boolean)
      )
    );
    const keyPlaceholders = keys.map(() => "?").join(", ");

    const [prodRes, campRes] = await Promise.all([
      db.execute({
        sql: `
          SELECT product_id, product_slug, theme, layout_variant, copy_variant, is_discounted, promo_code, sent_at
          FROM email_product_history
          WHERE recipient_key IN (${keyPlaceholders}) AND sent_at >= ?
          ORDER BY sent_at DESC
          LIMIT 300
        `,
        args: [...keys, productCutoffIso],
      }),
      db.execute({
        sql: `
          SELECT type, content_theme, layout_variant, copy_variant, promo_code, has_real_discounts, created_at
          FROM email_campaigns
          ORDER BY created_at DESC
          LIMIT 15
        `,
        args: [],
      }).catch(() => ({ rows: [] as Record<string, unknown>[] })),
    ]);

    const recentProductIds = new Set<string>();
    const recentProductSlugs = new Set<string>();
    const recentPromoCodes = new Set<string>();
    const recentThemes: EmailContentTheme[] = [];
    const recentLayoutVariants: EmailLayoutVariant[] = [];
    const recentCopyVariants: string[] = [];
    const productLastSentAt = new Map<string, number>();
    const lastDispatchProductIds = new Set<string>();
    let latestBatchTimestamp: string | null = null;

    for (const row of prodRes.rows) {
      const pid = String(row.product_id ?? "").trim();
      const slug = String(row.product_slug ?? "").trim();
      const sentAt = String(row.sent_at ?? "");
      const sentMs = Date.parse(sentAt);
      const promo =
        typeof row.promo_code === "string" && row.promo_code.trim()
          ? row.promo_code.trim().toUpperCase()
          : null;

      if (sentAt && latestBatchTimestamp === null) {
        latestBatchTimestamp = sentAt;
      }

      if (pid) {
        recentProductIds.add(pid);
        if (Number.isFinite(sentMs)) {
          const prev = productLastSentAt.get(pid);
          if (prev === undefined || sentMs > prev) {
            productLastSentAt.set(pid, sentMs);
          }
        }
        if (latestBatchTimestamp && sentAt === latestBatchTimestamp) {
          lastDispatchProductIds.add(pid);
        }
      }
      if (slug) recentProductSlugs.add(slug);
      if (promo && sentAt >= promoCutoffIso) recentPromoCodes.add(promo);
    }

    let lastDiscountSentAt: string | null = null;
    let sendsSinceLastDiscount = 0;
    let foundDiscount = false;

    const validThemes = new Set<EmailContentTheme>([
      "recommendations",
      "popular",
      "new_arrivals",
      "discounts",
    ]);
    const validLayouts = new Set<EmailLayoutVariant>(LAYOUT_VARIANTS);

    const campRows = campRes.rows as Array<Record<string, unknown>>;
    for (const row of campRows) {
      const rawTheme = String(row.content_theme ?? row.type ?? "");
      const mappedTheme: EmailContentTheme | null = validThemes.has(
        rawTheme as EmailContentTheme
      )
        ? (rawTheme as EmailContentTheme)
        : rawTheme === "promotions"
          ? "discounts"
          : rawTheme === "personal_reminder"
            ? "recommendations"
            : null;
      if (mappedTheme) recentThemes.push(mappedTheme);

      const rawLayout = String(row.layout_variant ?? "");
      if (validLayouts.has(rawLayout as EmailLayoutVariant)) {
        recentLayoutVariants.push(rawLayout as EmailLayoutVariant);
      }

      const rawCopy = String(row.copy_variant ?? "").trim();
      if (rawCopy) recentCopyVariants.push(rawCopy);

      const promo =
        typeof row.promo_code === "string" && row.promo_code.trim()
          ? row.promo_code.trim().toUpperCase()
          : null;
      const createdAt = String(row.created_at ?? "");
      if (promo && createdAt >= promoCutoffIso) {
        recentPromoCodes.add(promo);
      }

      const hadDiscount =
        Number(row.has_real_discounts ?? 0) === 1 || mappedTheme === "discounts";
      if (!foundDiscount) {
        if (hadDiscount) {
          foundDiscount = true;
          lastDiscountSentAt = createdAt || null;
        } else {
          sendsSinceLastDiscount += 1;
        }
      }
    }

    if (!foundDiscount) {
      sendsSinceLastDiscount = Number.POSITIVE_INFINITY;
    }

    return {
      recentThemes,
      recentLayoutVariants,
      recentCopyVariants,
      recentProductIds,
      recentProductSlugs,
      recentPromoCodes,
      lastDiscountSentAt,
      sendsSinceLastDiscount,
      productLastSentAt,
      lastDispatchProductIds,
    };
  } catch (error) {
    console.error("Failed to load email history snapshot:", error);
    return emptyHistory();
  }
}

/**
 * Records the products and theme sent in an email to prevent repetition in
 * future automated sends.
 *
 * Inputs: campaign/recipient metadata and selected products.
 * Output: Promise<void>.
 * Failure modes: logs an error without throwing if history insert fails.
 */
export async function recordEmailProductHistory(params: {
  campaignId?: string | null;
  recipientKey?: string;
  theme: EmailContentTheme;
  layoutVariant: EmailLayoutVariant;
  copyVariant: string;
  products: readonly SelectedEmailProduct[];
  promoCode?: string | null;
}): Promise<void> {
  if (params.products.length === 0) return;

  try {
    await ensureEmailProductHistoryTable();
    const sentAt = new Date().toISOString();
    const recipientKey = params.recipientKey?.trim() || "__global__";
    const normalizedPromo = params.promoCode?.trim().toUpperCase() || null;

    for (const product of params.products) {
      await db.execute({
        sql: `
          INSERT INTO email_product_history
            (id, campaign_id, recipient_key, theme, layout_variant, copy_variant, product_id, product_slug, is_discounted, promo_code, sent_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          `ehist-${crypto.randomUUID().slice(0, 12)}`,
          params.campaignId ?? null,
          recipientKey,
          params.theme,
          params.layoutVariant,
          params.copyVariant,
          product.id,
          product.slug,
          product.isDiscounted ? 1 : 0,
          normalizedPromo,
          sentAt,
        ],
      });
    }
  } catch (error) {
    console.error("Failed to record email product history:", error);
  }
}

/**
 * Fetches real product purchase counts from `order_items` so popular emails
 * reflect actual demand when order history exists.
 *
 * Inputs: none.
 * Output: Map from `product_id` to total quantity ordered.
 * Failure modes: returns an empty map on error.
 */
export async function getPopularProductOrderCounts(): Promise<
  Map<string, number>
> {
  const counts = new Map<string, number>();
  try {
    const res = await db.execute(`
      SELECT product_id, SUM(quantity) AS total_qty
      FROM order_items
      GROUP BY product_id
    `);
    for (const row of res.rows) {
      const pid = String(row.product_id ?? "").trim();
      const qty = Number(row.total_qty ?? 0);
      if (pid && Number.isFinite(qty) && qty > 0) {
        counts.set(pid, qty);
      }
    }
  } catch {
    // Gracefully fall back to featured/catalog diversity if order_items cannot be read
  }
  return counts;
}

/**
 * Fetches the full active visible catalog without `catalog.ts`'s `sale`
 * fallback, ensuring discount filtering is 100% truthful.
 *
 * Inputs: optional `limit` (default 400).
 * Output: eligible `Product[]`.
 * Failure modes: returns `[]` and logs an error if catalog loading fails.
 */
export async function fetchEligibleEmailCatalog(
  limit = 400
): Promise<Product[]> {
  try {
    const products = await getProductsServer({
      sale: false,
      featured: false,
      sort: "new",
      limit,
    });
    return products.filter(isEligibleEmailProduct);
  } catch (error) {
    console.error("Failed to fetch eligible email catalog:", error);
    return [];
  }
}

function isDiscountCooldownActive(
  history: EmailHistorySnapshot,
  nowMs: number
): boolean {
  if (history.sendsSinceLastDiscount < DISCOUNT_MIN_GAP_SENDS) {
    return true;
  }
  if (history.lastDiscountSentAt) {
    const lastMs = Date.parse(history.lastDiscountSentAt);
    if (Number.isFinite(lastMs) && nowMs - lastMs < DISCOUNT_MIN_COOLDOWN_MS) {
      return true;
    }
  }
  return false;
}

function splitFreshAndSeen(
  pool: readonly Product[],
  history: EmailHistorySnapshot
): { fresh: Product[]; seen: Product[] } {
  const fresh: Product[] = [];
  const seen: Product[] = [];
  for (const product of pool) {
    if (
      history.recentProductIds.has(product.id) ||
      history.recentProductSlugs.has(product.slug)
    ) {
      seen.push(product);
    } else {
      fresh.push(product);
    }
  }
  return { fresh, seen };
}

function sortByImagePreference(products: readonly Product[]): Product[] {
  const withImg: Product[] = [];
  const withoutImg: Product[] = [];
  for (const p of products) {
    if (getBestImageUrl(p)) withImg.push(p);
    else withoutImg.push(p);
  }
  return [...withImg, ...withoutImg];
}

function pickNextAutoTheme(params: {
  history: EmailHistorySnapshot;
  hasRealDiscounts: boolean;
  discountOnCooldown: boolean;
}): { theme: EmailContentTheme; fallbackReason: SelectRecommendationsResult["fallbackReason"] } {
  const { history, hasRealDiscounts, discountOnCooldown } = params;
  const lastTheme = history.recentThemes[0];

  const eligibleThemes: EmailContentTheme[] = ROTATION_ORDER.filter((t) => {
    if (t === "discounts") {
      return hasRealDiscounts && !discountOnCooldown;
    }
    return true;
  });

  if (lastTheme) {
    const lastIdx = ROTATION_ORDER.indexOf(lastTheme);
    for (let offset = 1; offset <= ROTATION_ORDER.length; offset++) {
      const candidate =
        ROTATION_ORDER[(lastIdx + offset) % ROTATION_ORDER.length];
      if (eligibleThemes.includes(candidate)) {
        return {
          theme: candidate,
          fallbackReason:
            candidate !== "discounts" &&
            !hasRealDiscounts &&
            ROTATION_ORDER[(lastIdx + 1) % ROTATION_ORDER.length] === "discounts"
              ? "no_active_discounts"
              : null,
        };
      }
    }
  }

  return {
    theme: eligibleThemes[0] ?? "recommendations",
    fallbackReason: hasRealDiscounts ? null : "no_active_discounts",
  };
}

function scoreProductForCustomerInterest(
  product: Product,
  interest?: CustomerInterestSignals,
  popularCounts?: ReadonlyMap<string, number>,
  couponContext?: {
    couponCategorySlug?: string | null;
    allowedProductIds?: ReadonlySet<string>;
  }
): number {
  let score = 0;
  const catSlug = product.category?.slug?.trim().toLowerCase() ?? "";

  if (
    couponContext?.allowedProductIds &&
    couponContext.allowedProductIds.has(product.id)
  ) {
    score += 20;
  }

  if (
    couponContext?.couponCategorySlug &&
    catSlug &&
    catSlug === couponContext.couponCategorySlug.trim().toLowerCase()
  ) {
    score += 6;
  }

  if (interest) {
    const preferredCats = interest.preferredCategorySlugs ?? [];
    const catRank = preferredCats.indexOf(catSlug);
    if (catRank >= 0) {
      score += Math.max(12 - catRank * 2, 4);
    }

    const viewedIds = interest.viewedProductIds ?? [];
    const viewRank = viewedIds.indexOf(product.id);
    if (viewRank >= 0) {
      score += Math.max(10 - viewRank, 3);
    }

    const purchasedCats = interest.purchasedCategorySlugs ?? [];
    if (catSlug && purchasedCats.includes(catSlug)) {
      score += 5;
    }
  }

  if (popularCounts) {
    score += Math.min(popularCounts.get(product.id) ?? 0, 10) * 0.5;
  }
  if (product.is_featured === 1) {
    score += 1;
  }
  if (getVerifiedDiscountInfo(product).isDiscounted) {
    score += 0.75;
  }

  return score;
}

/**
 * Roterar en redan rankad och kategorivarierad produktlista baserat på `variationIndex`
 * så att på varandra följande utskick eller förhandsvisningar alltid lyfter fram olika
 * relevanta produkter i stället för att visa samma topp-produkter varje gång.
 */
function rotateForVariation(
  items: readonly Product[],
  desiredCount: number,
  variationIndex?: number
): Product[] {
  if (
    items.length <= desiredCount ||
    typeof variationIndex !== "number" ||
    !Number.isFinite(variationIndex) ||
    variationIndex <= 0
  ) {
    return [...items];
  }
  const offset = (Math.floor(variationIndex) * desiredCount) % items.length;
  if (offset === 0) return [...items];
  return [...items.slice(offset), ...items.slice(0, offset)];
}

/**
 * När hela katalogen redan har visats inom historikfönstret ordnas tidigare visade
 * produkter med minst nyligen skickade produkter först, och produkter från det allra
 * senaste utskicket sist, så två utskick i rad aldrig visar samma produkter.
 */
function orderSeenLeastRecentlyUsed(
  seen: readonly Product[],
  history: EmailHistorySnapshot,
  scoreFn: (product: Product) => number,
  variationIndex?: number
): Product[] {
  if (seen.length <= 1) return [...seen];

  const lastBatch = history.lastDispatchProductIds;
  const lastSentMap = history.productLastSentAt;

  const sorted = sortByImagePreference(seen).sort((a, b) => {
    const aInLast = lastBatch?.has(a.id) ? 1 : 0;
    const bInLast = lastBatch?.has(b.id) ? 1 : 0;
    if (aInLast !== bInLast) return aInLast - bInLast;

    const aSent = lastSentMap?.get(a.id) ?? 0;
    const bSent = lastSentMap?.get(b.id) ?? 0;
    if (aSent !== bSent) return aSent - bSent;

    return scoreFn(b) - scoreFn(a);
  });

  if (
    (!lastSentMap || lastSentMap.size === 0) &&
    typeof variationIndex === "number" &&
    variationIndex > 0
  ) {
    return rotateForVariation(sorted, Math.min(4, sorted.length), variationIndex);
  }
  return sorted;
}

function diversifyPreservingRank(
  ranked: readonly Product[],
  desiredCount: number
): Product[] {
  if (ranked.length <= 1) return [...ranked];
  const picked: Product[] = [];
  const pickedIds = new Set<string>();
  const usedCategories = new Set<string>();

  // Första varvet: ta högsta poäng per unik kategori i exakt prioritetsordning
  for (const product of ranked) {
    if (picked.length >= desiredCount) break;
    if (pickedIds.has(product.id)) continue;
    const catKey = (
      product.category?.slug ||
      product.category?.name ||
      "ovrigt"
    )
      .trim()
      .toLowerCase();
    if (!usedCategories.has(catKey)) {
      picked.push(product);
      pickedIds.add(product.id);
      usedCategories.add(catKey);
    }
  }

  // Andra varvet: fyll resterande platser i prioritetsordning om färre unika kategorier finns
  for (const product of ranked) {
    if (picked.length >= desiredCount) break;
    if (pickedIds.has(product.id)) continue;
    picked.push(product);
    pickedIds.add(product.id);
  }

  return picked;
}

function pickVariedRankedSlice(
  ranked: readonly Product[],
  desiredCount: number,
  variationIndex?: number
): Product[] {
  if (ranked.length === 0) return [];
  if (
    typeof variationIndex === "number" &&
    Number.isFinite(variationIndex) &&
    variationIndex > 0 &&
    ranked.length > desiredCount
  ) {
    const fullDiversified = diversifyPreservingRank(ranked, ranked.length);
    const rotated = rotateForVariation(
      fullDiversified,
      desiredCount,
      variationIndex
    );
    return diversifyPreservingRank(rotated, desiredCount);
  }
  return diversifyPreservingRank(ranked, desiredCount);
}

function selectProductsForTheme(params: {
  theme: EmailContentTheme;
  eligibleCatalog: readonly Product[];
  discountedProducts: readonly Product[];
  popularCounts: ReadonlyMap<string, number>;
  history: EmailHistorySnapshot;
  customerInterest?: CustomerInterestSignals;
  desiredCount: number;
  nowMs: number;
  preferVariationIndex?: number;
  couponCategorySlug?: string | null;
  allowedProductIds?: readonly string[];
}): Product[] {
  const {
    theme,
    eligibleCatalog,
    discountedProducts,
    popularCounts,
    history,
    customerInterest,
    desiredCount,
    nowMs,
    preferVariationIndex,
    couponCategorySlug,
    allowedProductIds,
  } = params;

  const allowedSet =
    allowedProductIds && allowedProductIds.length > 0
      ? new Set(allowedProductIds.map((id) => id.trim()).filter(Boolean))
      : undefined;
  const couponContext = {
    couponCategorySlug: couponCategorySlug?.trim() || null,
    allowedProductIds: allowedSet,
  };

  const nonDiscounted = eligibleCatalog.filter(
    (p) => !getVerifiedDiscountInfo(p).isDiscounted
  );
  const standardPool =
    nonDiscounted.length >= desiredCount ? nonDiscounted : [...eligibleCatalog];

  if (theme === "discounts") {
    const { fresh, seen } = splitFreshAndSeen(discountedProducts, history);
    const discountScore = (p: Product) =>
      (getVerifiedDiscountInfo(p).discountPercent ?? 0) +
      (allowedSet?.has(p.id) ? 50 : 0);
    const orderedFresh = sortByImagePreference(fresh).sort(
      (a, b) => discountScore(b) - discountScore(a)
    );
    const orderedSeen = orderSeenLeastRecentlyUsed(
      seen,
      history,
      discountScore,
      preferVariationIndex
    );
    const freshDiv = rotateForVariation(
      diversifyProducts(orderedFresh, { granularity: "broad", windowSize: 3 }),
      desiredCount,
      preferVariationIndex
    );
    const seenDiv = diversifyPreservingRank(orderedSeen, desiredCount);
    return [...freshDiv, ...seenDiv].slice(0, desiredCount);
  }

  if (theme === "new_arrivals") {
    const cutoffMs = nowMs - NEW_ARRIVAL_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
    const recentFirst = [...standardPool].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
    const trulyRecent = recentFirst.filter((p) => {
      const ts = Date.parse(p.created_at);
      return Number.isFinite(ts) && ts >= cutoffMs;
    });
    const basePool =
      trulyRecent.length >= desiredCount ? trulyRecent : recentFirst.slice(0, 80);
    const { fresh, seen } = splitFreshAndSeen(basePool, history);
    const prioritizedFresh = rotateForVariation(
      diversifyProducts(sortByImagePreference(fresh), {
        granularity: "broad",
        windowSize: 4,
      }),
      desiredCount,
      preferVariationIndex
    );
    const prioritizedSeen = diversifyPreservingRank(
      orderSeenLeastRecentlyUsed(
        seen,
        history,
        (p) => Date.parse(p.created_at) || 0,
        preferVariationIndex
      ),
      desiredCount
    );
    return [...prioritizedFresh, ...prioritizedSeen].slice(0, desiredCount);
  }

  if (theme === "popular") {
    const ranked = [...standardPool].sort((a, b) => {
      const qtyDiff =
        (popularCounts.get(b.id) ?? 0) - (popularCounts.get(a.id) ?? 0);
      if (qtyDiff !== 0) return qtyDiff;
      const featDiff = (b.is_featured ?? 0) - (a.is_featured ?? 0);
      if (featDiff !== 0) return featDiff;
      return b.created_at.localeCompare(a.created_at);
    });
    const topSlice = ranked.slice(0, Math.max(desiredCount * 10, 60));
    const { fresh, seen } = splitFreshAndSeen(topSlice, history);
    if (popularCounts.size > 0) {
      const freshPicked = pickVariedRankedSlice(
        sortByImagePreference(fresh),
        desiredCount,
        preferVariationIndex
      );
      if (freshPicked.length >= desiredCount) return freshPicked;
      const seenOrdered = orderSeenLeastRecentlyUsed(
        seen,
        history,
        (p) => popularCounts.get(p.id) ?? 0,
        preferVariationIndex
      );
      const seenPicked = diversifyPreservingRank(
        seenOrdered,
        desiredCount - freshPicked.length
      );
      return [...freshPicked, ...seenPicked].slice(0, desiredCount);
    }
    const freshDiv = rotateForVariation(
      diversifyProducts(sortByImagePreference(fresh), {
        granularity: "broad",
        windowSize: 4,
      }),
      desiredCount,
      preferVariationIndex
    );
    const seenDiv = diversifyPreservingRank(
      orderSeenLeastRecentlyUsed(
        seen,
        history,
        (p) => p.is_featured ?? 0,
        preferVariationIndex
      ),
      desiredCount
    );
    return [...freshDiv, ...seenDiv].slice(0, desiredCount);
  }

  // recommendations: prioritera kundens intressen, kupongens relevans och tidigare aktivitet,
  // men variera alltid urvalet och undvik nyligen skickade produkter
  const hasPersonalSignals = Boolean(
    (customerInterest &&
      ((customerInterest.preferredCategorySlugs?.length ?? 0) > 0 ||
        (customerInterest.viewedProductIds?.length ?? 0) > 0 ||
        (customerInterest.purchasedCategorySlugs?.length ?? 0) > 0)) ||
      Boolean(couponContext.couponCategorySlug) ||
      Boolean(couponContext.allowedProductIds && couponContext.allowedProductIds.size > 0)
  );

  const { fresh, seen } = splitFreshAndSeen(standardPool, history);

  if (hasPersonalSignals) {
    const interestScore = (p: Product) =>
      scoreProductForCustomerInterest(
        p,
        customerInterest,
        popularCounts,
        couponContext
      );
    const rankByInterest = (items: Product[]) =>
      sortByImagePreference(items).sort(
        (a, b) => interestScore(b) - interestScore(a)
      );
    const freshPicked = pickVariedRankedSlice(
      rankByInterest(fresh),
      desiredCount,
      preferVariationIndex
    );
    if (freshPicked.length >= desiredCount) return freshPicked;
    const seenOrdered = orderSeenLeastRecentlyUsed(
      seen,
      history,
      interestScore,
      preferVariationIndex
    );
    const seenPicked = diversifyPreservingRank(
      seenOrdered,
      desiredCount - freshPicked.length
    );
    return [...freshPicked, ...seenPicked].slice(0, desiredCount);
  }

  // Fallback när kunddata saknas: prioritera populära produkter och utvalda favoriter med variation
  if (popularCounts.size > 0) {
    const popScore = (p: Product) =>
      (popularCounts.get(p.id) ?? 0) * 2 + (p.is_featured ?? 0);
    const rankByPopularity = (items: Product[]) =>
      sortByImagePreference(items).sort((a, b) => {
        const popDiff = (popularCounts.get(b.id) ?? 0) - (popularCounts.get(a.id) ?? 0);
        if (popDiff !== 0) return popDiff;
        const featDiff = (b.is_featured ?? 0) - (a.is_featured ?? 0);
        if (featDiff !== 0) return featDiff;
        return 0;
      });
    const freshPicked = pickVariedRankedSlice(
      rankByPopularity(fresh),
      desiredCount,
      preferVariationIndex
    );
    if (freshPicked.length >= desiredCount) return freshPicked;
    const seenOrdered = orderSeenLeastRecentlyUsed(
      seen,
      history,
      popScore,
      preferVariationIndex
    );
    const seenPicked = diversifyPreservingRank(
      seenOrdered,
      desiredCount - freshPicked.length
    );
    return [...freshPicked, ...seenPicked].slice(0, desiredCount);
  }

  const freshDiv = rotateForVariation(
    diversifyProducts(sortByImagePreference(fresh), {
      granularity: "broad",
      windowSize: 4,
    }),
    desiredCount,
    preferVariationIndex
  );
  const seenDiv = diversifyPreservingRank(
    orderSeenLeastRecentlyUsed(
      seen,
      history,
      (p) => p.is_featured ?? 0,
      preferVariationIndex
    ),
    desiredCount
  );
  return [...freshDiv, ...seenDiv].slice(0, desiredCount);
}

/**
 * Pure recommendation & rotation engine for Noweste's automated Brevo emails.
 *
 * Guarantees:
 * - Only real, verified discounts (`compare_price > price`, active, in stock, >= 1%) are shown.
 * - If no active discounts exist, falls back cleanly to regular `recommendations`.
 * - Discounts are gated behind cooldowns in `auto` mode so they never appear in every email.
 * - Recently sent products, promo codes, themes, layouts, and copy variants are rotated.
 *
 * Inputs: `SelectRecommendationsInput`.
 * Output: `SelectRecommendationsResult`.
 * Failure modes: none (pure function).
 */
export function selectEmailRecommendations(
  input: SelectRecommendationsInput
): SelectRecommendationsResult {
  const nowMs = input.nowMs ?? Date.now();
  const history = input.history ?? emptyHistory();
  const popularCounts = input.popularCounts ?? new Map<string, number>();
  const desiredCount = Math.min(Math.max(input.desiredCount ?? 6, 1), 8);

  const eligibleCatalog = input.catalog.filter(
    (p) =>
      isEligibleEmailProduct(p) &&
      !(input.excludeProductIds && input.excludeProductIds.has(p.id))
  );
  const discountedProducts = eligibleCatalog.filter(
    (p) => getVerifiedDiscountInfo(p).isDiscounted
  );
  const hasRealDiscounts = discountedProducts.length > 0;
  const discountOnCooldown = isDiscountCooldownActive(history, nowMs);

  let resolvedTheme: EmailContentTheme;
  let discountFallback = false;
  let fallbackReason: SelectRecommendationsResult["fallbackReason"] = null;

  switch (input.requestedType) {
    case "promotions":
      if (hasRealDiscounts) {
        resolvedTheme = "discounts";
      } else {
        resolvedTheme = "recommendations";
        discountFallback = true;
        fallbackReason = "no_active_discounts";
      }
      break;

    case "new_arrivals":
      resolvedTheme = "new_arrivals";
      break;

    case "popular":
      resolvedTheme = "popular";
      break;

    case "recommendations":
    case "personal_reminder":
    case "welcome":
    case "registration_confirmation":
    case "coupon_campaign":
    case "abandoned_cart":
    case "login_member":
    case "post_purchase":
      resolvedTheme = "recommendations";
      break;

    case "auto":
    default: {
      const autoPick = pickNextAutoTheme({
        history,
        hasRealDiscounts,
        discountOnCooldown,
      });
      resolvedTheme = autoPick.theme;
      fallbackReason = autoPick.fallbackReason;
      if (
        !hasRealDiscounts &&
        autoPick.fallbackReason === "no_active_discounts"
      ) {
        discountFallback = true;
      }
      break;
    }
  }

  // Only show discount styling & promo blocks on selected discount emails
  const showDiscounts = resolvedTheme === "discounts" && hasRealDiscounts;

  // Avoid repeating the same promo code too often in auto mode
  const normalizedPromo = input.promoCode?.trim().toUpperCase() || null;
  let promoCodeToShow: string | null = null;
  if (normalizedPromo) {
    const promoReused = history.recentPromoCodes.has(normalizedPromo);
    if (input.requestedType === "auto" && promoReused) {
      fallbackReason = fallbackReason ?? "promo_code_reused";
      promoCodeToShow = null;
    } else if (showDiscounts || input.requestedType !== "auto") {
      promoCodeToShow = normalizedPromo;
    }
  }

  const chosenProducts = selectProductsForTheme({
    theme: resolvedTheme,
    eligibleCatalog,
    discountedProducts,
    popularCounts,
    history,
    customerInterest: input.customerInterest,
    desiredCount,
    nowMs,
    preferVariationIndex: input.preferVariationIndex,
    couponCategorySlug: input.couponCategorySlug,
    allowedProductIds: input.allowedProductIds,
  });

  const maxDiscountPercent = showDiscounts
    ? chosenProducts.reduce<number | null>((max, p) => {
        const pct = getVerifiedDiscountInfo(p).discountPercent;
        if (pct === null) return max;
        return max === null || pct > max ? pct : max;
      }, null)
    : null;

  const layoutVariant = pickVariantExcludingRecent(
    LAYOUT_VARIANTS,
    history.recentLayoutVariants,
    input.preferVariationIndex
  );

  const copyPool = buildCopyVariants(
    resolvedTheme,
    maxDiscountPercent,
    input.discountBadge
  );
  const copyVariant = pickVariantExcludingRecent(
    copyPool,
    history.recentCopyVariants,
    input.preferVariationIndex
  );

  return {
    requestedType: input.requestedType,
    resolvedTheme,
    layoutVariant,
    copyVariant,
    showDiscounts,
    discountFallback,
    fallbackReason,
    verifiedDiscountCount: discountedProducts.length,
    maxDiscountPercent,
    promoCodeToShow,
    products: chosenProducts.map((p) =>
      toSelectedEmailProduct(p, { showDiscounts, theme: resolvedTheme })
    ),
  };
}
