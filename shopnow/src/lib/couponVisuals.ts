import type { Product } from "@/types";
import type { CouponTierPercent, CouponVisualTheme } from "@/lib/coupons";

export interface CouponCampaignProfile {
  key: string;
  theme: CouponVisualTheme;
  categorySlug: string | null;
  categoryLabel: string;
  kickerLabel: string;
  offerPath: string;
  ctaLabel: string;
  imageKeywords: readonly string[];
}

export const COUPON_CAMPAIGN_PROFILES: readonly CouponCampaignProfile[] = [
  {
    key: "candlelight_home",
    theme: "candlelight",
    categorySlug: "hem-kok",
    categoryLabel: "Hem & Levande Ljus",
    kickerLabel: "HEM & LEVANDE LJUS",
    offerPath: "/products?category=hem-kok",
    ctaLabel: "SHOPPA HEM & LJUS",
    imageKeywords: [
      "ljus",
      "candle",
      "doftljus",
      "ljusstake",
      "lykta",
      "lantern",
      "lampa",
      "lamp",
      "hem",
      "inredning",
      "home",
      "decor",
      "vas",
      "kök",
      "diffuser",
      "aroma",
    ],
  },
  {
    key: "coral_favorites",
    theme: "coral_flash",
    categorySlug: null,
    categoryLabel: "Utvalda Favoriter",
    kickerLabel: "UTVALDA FAVORITER",
    offerPath: "/products?featured=true",
    ctaLabel: "SHOPPA FAVORITER",
    imageKeywords: [
      "favorit",
      "bästsäljare",
      "premium",
      "stickad",
      "väska",
      "klänning",
      "jacka",
      "skor",
    ],
  },
  {
    key: "crimson_deals",
    theme: "crimson_drop",
    categorySlug: null,
    categoryLabel: "Blixterbjudanden",
    kickerLabel: "BLIXTKUPONG · REA",
    offerPath: "/products?sale=true",
    ctaLabel: "SE ERBJUDANDEN",
    imageKeywords: [
      "rea",
      "kampanj",
      "klänning",
      "smycke",
      "klocka",
      "väska",
      "skönhet",
    ],
  },
  {
    key: "noir_new_arrivals",
    theme: "noir_vip",
    categorySlug: "klader",
    categoryLabel: "Nyheter & Mode",
    kickerLabel: "NYINKOMMET · VIP",
    offerPath: "/products?sort=new",
    ctaLabel: "UPPTÄCK NYHETER",
    imageKeywords: [
      "kläder",
      "mode",
      "tröja",
      "skjorta",
      "byxor",
      "klänning",
      "kappa",
      "topp",
      "dress",
      "shirt",
    ],
  },
  {
    key: "emerald_lifestyle",
    theme: "emerald_fresh",
    categorySlug: "sport",
    categoryLabel: "Sport & Livsstil",
    kickerLabel: "SÄSONGSKUPONG",
    offerPath: "/products?category=sport",
    ctaLabel: "UTFORSKA KAMPANJ",
    imageKeywords: [
      "sport",
      "träning",
      "fitness",
      "outdoor",
      "flaska",
      "ryggsäck",
      "skönhet",
      "hälsa",
      "elektronik",
    ],
  },
  {
    key: "amber_exclusives",
    theme: "amber_aurora",
    categorySlug: null,
    categoryLabel: "Exklusiva Fynd",
    kickerLabel: "GULDKUPONG · VIP",
    offerPath: "/products?sale=true",
    ctaLabel: "LÅS UPP ERBJUDANDE",
    imageKeywords: [
      "guld",
      "smycke",
      "väska",
      "klocka",
      "accessoar",
      "parfym",
      "present",
      "lyx",
    ],
  },
];

export function getCouponCampaignProfileByTheme(
  theme?: CouponVisualTheme | null
): CouponCampaignProfile {
  if (theme) {
    const match = COUPON_CAMPAIGN_PROFILES.find((p) => p.theme === theme);
    if (match) return match;
  }
  return COUPON_CAMPAIGN_PROFILES[0];
}

/**
 * Väljer en varierad kampanjprofil utifrån steg/seed så att kunder inte
 * alltid möts av samma kategori eller samma rabattkupong.
 */
export function pickVariedCouponProfile(params: {
  seedIndex: number;
  excludeTheme?: CouponVisualTheme | null;
}): CouponCampaignProfile {
  const pool = COUPON_CAMPAIGN_PROFILES;
  const startIdx = Math.abs(Math.floor(params.seedIndex)) % pool.length;
  const candidate = pool[startIdx];
  if (params.excludeTheme && candidate.theme === params.excludeTheme) {
    return pool[(startIdx + 1) % pool.length];
  }
  return candidate;
}

/**
 * Väljer en varierad välkomstkombination av rabattnivåer och kampanjprofiler
 * baserat på ett deterministiskt seed (t.ex. hash av användar-ID/registreringsordning).
 */
export function pickVariedWelcomeOfferSet(seed: string | number): {
  primaryTier: CouponTierPercent;
  bonusTier: CouponTierPercent;
  primaryProfile: CouponCampaignProfile;
  bonusProfile: CouponCampaignProfile;
} {
  let hash = 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }

  const tierPairs: ReadonlyArray<[CouponTierPercent, CouponTierPercent]> = [
    [100, 50],
    [85, 40],
    [70, 35],
    [60, 30],
    [50, 25],
    [40, 20],
    [30, 15],
    [95, 45],
  ];
  const [primaryTier, bonusTier] = tierPairs[hash % tierPairs.length];
  const primaryProfile = pickVariedCouponProfile({ seedIndex: hash });
  const bonusProfile = pickVariedCouponProfile({
    seedIndex: hash + 1,
    excludeTheme: primaryProfile.theme,
  });

  return { primaryTier, bonusTier, primaryProfile, bonusProfile };
}

function getValidProductImageUrl(product: Product): string | null {
  const valid = product.images?.find(
    (img) =>
      img.url &&
      /^https?:\/\//i.test(img.url) &&
      !img.url.includes("picsum.photos")
  )?.url;
  return valid ?? null;
}

/**
 * Väljer en säljande produktbild från katalogen/Doxa som matchar kupongens
 * kampanjtema (t.ex. levande ljus & hem eller utvalda favoriter).
 */
export function pickCouponShowcaseImage(params: {
  catalog: readonly Product[];
  profile: CouponCampaignProfile;
  excludeUrls?: ReadonlySet<string>;
  seedIndex?: number;
}): string | null {
  const exclude = params.excludeUrls ?? new Set<string>();
  const withImage = params.catalog
    .map((product) => ({ product, url: getValidProductImageUrl(product) }))
    .filter(
      (entry): entry is { product: Product; url: string } =>
        Boolean(entry.url) && !exclude.has(entry.url!)
    );

  if (withImage.length === 0) return null;

  // 1. Matcha mot kategorislug eller stämningssökord (t.ex. levande ljus / hem)
  const scored = withImage.map((entry) => {
    const haystack = `${entry.product.name} ${entry.product.category?.name ?? ""} ${entry.product.category?.slug ?? ""}`.toLowerCase();
    let score = 0;
    if (
      params.profile.categorySlug &&
      entry.product.category?.slug === params.profile.categorySlug
    ) {
      score += 5;
    }
    for (const kw of params.profile.imageKeywords) {
      if (haystack.includes(kw)) score += 3;
    }
    if (entry.product.is_featured === 1) score += 1;
    if (
      entry.product.compare_price &&
      entry.product.compare_price > entry.product.price
    ) {
      score += 1;
    }
    return { ...entry, score };
  });

  scored.sort((a, b) => b.score - a.score);
  if (
    typeof params.seedIndex === "number" &&
    Number.isFinite(params.seedIndex) &&
    params.seedIndex > 0 &&
    scored.length > 1
  ) {
    const topScore = scored[0].score;
    const topBand = scored.filter((entry) => entry.score >= Math.max(0, topScore - 2));
    const pool = topBand.length > 1 ? topBand : scored.slice(0, Math.min(8, scored.length));
    return pool[Math.abs(Math.floor(params.seedIndex)) % pool.length]?.url ?? scored[0]?.url ?? null;
  }
  return scored[0]?.url ?? null;
}

export interface CouponImageUrlInput {
  code: string;
  discountPercent: number;
  /** Internt fält — skickas aldrig i URL eller bildtext. */
  maxDeductionSek?: number;
  expiresAt?: string | null;
  campaignLabel?: string | null;
  categoryLabel?: string | null;
  imageUrl?: string | null;
  visualTheme?: CouponVisualTheme | null;
  updatedAt?: string | null;
}

function resolvePublicEmailBaseUrl(appUrl: string): string {
  const trimmed = (appUrl || "").trim().replace(/\/+$/, "");
  if (
    trimmed &&
    !/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i.test(
      trimmed
    )
  ) {
    return trimmed;
  }
  const envPublic = process.env.EMAIL_PUBLIC_URL?.trim();
  if (envPublic && !/localhost|127\.0\.0\.1/i.test(envPublic)) {
    return envPublic.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(/\/+$/, "");
  }
  return "https://nu75-shopnow.vercel.app";
}

/**
 * Bygger den dynamiska URL:en till kupongbilden (/api/coupons/image/[code]).
 * När kupongen uppdateras i databasen (via Doxa, XML/API eller admin) hämtar
 * bild-endpointen alltid senaste villkor och bild automatiskt.
 */
export function buildCouponImageUrl(
  appUrl: string,
  coupon: CouponImageUrlInput
): string {
  const cleanUrl = resolvePublicEmailBaseUrl(appUrl);
  const params = new URLSearchParams();
  params.set("p", String(coupon.discountPercent));
  if (coupon.visualTheme) params.set("t", coupon.visualTheme);
  if (coupon.campaignLabel) params.set("l", coupon.campaignLabel.slice(0, 48));
  if (coupon.categoryLabel) params.set("cat", coupon.categoryLabel.slice(0, 32));
  if (coupon.expiresAt) params.set("exp", coupon.expiresAt);
  if (coupon.imageUrl && /^https?:\/\//i.test(coupon.imageUrl)) {
    params.set("img", coupon.imageUrl);
  }
  if (coupon.updatedAt) params.set("v", coupon.updatedAt);

  return `${cleanUrl}/api/coupons/image/${encodeURIComponent(coupon.code.toUpperCase())}?${params.toString()}`;
}

/**
 * Bygger URL:en till den dynamiska nedräknings-GIF:en (/api/coupons/countdown/[code]).
 * Räknar ned i realtid mot kupongens faktiska sluttid och visar tydligt när
 * kampanjen har löpt ut.
 */
export function buildCouponCountdownUrl(
  appUrl: string,
  coupon: {
    code: string;
    expiresAt?: string | null;
    label?: string | null;
  }
): string {
  const cleanUrl = resolvePublicEmailBaseUrl(appUrl);
  const params = new URLSearchParams();
  if (coupon.expiresAt) params.set("exp", coupon.expiresAt);
  if (coupon.label) params.set("label", coupon.label.slice(0, 24));
  const qs = params.toString();
  return `${cleanUrl}/api/coupons/countdown/${encodeURIComponent(coupon.code.toUpperCase())}${qs ? `?${qs}` : ""}`;
}

/**
 * Bygger en direktlänk till kupongens erbjudandesida eller kassa med
 * automatisk kupongaktivering.
 */
export function buildCouponOfferUrl(
  appUrl: string,
  code: string,
  options?: {
    offerPath?: string | null;
    destination?: "offer" | "cart" | "checkout";
  }
): string {
  const cleanUrl = resolvePublicEmailBaseUrl(appUrl);
  const cleanCode = code.trim().toUpperCase();
  const destination = options?.destination ?? "offer";

  if (destination === "cart") {
    return `${cleanUrl}/cart?coupon=${encodeURIComponent(cleanCode)}`;
  }
  if (destination === "checkout") {
    return `${cleanUrl}/checkout?coupon=${encodeURIComponent(cleanCode)}`;
  }

  const params = new URLSearchParams();
  if (options?.offerPath && options.offerPath.startsWith("/")) {
    params.set("to", options.offerPath);
  }
  const qs = params.toString();
  return `${cleanUrl}/api/coupons/go/${encodeURIComponent(cleanCode)}${qs ? `?${qs}` : ""}`;
}
