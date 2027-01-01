import type {
  CouponTierPercent,
  CouponVisualTheme,
  DiscountCouponRecord,
} from "@/lib/coupons";

export type OfferCardArchetype =
  | "champagne"
  | "coral"
  | "crimson"
  | "noir"
  | "emerald"
  | "amber";

export type OfferStarVariant =
  | "gold"
  | "coral"
  | "crimson"
  | "platinum"
  | "emerald"
  | "amber";

export interface CreatedCouponOffer {
  /** Stabil nyckel som används för att spåra tidigare utskick per kund. */
  offerKey: string;
  id: string;
  percent: CouponTierPercent;
  kicker: string;
  title: string;
  subtitle: string;
  campaignLabel: string;
  categoryLabel: string;
  categorySlug: string | null;
  restrictToCategory: boolean;
  offerUrl: string;
  visualTheme: CouponVisualTheme;
  minOrderSek: number;
  termsText: string;
  validHoursWelcome: number;
  validHoursCampaign: number;
  archetype: OfferCardArchetype;
  starVariant: OfferStarVariant;
  featured: boolean;
  group: "starter" | "mid" | "mega";
}

/**
 * Officiell källa för samtliga 16 skapade rabattkuponger och erbjudanden (15 %–100 %).
 * Används av e-postutskicken efter registrering och i automatiserade kampanjer så att
 * varje kupong skickas en i taget enligt exakt angivna villkor och rabattprocent
 * (t.ex. 100 % VIP TOPPKUPONG) utan att skicka alla kuponger samtidigt eller upprepa
 * samma kupong till samma kund.
 */
export const CREATED_COUPON_OFFERS: readonly CreatedCouponOffer[] = [
  {
    offerKey: "offer-100",
    id: "offer-100",
    percent: 100,
    kicker: "VIP TOPPKUPONG",
    title: "Maximal VIP-rabatt",
    subtitle: "Exklusivt tidsbegränsat toppsläpp",
    campaignLabel: "VIP TOPPKUPONG · 100 % RABATT",
    categoryLabel: "Utvalda favoriter",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?sale=true",
    visualTheme: "amber_aurora",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Aktiveras direkt via länken",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "amber",
    starVariant: "amber",
    featured: true,
    group: "mega",
  },
  {
    offerKey: "offer-85",
    id: "offer-85",
    percent: 85,
    kicker: "FLASH SALE · HETAST",
    title: "Blixtkampanj på bästsäljare",
    subtitle: "Aktiveras direkt med ett klick",
    campaignLabel: "FLASH SALE · 85 % RABATT",
    categoryLabel: "Toppsäljare",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?featured=true",
    visualTheme: "crimson_drop",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Utvalda toppsäljare",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "crimson",
    starVariant: "crimson",
    featured: true,
    group: "mega",
  },
  {
    offerKey: "offer-70",
    id: "offer-70",
    percent: 70,
    kicker: "GULDKUPONG",
    title: "Utvalt för hem & stil",
    subtitle: "Gäller rekommenderade favoriter",
    campaignLabel: "GULDKUPONG · 70 % RABATT",
    categoryLabel: "Hem & Kök",
    categorySlug: "hem-kok",
    restrictToCategory: false,
    offerUrl: "/products?category=hem-kok",
    visualTheme: "candlelight",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Inspiration för hem & stil",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "champagne",
    starVariant: "gold",
    featured: true,
    group: "mega",
  },
  {
    offerKey: "offer-50",
    id: "offer-50",
    percent: 50,
    kicker: "HALVA PRISET-SLÄPP",
    title: "Säsongens superkupong",
    subtitle: "Begränsad tid — ta del nu",
    campaignLabel: "HALVA PRISET-SLÄPP · 50 % RABATT",
    categoryLabel: "Nyheter & Mode",
    categorySlug: "klader",
    restrictToCategory: false,
    offerUrl: "/products?sort=new",
    visualTheme: "coral_flash",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Säsongens nyheter & mode",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "coral",
    starVariant: "coral",
    featured: true,
    group: "mid",
  },
  {
    offerKey: "offer-40",
    id: "offer-40",
    percent: 40,
    kicker: "MEDLEMSFAVORIT",
    title: "Exklusiv stilkupong",
    subtitle: "Tillämpas automatiskt i kassan",
    campaignLabel: "MEDLEMSFAVORIT · 40 % RABATT",
    categoryLabel: "Mode & Accessoarer",
    categorySlug: "klader",
    restrictToCategory: false,
    offerUrl: "/products?featured=true",
    visualTheme: "noir_vip",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Personlig medlemsrabatt",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "noir",
    starVariant: "platinum",
    featured: true,
    group: "mid",
  },
  {
    offerKey: "offer-30",
    id: "offer-30",
    percent: 30,
    kicker: "SÄSONGSKUPONG",
    title: "Sport & livsstilsdeal",
    subtitle: "Smidig aktivering i varukorgen",
    campaignLabel: "SÄSONGSKUPONG · 30 % RABATT",
    categoryLabel: "Sport & Fritid",
    categorySlug: "sport",
    restrictToCategory: false,
    offerUrl: "/products?category=sport",
    visualTheme: "emerald_fresh",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Sport & livsstil",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "emerald",
    starVariant: "emerald",
    featured: true,
    group: "starter",
  },
  {
    offerKey: "offer-95",
    id: "offer-95",
    percent: 95,
    kicker: "SÄLLSYNT VIP-SLÄPP",
    title: "Sällsynt guldkupong",
    subtitle: "Begränsat antal aktiveringar",
    campaignLabel: "SÄLLSYNT VIP · 95 % RABATT",
    categoryLabel: "Exklusiva fynd",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?sale=true",
    visualTheme: "candlelight",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Begränsat VIP-släpp",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "champagne",
    starVariant: "gold",
    featured: false,
    group: "mega",
  },
  {
    offerKey: "offer-80",
    id: "offer-80",
    percent: 80,
    kicker: "STORERBJUDANDE",
    title: "Kvällens toppdeal",
    subtitle: "Direkt aktivering till kassan",
    campaignLabel: "STORERBJUDANDE · 80 % RABATT",
    categoryLabel: "Erbjudanden",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?sale=true",
    visualTheme: "noir_vip",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Direkt aktivering via länken",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "noir",
    starVariant: "platinum",
    featured: false,
    group: "mega",
  },
  {
    offerKey: "offer-75",
    id: "offer-75",
    percent: 75,
    kicker: "VIP-KAMPANJ",
    title: "Utvalda rekommendationer",
    subtitle: "Aktivera innan nedräkningen slutar",
    campaignLabel: "VIP-KAMPANJ · 75 % RABATT",
    categoryLabel: "Utvalda favoriter",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?featured=true",
    visualTheme: "emerald_fresh",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Utvalda rekommendationer",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "emerald",
    starVariant: "emerald",
    featured: false,
    group: "mega",
  },
  {
    offerKey: "offer-65",
    id: "offer-65",
    percent: 65,
    kicker: "SPECIALSLÄPP",
    title: "Tidsbegränsad kampanj",
    subtitle: "Handplockat sortiment i lager",
    campaignLabel: "SPECIALSLÄPP · 65 % RABATT",
    categoryLabel: "Nyheter",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?sort=new",
    visualTheme: "crimson_drop",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Handplockat sortiment",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "crimson",
    starVariant: "crimson",
    featured: false,
    group: "mid",
  },
  {
    offerKey: "offer-60",
    id: "offer-60",
    percent: 60,
    kicker: "EXTRA RABATT",
    title: "Stark medlemskupong",
    subtitle: "Redo att användas direkt idag",
    campaignLabel: "EXTRA RABATT · 60 % RABATT",
    categoryLabel: "Erbjudanden",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?sale=true",
    visualTheme: "amber_aurora",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Medlemserbjudande",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "amber",
    starVariant: "amber",
    featured: false,
    group: "mid",
  },
  {
    offerKey: "offer-45",
    id: "offer-45",
    percent: 45,
    kicker: "BLIXTKAMPANJ",
    title: "Snabbstart på favoriter",
    subtitle: "Gäller utvalda rekommendationer",
    campaignLabel: "BLIXTKAMPANJ · 45 % RABATT",
    categoryLabel: "Toppsäljare",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?featured=true",
    visualTheme: "coral_flash",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Utvalda favoriter",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "coral",
    starVariant: "coral",
    featured: false,
    group: "mid",
  },
  {
    offerKey: "offer-35",
    id: "offer-35",
    percent: 35,
    kicker: "KAMPANJKUPONG",
    title: "Utvalt veckosläpp",
    subtitle: "Gäller nya och populära val",
    campaignLabel: "KAMPANJKUPONG · 35 % RABATT",
    categoryLabel: "Nyheter",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products?sort=new",
    visualTheme: "amber_aurora",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Nya och populära produkter",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "amber",
    starVariant: "amber",
    featured: false,
    group: "starter",
  },
  {
    offerKey: "offer-25",
    id: "offer-25",
    percent: 25,
    kicker: "MEDLEMSDEAL",
    title: "Smidig vardagsrabatt",
    subtitle: "Aktivera och fortsätt handla",
    campaignLabel: "MEDLEMSDEAL · 25 % RABATT",
    categoryLabel: "Hem & Kök",
    categorySlug: "hem-kok",
    restrictToCategory: false,
    offerUrl: "/products?category=hem-kok",
    visualTheme: "coral_flash",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Medlemsdeal",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "coral",
    starVariant: "coral",
    featured: false,
    group: "starter",
  },
  {
    offerKey: "offer-20",
    id: "offer-20",
    percent: 20,
    kicker: "EXKLUSIV KUPONG",
    title: "Populära val just nu",
    subtitle: "Aktiveras direkt i kundvagnen",
    campaignLabel: "EXKLUSIV KUPONG · 20 % RABATT",
    categoryLabel: "Alla produkter",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products",
    visualTheme: "noir_vip",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Hela sortimentet",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "noir",
    starVariant: "platinum",
    featured: false,
    group: "starter",
  },
  {
    offerKey: "offer-15",
    id: "offer-15",
    percent: 15,
    kicker: "VÄLKOMSTBONUS",
    title: "Startkupong för alla köp",
    subtitle: "Enkel aktivering med ett klick",
    campaignLabel: "VÄLKOMSTBONUS · 15 % RABATT",
    categoryLabel: "Hela sortimentet",
    categorySlug: null,
    restrictToCategory: false,
    offerUrl: "/products",
    visualTheme: "emerald_fresh",
    minOrderSek: 0,
    termsText: "Gäller 1 gång i kassan · Hela sortimentet",
    validHoursWelcome: 168,
    validHoursCampaign: 24,
    archetype: "emerald",
    starVariant: "emerald",
    featured: false,
    group: "starter",
  },
];

export function getCreatedOfferByTier(
  tierPercent: CouponTierPercent
): CreatedCouponOffer {
  return (
    CREATED_COUPON_OFFERS.find((o) => o.percent === tierPercent) ??
    CREATED_COUPON_OFFERS[0]
  );
}

/**
 * Beräknar en stabil och unik erbjudandenyckel (`offer_key`) för en databas-kupong
 * så att samma kupong aldrig kan skickas flera gånger till samma kund.
 *
 * Inputs: `DiscountCouponRecord`.
 * Output: canonical `offer_key` string.
 * Failure modes: never throws.
 */
export function getOfferKeyForCouponRecord(
  record: Pick<
    DiscountCouponRecord,
    | "code"
    | "discount_percent"
    | "external_source"
    | "external_id"
    | "campaign_id"
    | "source"
  >
): string {
  if (record.external_source && record.external_id) {
    return `ext:${record.external_source}:${record.external_id}`;
  }
  if (record.campaign_id && record.campaign_id.startsWith("offer-")) {
    return record.campaign_id;
  }
  if (record.source === "manual") {
    return `code:${record.code.trim().toUpperCase()}`;
  }
  return `offer-${record.discount_percent}`;
}

/**
 * Kontrollerar om en sparad databas-kupong uppfyller samtliga angivna villkor
 * för att få skickas till en viss kund vid tidpunkten `nowMs`.
 *
 * Inputs: `record`, `{ email, nowMs }`.
 * Output: boolean.
 * Failure modes: pure function, never throws.
 */
export function isCouponRecordEligibleForDispatch(
  record: DiscountCouponRecord,
  params: { email?: string | null; nowMs?: number }
): boolean {
  const nowMs = params.nowMs ?? Date.now();
  if (record.is_active !== 1) return false;
  if (record.used_count >= record.max_uses) return false;

  if (record.valid_from) {
    const startMs = Date.parse(record.valid_from);
    if (Number.isFinite(startMs) && nowMs < startMs) return false;
  }

  const expiresMs = Date.parse(record.expires_at);
  if (!Number.isFinite(expiresMs) || nowMs >= expiresMs) return false;

  if (
    record.email &&
    params.email &&
    record.email.trim().toLowerCase() !== params.email.trim().toLowerCase()
  ) {
    return false;
  }

  return true;
}

export type SelectedOfferCandidate =
  | {
      kind: "existing_coupon";
      offerKey: string;
      coupon: DiscountCouponRecord;
    }
  | {
      kind: "catalog_offer";
      offerKey: string;
      offer: CreatedCouponOffer;
    };

export interface SelectNextOfferInput {
  customerEmail?: string | null;
  customerPendingCoupons?: readonly DiscountCouponRecord[];
  activeCampaignCoupons?: readonly DiscountCouponRecord[];
  dispatchedOfferKeys: ReadonlySet<string>;
  dispatchedCouponCodes: ReadonlySet<string>;
  dispatchedTiers?: ReadonlySet<number>;
  preferredTierPercent?: CouponTierPercent | null;
  nowMs?: number;
}

/**
 * Ren urvalsmotor som alltid väljer EXAKT EN (1) aktuell, giltig och tidigare
 * ej skickad rabattkupong för kunden — aldrig alla skapade rabattkuponger samtidigt
 * och aldrig samma kupong upprepade gånger till samma kund.
 *
 * Prioritetsordning:
 * 1. Förskapad personlig kupong i databasen riktad till just denna kund
 * 2. Aktiv extern/synkad eller global kampanjkupong i databasen (Doxa/XML/API/admin)
 * 3. Nästa oskickade erbjudande ur `CREATED_COUPON_OFFERS` (från 100 % och vidare)
 * 4. Returnerar `null` om kunden redan mottagit alla tillgängliga kuponger
 *
 * Inputs: `SelectNextOfferInput`.
 * Output: `SelectedOfferCandidate | null`.
 * Failure modes: pure function, never throws.
 */
export function selectNextOfferForCustomer(
  input: SelectNextOfferInput
): SelectedOfferCandidate | null {
  const nowMs = input.nowMs ?? Date.now();
  const dispatchedOfferKeys = input.dispatchedOfferKeys;
  const dispatchedCodes = new Set(
    [...input.dispatchedCouponCodes].map((c) => c.trim().toUpperCase())
  );
  const dispatchedTiers = input.dispatchedTiers ?? new Set<number>();

  const isUndispatchedDbCoupon = (coupon: DiscountCouponRecord): boolean => {
    if (
      !isCouponRecordEligibleForDispatch(coupon, {
        email: input.customerEmail,
        nowMs,
      })
    ) {
      return false;
    }
    const normalizedCode = coupon.code.trim().toUpperCase();
    if (dispatchedCodes.has(normalizedCode)) return false;
    const key = getOfferKeyForCouponRecord(coupon);
    if (dispatchedOfferKeys.has(key)) return false;
    return true;
  };

  // 1. Förskapade personliga kuponger riktade till kunden
  const pendingPersonal = (input.customerPendingCoupons ?? []).filter(
    isUndispatchedDbCoupon
  );
  if (pendingPersonal.length > 0) {
    const preferred = input.preferredTierPercent
      ? pendingPersonal.find(
          (c) => c.discount_percent === input.preferredTierPercent
        )
      : undefined;
    const chosen = preferred ?? pendingPersonal[0];
    return {
      kind: "existing_coupon",
      offerKey: getOfferKeyForCouponRecord(chosen),
      coupon: chosen,
    };
  }

  // 2. Aktiva skapade/synkade kampanjkuponger (Doxa / API / XML / multi-use admin)
  const eligibleCampaigns = (input.activeCampaignCoupons ?? []).filter(
    isUndispatchedDbCoupon
  );
  if (eligibleCampaigns.length > 0) {
    const preferred = input.preferredTierPercent
      ? eligibleCampaigns.find(
          (c) => c.discount_percent === input.preferredTierPercent
        )
      : undefined;
    const chosen = preferred ?? eligibleCampaigns[0];
    return {
      kind: "existing_coupon",
      offerKey: getOfferKeyForCouponRecord(chosen),
      coupon: chosen,
    };
  }

  // 3. Officiella skapade erbjudanden (16 nivåer inkl. 100 %), en kupong per utskick
  const orderedCatalog: CreatedCouponOffer[] = input.preferredTierPercent
    ? [
        ...CREATED_COUPON_OFFERS.filter(
          (o) => o.percent === input.preferredTierPercent
        ),
        ...CREATED_COUPON_OFFERS.filter(
          (o) => o.percent !== input.preferredTierPercent
        ),
      ]
    : [...CREATED_COUPON_OFFERS];

  for (const offer of orderedCatalog) {
    if (dispatchedOfferKeys.has(offer.offerKey)) continue;
    if (dispatchedTiers.has(offer.percent)) continue;
    return {
      kind: "catalog_offer",
      offerKey: offer.offerKey,
      offer,
    };
  }

  // Alla aktuella kuponger har redan skickats till denna kund — undvik upprepade utskick
  return null;
}
