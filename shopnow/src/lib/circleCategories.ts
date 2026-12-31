import type { Category, Product } from "@/types";

export interface CircleCategoryDef {
  slug: string;
  name: string;
  /** Valfri striktare regel för att välja en tydlig, representativ cirkelbild */
  preferThumbnail?: (name: string, rawCategory: string) => boolean;
}

/**
 * Shein.se-inspirerade cirkelkategorier i kolumnvis 2-radsordning.
 * Slide 1 (1–16): 8 kolumner × 2 rader på desktop (>= 1081 px).
 * Slide 2 (17–24): visas via höger/vänster-pilarna (desktop) eller svep (mobil).
 * Endast kategorier med minst 1 matchande produkt och riktig bild visas.
 */
export const CIRCLE_CATEGORIES: CircleCategoryDef[] = [
  // Slide 1 (16 cirklar)
  {
    slug: "kvinnor",
    name: "Kvinnor",
    preferThumbnail: (n) => isDress(n, "") && !isShoe(n, "") && !isBag(n),
  },
  {
    slug: "klanningar",
    name: "Klänningar",
    preferThumbnail: (n) => /\b(midi|maxi|mini|long|elegant|floral|lace)\s+dress/i.test(n),
  },
  {
    slug: "skor",
    name: "Skor",
    preferThumbnail: (n) => isHeel(n) && !isBag(n),
  },
  {
    slug: "vaskor-bagage",
    name: "Väskor & Bagage",
    preferThumbnail: (n) =>
      /\b(handbag|tote bag|crossbody|shoulder bag|clutch)\b/i.test(n) &&
      !/\b(diaper|nappy|toiletry|makeup|cosmetic)\b/i.test(n),
  },
  {
    slug: "ytterklader-kostymer",
    name: "Ytterkläder & Kostymer",
    preferThumbnail: (n) =>
      /\b(coat|jacket|blazer|trench|puffer|parka|jacka|kappa|kavaj)\b/i.test(n) &&
      !/\b(labbrock|vest|väst|waistcoat)\b/i.test(n),
  },
  {
    slug: "man",
    name: "Män",
    preferThumbnail: (n) =>
      /\b(jacket|jacka|coat|kavaj|shirt|skjorta|hoodie|sweater|tröja)\b/i.test(n) &&
      !isUnderwear(n, ""),
  },
  {
    slug: "toppar",
    name: "Toppar",
    preferThumbnail: (n) =>
      /\b(t-shirt|tee|blouse|blus|shirt|skjorta|polo|piké)\b/i.test(n) &&
      !/\b(dress|klänning)\b/i.test(n),
  },
  {
    slug: "underdelar",
    name: "Underdelar",
    preferThumbnail: (n) => /\b(jeans|jean|chinos|pants|byxor|trousers|cargo|skirt|kjol)\b/i.test(n),
  },
  {
    slug: "stickat",
    name: "Stickat",
    preferThumbnail: (n) => /\b(sweater|cardigan|pullover|knit|knitted|kofta|stickad)\b/i.test(n),
  },
  {
    slug: "denim",
    name: "Denim",
    preferThumbnail: (n) => /\b(jeans|jean|denim)\b/i.test(n),
  },
  {
    slug: "matchande-set",
    name: "Matchande set",
    preferThumbnail: (n) =>
      /\b(two piece|2 piece|2-piece|matching set|two-piece|tvådelad|suit set|tracksuit|träningsoverall)\b/i.test(
        n
      ),
  },
  {
    slug: "underklader-sovklader",
    name: "Underkläder & Sovkläder",
    preferThumbnail: (n) => /\b(pyjamas|pajama|morgonrock|robe|sleepwear)\b/i.test(n),
  },
  {
    slug: "barn",
    name: "Barn",
    preferThumbnail: (n) => /\b(dress|klänning|princess)\b/i.test(n) && !isBag(n),
  },
  {
    slug: "smycken-klockor",
    name: "Smycken & Klockor",
    preferThumbnail: (n) =>
      /\b(necklace|bangle|bracelet|ring|earring|watch|klocka|smartklocka)\b/i.test(n) &&
      !/\b(band|strap|loop|collar)\b/i.test(n),
  },
  {
    slug: "mobiltelefoner-tillbehor",
    name: "Mobiltelefoner & Tillbehör",
    preferThumbnail: (n) => /\b(iphone|samsung|galaxy|pixel|smartphone|mobil)\b/i.test(n),
  },
  {
    slug: "elektronik",
    name: "Elektronik",
    preferThumbnail: (n) =>
      /\b(laptop|vivobook|chromebook|macbook|monitor|skärm|bärbar dator|headphone|earbud|ipad|tablet)\b/i.test(
        n
      ),
  },

  // Slide 2 (8 cirklar)
  {
    slug: "klackskor",
    name: "Klackskor",
    preferThumbnail: (n) => /\b(heel|heels|stiletto|pumps?|klack)/i.test(n),
  },
  {
    slug: "stovlar",
    name: "Stövlar",
    preferThumbnail: (n) => /\b(boots?|stövlar|stövel|käng)/i.test(n),
  },
  {
    slug: "sandaler",
    name: "Sandaler",
    preferThumbnail: (n) => /\b(sandals?|slippers?|mules?)\b/i.test(n),
  },
  {
    slug: "sneakers",
    name: "Sneakers",
    preferThumbnail: (n) => /\b(sneakers?|running|trainers?|loafers?|löparskor?)\b/i.test(n),
  },
  {
    slug: "hoodies-trojor",
    name: "Hoodies & Tröjor",
    preferThumbnail: (n) => /\b(hoodies?|sweatshirts?|huvtröj)/i.test(n),
  },
  {
    slug: "sport-friluftsliv",
    name: "Sport & Friluftsliv",
    preferThumbnail: (n) =>
      /\b(träningsoverall|tracksuit|jogging|träningsbyxor|sport|cycling|bike bag|hiking|mountaineering)\b/i.test(
        n
      ),
  },
  {
    slug: "skonhet-halsa",
    name: "Skönhet & Hälsa",
    preferThumbnail: (n) => /\b(makeup bag|cosmetic|massager|skincare|beauty|smink)\b/i.test(n),
  },
  {
    slug: "jumpsuits-bodysuits",
    name: "Jumpsuits & Bodysuits",
    preferThumbnail: (n) => /\b(jumpsuits?|bodysuits?|rompers?)\b/i.test(n),
  },
  {
    slug: "hem-kok",
    name: "Hem & Kök",
    preferThumbnail: (n) =>
      /\b(kitchen|home|lamp|coffee|mug|cup|kök|kaffe|lampa|kudde|handduk|belysning|inredning|decor|storage|organizer|blanket|pillow|curtain|bedding|vase|candle|pan|kettle)\b/i.test(
        n
      ) && !isCosmeticOrToiletryBag(n),
  },
];

const CIRCLE_BY_SLUG = new Map<string, CircleCategoryDef>(
  CIRCLE_CATEGORIES.map((c) => [c.slug, c])
);

export function slugifyCategory(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/å/g, "a")
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isCircleCategorySlug(slug: string): boolean {
  return CIRCLE_BY_SLUG.has(slugifyCategory(slug));
}

export function getCircleCategoryBySlug(slug: string): CircleCategoryDef | null {
  return CIRCLE_BY_SLUG.get(slugifyCategory(slug)) ?? null;
}

export function circleDefToCategory(def: CircleCategoryDef): Category {
  return {
    id: `circle-cat-${def.slug}`,
    name: def.name,
    slug: def.slug,
    description: null,
    image: null,
    icon: null,
    is_active: 1,
    sort_order: 0,
    created_at: "",
  };
}

// --- Noggranna produktpredikat (rättar bl.a. felklassificeringar i Doxa) ---

function isBag(name: string): boolean {
  return /\b(bags?|duffel|duffle|backpacks?|totes?|handbags?|luggage|suitcases?|crossbody|clutches?|purses?|wallets?|sackpack|briefcases?|carry[- ]on|ryggsäck|väsk(a|or)|resväsk(a|or)|handväsk(a|or)|necessär)/i.test(
    name
  );
}

function isCosmeticOrToiletryBag(name: string): boolean {
  return /\b(makeup bag|cosmetic|toiletry|toiletries|shaving bag|sminkväsk|necessär)/i.test(name);
}

function isDiaperBag(name: string): boolean {
  return /\b(diaper bag|nappy bag|mummy bag|changing bag|skötväsk)/i.test(name);
}

function isPhoneOrPhoneAccessory(name: string, rawSlug: string): boolean {
  if (rawSlug !== "elektronik-tillbehor" && rawSlug !== "elektronik" && rawSlug !== "") {
    if (!/\b(iphone|samsung galaxy|google pixel|smartphone)\b/i.test(name)) return false;
  }
  return /\b(iphone|samsung|galaxy|pixel|xiaomi|oneplus|smartphone|mobiltelefon|mobilskal|phone case|telefon)\b/i.test(
    name
  );
}

function isElectronics(name: string, rawSlug: string): boolean {
  if (isBag(name)) return false;
  if (rawSlug === "elektronik-tillbehor" || rawSlug === "elektronik") return true;
  return /\b(laptop|chromebook|vivobook|macbook|monitor|skärm|bärbar dator|computer|ipad|tablet|iphone|smartphone|headphone|earbud|airpod|hörlur|apple watch|smart watch|smartklocka)\b/i.test(
    name
  );
}

function isSmartwatch(name: string): boolean {
  return /\b(apple watch|smart ?watch|smartklock(a|or)|fitness tracker|garmin|fitbit|amazfit|watch)\b/i.test(
    name
  ) && !/\b(band|strap|loop|case|protector|charger|kabel|armband till)\b/i.test(name);
}

function isHomeOrKitchen(name: string, rawSlug: string): boolean {
  if (isCosmeticOrToiletryBag(name) || isBeautyOrHealth(name, "")) return false;
  if (isShoe(name, "") || isDress(name, "")) return false;
  if (
    /\b(kitchen|home decor|living room|bedroom|bathroom|tableware|cookware|coffee|espresso|kettle|blender|mug|cup|glass|plate|bowl|lamp|led light|pillow|cushion|blanket|bedding|towel|curtain|rug|mat|vase|candle|storage|organizer|shelf|rack|kök|hem|inredning|kaffe|mugg|lampa|belysning|kudde|filt|handduk|förvaring)\b/i.test(
      name
    )
  ) {
    return true;
  }
  return rawSlug === "hem-kok" || rawSlug === "hem-och-kok" || rawSlug === "hem-inredning";
}

function isJewelryOrWatch(name: string, rawSlug: string): boolean {
  if (/\b(apple watch|smart watch|smartklocka|tourbillon|watches?|armbandsur|klock(a|or))\b/i.test(name)) {
    return true;
  }
  if (/\b(necklace|bangle|bracelet|earrings?|rings?|pendant|tennis chain|jewelry|jewellery|halsband|armband|örhäng|smycke|brooch|pin)\b/i.test(name)) {
    return !/\b(dress|shirt|shoe|bag|pants|jeans|coat|jacket)\b/i.test(name);
  }
  if (rawSlug === "smycken-klockor") {
    return !/\b(fur collar|decorative collar)\b/i.test(name);
  }
  return false;
}

function isBeautyOrHealth(name: string, rawSlug: string): boolean {
  if (isCosmeticOrToiletryBag(name)) return true;
  if (/\b(eye massager|massager|skincare|serum|lipstick|mascara|makeup|cosmetic|smink|hudvård|parfym|perfume|hårvård|beauty)\b/i.test(name)) {
    return true;
  }
  return rawSlug === "skonhet-halsa" && !isBag(name);
}

function isHeel(name: string): boolean {
  return !isBag(name) && /\b(high heels?|heels?|stilettos?|pumps?|slingback|klackskor?|högklack)/i.test(name);
}

function isBoot(name: string): boolean {
  return !isBag(name) && /\b(boots?|ankle boots?|thigh boots?|booties?|stövlar|stövel|käng(a|or))\b/i.test(name);
}

function isSandal(name: string): boolean {
  return !isBag(name) && /\b(sandals?|slippers?|slides?|flip[- ]flops?|mules?|sandal(er|etter)|tofflor)\b/i.test(name);
}

function isSneaker(name: string): boolean {
  return (
    !isBag(name) &&
    !isHeel(name) &&
    /\b(sneakers?|running shoes?|trainers?|athletic shoes?|sport shoes?|loafers?|flats?|walking shoes?|canvas shoes?|hiking shoes?|mountaineering shoes?|löparskor?|joggingskor?|gympaskor?)\b/i.test(
      name
    )
  );
}

function isShoe(name: string, rawSlug: string): boolean {
  if (isBag(name)) return false;
  if (isHeel(name) || isBoot(name) || isSandal(name) || isSneaker(name)) return true;
  if (rawSlug === "skor") return true;
  return /\b(shoes?|footwear|skor)\b/i.test(name) && !/\b(shoe pocket|shoe compartment|shoe bag)\b/i.test(name);
}

function isJumpsuitOrBodysuit(name: string): boolean {
  return /\b(jumpsuits?|bodysuits?|rompers?|playsuits?|leotards?)\b/i.test(name);
}

function isDress(name: string, rawSlug: string): boolean {
  if (isBag(name) || isShoe(name, rawSlug) || isJumpsuitOrBodysuit(name)) return false;
  if (/\b(dress(es)?|gowns?|klänning(ar)?|kaftan|caftan|sundress)\b/i.test(name)) {
    return !/\b(dress shirt|dress pants|dress shoes|skirts?)\b/i.test(name) || /\b(dress|gown|klänning)\b/i.test(name.replace(/\b(dress shirt|dress pants|dress shoes)\b/gi, ""));
  }
  if (rawSlug === "klanningar") {
    return !/\b(skirts?|kjol|suit|kostym|jumpsuit|bodysuit)\b/i.test(name);
  }
  return false;
}

function isOuterwearOrSuit(name: string, rawSlug: string): boolean {
  if (isBag(name) || isShoe(name, rawSlug)) return false;
  if (
    /\b(jackets?|coats?|blazers?|trench(coat)?|parkas?|puffers?|windbreak(er)?|overcoats?|vests?|waistcoats?|capes?|ponchos?|shackets?|overshirts?|suits?|jack(a|or)|kapp(a|or)|kavaj(er)?|rock(ar)?|väst(ar)?|kostym(er)?|bomberjack|vinterjack|herrjack|herrkappa|labbrock)\b/i.test(
      name
    )
  ) {
    return !/\b(swimsuit|bodysuit|jumpsuit|tracksuit|vest dress|tank vest)\b/i.test(
      name
    ) || /\b(jacket|coat|blazer|trench|parka|overcoat|jacka|kappa|kavaj|kostym)\b/i.test(name);
  }
  return rawSlug === "ytterklader-jackor";
}

function isKnitwear(name: string): boolean {
  if (isBag(name) || isShoe(name, "")) return false;
  return /\b(knit(ted)?|sweaters?|cardigans?|pullovers?|stickad|koft(a|or)|ulltröj|tröj(a|or))\b/i.test(
    name
  );
}

function isHoodieOrSweater(name: string, rawSlug: string): boolean {
  if (isBag(name) || isShoe(name, rawSlug)) return false;
  if (/\b(hoodies?|sweatshirts?|huvtröj|pullovers?|sweaters?|cardigans?|koft(a|or)|tröj(a|or)|fleece)\b/i.test(name)) {
    return true;
  }
  return rawSlug === "trojor-hoodies";
}

function isDenim(name: string): boolean {
  if (isBag(name) || isShoe(name, "")) return false;
  return /\b(jeans?|denim)\b/i.test(name);
}

function isTop(name: string, rawSlug: string): boolean {
  if (isBag(name) || isShoe(name, rawSlug) || isDress(name, rawSlug) || isJumpsuitOrBodysuit(name)) {
    return false;
  }
  if (
    /\b(t-shirts?|tees?|tops?|blouses?|shirts?|polos?|henley|camisole|tank top|crop top|tunic|skjort(a|or)|blus(ar)?|topp(ar)?|piké|fritidsskjorta|sommarskjorta)\b/i.test(
      name
    )
  ) {
    return !/\b(overshirt|high top|top handle|top quality)\b/i.test(name) || /\b(t-shirt|tee|blouse|shirt|polo|skjorta|blus|topp|sleeveless top|crop top|tank top)\b/i.test(name.replace(/\bovershirt\b/gi, ""));
  }
  return rawSlug === "toppar-t-shirts";
}

function isBottom(name: string, rawSlug: string): boolean {
  if (isBag(name) || isShoe(name, rawSlug) || isDress(name, rawSlug) || isJumpsuitOrBodysuit(name)) {
    return false;
  }
  if (
    /\b(jeans?|pants?|trousers?|chinos?|cargo|skirts?|shorts?|leggings?|sweatpants?|joggers?|byx(a|or)|kjol(ar)?|joggingbyx|träningsbyx|arbetsbyx|cargobyx)\b/i.test(
      name
    )
  ) {
    return !/\b(boxershorts?|underkläder|short sleeve|short dress|short jacket|short blue)\b/i.test(
      name
    ) || /\b(jeans?|pants?|trousers?|chinos?|skirt|kjol|byxor|leggings|sweatpants|joggers)\b/i.test(name);
  }
  return rawSlug === "byxor-jeans";
}

function isMatchingSet(name: string): boolean {
  if (isBag(name) || isShoe(name, "")) return false;
  return /\b(two[- ]piece|2[- ]piece|2[- ]pc|matching set|tvådelad|set med|suit set|fashion set|tracksuit|träningsoverall|kostym set)\b/i.test(
    name
  );
}

function isUnderwear(name: string, rawSlug: string): boolean {
  if (isBag(name) || isShoe(name, rawSlug)) return false;
  if (
    /\b(underwear|boxershorts?|briefs?|panties|lingerie|bra|bralette|pyjamas?|pajamas?|sleepwear|loungewear|robes?|bathrobe|socks?|stockings?|underkläder|kalsonger|strumpor|morgonrock|sovplagg|string|bikini)\b/i.test(
      name
    )
  ) {
    return true;
  }
  return rawSlug === "underklader-sovplagg";
}

function isKids(name: string, rawSlug: string): boolean {
  if (isDiaperBag(name) || isMen(name) || isWomen(name)) return false;
  if (/\b(kids?|child(ren)?|girl'?s|girls'|boy'?s|boys'|toddler|barn|flick(a|or)|pojk(e|ar)|baby girl|baby boy)\b/i.test(name)) {
    return true;
  }
  return rawSlug === "barn-leksaker" && !isBag(name);
}

function isSportOrOutdoor(name: string, rawSlug: string): boolean {
  if (/\b(fritidsskjorta|sommarskjorta|string|kalsonger|bikini)\b/i.test(name)) {
    return false;
  }
  if (isBag(name) && !/\b(bike bag|bicycle bag)\b/i.test(name)) {
    return false;
  }
  if (
    /\b(träningsoverall|tracksuit|sweatpants|joggingbyx|träningsbyx|sportbyx|sportswear|activewear|gym|athletic|cycling|bike bag|bicycle bag|mtb|hiking|mountaineering|golf|fotboll|kompressionsstrumpor|running shoes?|löparskor?)\b/i.test(
      name
    )
  ) {
    return true;
  }
  return rawSlug === "sport-friluftsliv" || rawSlug === "traningsklader-badklader" || rawSlug === "sport";
}

function isMen(name: string): boolean {
  return /\b(men|mens|men's|male|herr|herrar|män|mäns)\b/i.test(name) || /herr(jacka|kappa|skjorta|kostym|väst|byxor|jeans|tröja|cardigan|strumpor|skor)/i.test(name);
}

function isWomen(name: string): boolean {
  return /\b(women|womens|women's|ladies|female|dam|damer|kvinna|kvinnor)\b/i.test(name);
}

/**
 * Avgör om en produkt tillhör en given cirkelkategori-slug.
 * Används både vid filtrering i `/api/products?category=<slug>` och vid val
 * av cirkelbilder på startsidan så att bild och innehåll alltid matchar.
 */
export function matchesCircleCategory(
  slug: string,
  name: string,
  rawCategory: string
): boolean {
  const normalizedSlug = slugifyCategory(slug);
  const rawSlug = slugifyCategory(rawCategory);
  const n = name || "";

  switch (normalizedSlug) {
    case "kvinnor":
      return (
        !isElectronics(n, rawSlug) &&
        !isKids(n, rawSlug) &&
        !isBag(n) &&
        !isShoe(n, rawSlug) &&
        (isWomen(n) || isDress(n, rawSlug))
      );
    case "klanningar":
      return isDress(n, rawSlug) && !isKids(n, rawSlug);
    case "skor":
      return isShoe(n, rawSlug);
    case "vaskor-bagage":
      return isBag(n) && !isCosmeticOrToiletryBag(n);
    case "ytterklader-kostymer":
      return isOuterwearOrSuit(n, rawSlug);
    case "man":
      return (
        !isElectronics(n, rawSlug) &&
        !isKids(n, rawSlug) &&
        !isBag(n) &&
        !isShoe(n, rawSlug) &&
        !isDress(n, rawSlug) &&
        isMen(n)
      );
    case "toppar":
      return isTop(n, rawSlug) && !isKids(n, rawSlug);
    case "underdelar":
      return isBottom(n, rawSlug) && !isKids(n, rawSlug);
    case "stickat":
      return isKnitwear(n) && !isKids(n, rawSlug);
    case "denim":
      return isDenim(n);
    case "matchande-set":
      return isMatchingSet(n);
    case "underklader-sovklader":
      return isUnderwear(n, rawSlug);
    case "barn":
      return isKids(n, rawSlug);
    case "smycken-klockor":
      return isJewelryOrWatch(n, rawSlug);
    case "mobiltelefoner-tillbehor":
      return isPhoneOrPhoneAccessory(n, rawSlug);
    case "elektronik":
      return isElectronics(n, rawSlug);
    case "klackskor":
      return isHeel(n);
    case "stovlar":
      return isBoot(n);
    case "sandaler":
      return isSandal(n);
    case "sneakers":
      return isSneaker(n);
    case "hoodies-trojor":
      return isHoodieOrSweater(n, rawSlug) && !isKids(n, rawSlug);
    case "sport-friluftsliv":
      return isSportOrOutdoor(n, rawSlug);
    case "skonhet-halsa":
      return isBeautyOrHealth(n, rawSlug);
    case "jumpsuits-bodysuits":
      return isJumpsuitOrBodysuit(n);
    case "smartklockor":
      return isSmartwatch(n);
    case "hem-kok":
    case "hem-och-kok":
    case "hem-inredning":
      return isHomeOrKitchen(n, rawSlug);
    default:
      return false;
  }
}

export function matchesCircleCategoryProduct(slug: string, product: Product): boolean {
  return matchesCircleCategory(slug, product.name, product.category?.name ?? "");
}
