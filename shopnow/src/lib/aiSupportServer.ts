import {
  getCategoriesServer,
  getProductBySlugServer,
  getProductsServer,
} from "@/lib/catalog";
import {
  DELIVERY_STATUS_LABELS,
  getDeliveriesForCustomer,
} from "@/lib/deliveries";
import {
  formatSwedishDate,
  getCarrierLabel,
  getPaymentMethodLabel,
  getTrackingUrl,
} from "@/lib/orders";
import { getPromoMessages } from "@/lib/promoMessages";
import { CURRENCIES, type CurrencyCode, type LanguageCode } from "@/lib/locales";
import type { Category, DeliveryWithDetails, Product } from "@/types";

export interface AiChatHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface AiConversationContext {
  lastTopic?: string | null;
  lastProductSlugs?: string[];
  focusedProductSlug?: string | null;
  lastCategorySlug?: string | null;
  lastOrderNumber?: string | null;
  pendingOrderLookup?: string | null;
}

export interface AiSupportProductCard {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_price: number | null;
  stock: number;
  imageUrl: string | null;
  categoryName: string | null;
}

export interface AiSupportOrderCard {
  id: string;
  orderNumber: string;
  deliveryNumber: string;
  status: string;
  statusLabel: string;
  carrier: string;
  trackingNumber: string | null;
  trackingUrl: string | null;
  estimatedDelivery: string | null;
  total: number;
  paymentMethod: string | null;
  itemCount: number;
  firstItemName: string | null;
}

export interface AiSupportRequest {
  message: string;
  history?: AiChatHistoryItem[];
  context?: AiConversationContext;
  language?: LanguageCode;
  currency?: CurrencyCode;
  currentPath?: string | null;
  authUserId?: string | null;
  authEmail?: string | null;
}

export interface AiSupportResponse {
  reply: string;
  links: Array<{ label: string; href: string }>;
  products: AiSupportProductCard[];
  orders: AiSupportOrderCard[];
  suggestedReplies: string[];
  context: AiConversationContext;
  meta: {
    responseMs: number;
    liveDbGrounded: boolean;
    usedLlm: boolean;
    detectedTopic: string;
  };
}

// ── Currency Formatting (server-side matching client localeStore) ────────────
function formatPriceServer(sekAmount: number, currency: CurrencyCode): string {
  const cur =
    CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0];
  const converted = sekAmount * cur.rateFromSek;
  const formatted = converted.toLocaleString(cur.numberLocale, {
    minimumFractionDigits: cur.decimals,
    maximumFractionDigits: cur.decimals,
  });
  return cur.symbolPosition === "prefix"
    ? `${cur.symbol}${formatted}`
    : `${formatted} ${cur.symbol}`;
}

function isSwedishLike(lang: LanguageCode | undefined, message: string): boolean {
  if (
    /\b(hej|tjena|hallå|frakt|leverans|retur|återbetal|beställning|paket|rabatt|rea|produkter|kategorier|storlek|betalning|konto|logga in|registrera|billigast|dyrast|finns|kostar|hjälp|tack|var är|kan jag|har ni)\b/i.test(
      message
    )
  ) {
    return true;
  }
  if (
    /\b(hello|hi|shipping|delivery|return|refund|order|track|discount|sale|products|categories|size|payment|account|login|register|cheapest|expensive|price|cost|help|thanks|where is|do you have)\b/i.test(
      message
    ) &&
    !/[åäö]/i.test(message)
  ) {
    return false;
  }
  return !lang || lang === "sv" || lang === "nb" || lang === "da";
}

function stripHtml(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toProductCard(p: Product): AiSupportProductCard {
  const img =
    p.images?.find(
      (i) => i.url && !i.url.includes("picsum.photos")
    )?.url ??
    p.images?.[0]?.url ??
    null;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    compare_price: p.compare_price ?? null,
    stock: p.stock,
    imageUrl: img,
    categoryName: p.category?.name ?? null,
  };
}

function toOrderCard(d: DeliveryWithDetails): AiSupportOrderCard {
  const currentStep =
    d.timeline.find((s) => s.current) ?? d.timeline[d.timeline.length - 1];
  const trackingUrl = getTrackingUrl({
    tracking_number: d.tracking_number ?? d.order.tracking_number,
    carrier: d.carrier ?? d.order.carrier,
    tracking_url: d.tracking_url ?? d.order.tracking_url,
  });
  return {
    id: d.id,
    orderNumber: d.order.order_number || d.delivery_number,
    deliveryNumber: d.delivery_number,
    status: d.status,
    statusLabel:
      currentStep?.title ||
      DELIVERY_STATUS_LABELS[d.status] ||
      d.status,
    carrier: getCarrierLabel(d.carrier ?? d.order.carrier),
    trackingNumber: d.tracking_number ?? d.order.tracking_number ?? null,
    trackingUrl,
    estimatedDelivery: d.estimated_delivery
      ? formatSwedishDate(d.estimated_delivery)
      : null,
    total: d.order.total,
    paymentMethod: d.order.payment_method
      ? getPaymentMethodLabel(d.order.payment_method)
      : null,
    itemCount: d.items.reduce((acc, i) => acc + i.quantity, 0),
    firstItemName: d.items[0]?.name ?? null,
  };
}

// ── Synonym & Search Normalization ──────────────────────────────────────────
const SYNONYM_GROUPS: string[][] = [
  ["jacka", "jackor", "kappa", "kappor", "coat", "jacket", "outerwear", "ytterkläder", "vindjacka"],
  ["klänning", "klänningar", "dress", "dresses"],
  ["byxa", "byxor", "jeans", "chino", "chinos", "pants", "trousers", "leggings", "shorts"],
  ["tröja", "tröjor", "hoodie", "sweatshirt", "stickad", "sweater", "jumper", "pullover", "cardigan"],
  ["topp", "toppar", "t-shirt", "tshirt", "linne", "blus", "skjorta", "shirt", "blouse", "top"],
  ["sko", "skor", "sneakers", "stövlar", "boots", "sandaler", "sandals", "shoes", "klackar", "heels"],
  ["väska", "väskor", "ryggsäck", "handväska", "bag", "bags", "backpack", "tote", "plånbok", "wallet"],
  ["smycke", "smycken", "halsband", "örhängen", "armband", "ring", "jewelry", "necklace", "earrings", "bracelet"],
  ["klocka", "klockor", "smartklocka", "smartwatch", "watch", "watches"],
  ["hem", "kök", "inredning", "belysning", "lampa", "home", "kitchen", "decor", "lamp"],
  ["elektronik", "hörlurar", "laddare", "mobil", "skal", "electronics", "headphones", "charger", "phone"],
  ["sport", "träning", "gym", "yoga", "fitness", "activewear", "sportkläder"],
  ["skönhet", "smink", "hudvård", "hår", "parfym", "beauty", "makeup", "skincare"],
  ["herr", "man", "män", "men", "mens"],
  ["dam", "kvinna", "kvinnor", "women", "womens"],
  ["barn", "baby", "kids", "children"],
  ["underkläder", "bh", "trosor", "kalsonger", "pyjamas", "sovplagg", "underwear", "sleepwear", "lingerie"],
];

const STOP_WORDS = new Set([
  "jag", "vill", "ha", "köpa", "leta", "letar", "efter", "hitta", "visa", "mig",
  "har", "ni", "finns", "det", "någon", "några", "ett", "en", "den", "detta",
  "för", "med", "på", "av", "i", "till", "om", "och", "eller", "som", "är",
  "kan", "du", "sök", "söker", "produkt", "produkter", "vara", "varor", "pris",
  "kostar", "vad", "vilken", "vilka", "hur", "mycket", "bra", "bästa", "snygg",
  "snygga", "fin", "fina", "nya", "nytt", "billig", "billiga", "billigast",
  "dyr", "dyrast", "under", "över", "max", "minst", "mellan", "kr", "sek",
  "eur", "usd", "rea", "rabatt", "erbjudande", "erbjudanden", "kampanj",
  "do", "you", "have", "any", "show", "me", "find", "search", "looking", "for",
  "buy", "want", "the", "a", "an", "with", "in", "on", "to", "of", "and", "or",
  "is", "are", "what", "which", "how", "much", "best", "new", "cheap",
  "cheapest", "expensive", "price", "sale", "discount", "deals", "products",
  "items", "noweste", "nu75", "snälla", "please", "tack", "thanks", "gärna",
  "mer", "fler", "andra", "första", "tredje", "hej", "hi", "hello",
]);

function expandTokens(rawTokens: string[]): string[] {
  const expanded = new Set<string>(rawTokens);
  for (const tok of rawTokens) {
    for (const group of SYNONYM_GROUPS) {
      if (group.some((w) => w === tok || (tok.length >= 4 && w.startsWith(tok)))) {
        for (const syn of group) expanded.add(syn);
      }
    }
  }
  return Array.from(expanded);
}

interface ParsedPriceFilter {
  minSek?: number;
  maxSek?: number;
}

function parsePriceFilter(text: string, currency: CurrencyCode): ParsedPriceFilter {
  const cur = CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0];
  const toSek = (val: number) => (cur.rateFromSek > 0 ? val / cur.rateFromSek : val);
  const lower = text.toLowerCase();

  const betweenMatch = lower.match(
    /(?:mellan|between)\s+(\d[\d\s]*)\s*(?:och|to|and|-|–)\s*(\d[\d\s]*)/i
  );
  if (betweenMatch) {
    const a = Number(betweenMatch[1].replace(/\s/g, ""));
    const b = Number(betweenMatch[2].replace(/\s/g, ""));
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return { minSek: toSek(Math.min(a, b)), maxSek: toSek(Math.max(a, b)) };
    }
  }

  const maxMatch = lower.match(
    /(?:under|max|högst|upp till|below|less than|up to)\s+(\d[\d\s]*)\s*(?:kr|sek|eur|€|\$|£|nok|dkk|pln)?/i
  );
  if (maxMatch) {
    const val = Number(maxMatch[1].replace(/\s/g, ""));
    if (Number.isFinite(val) && val > 0) return { maxSek: toSek(val) };
  }

  const minMatch = lower.match(
    /(?:över|minst|från|above|over|at least|from)\s+(\d[\d\s]*)\s*(?:kr|sek|eur|€|\$|£|nok|dkk|pln)/i
  );
  if (minMatch) {
    const val = Number(minMatch[1].replace(/\s/g, ""));
    if (Number.isFinite(val) && val > 0) return { minSek: toSek(val) };
  }

  return {};
}

function searchProductsSmart(
  catalog: Product[],
  rawQuery: string,
  options: {
    priceFilter?: ParsedPriceFilter;
    saleOnly?: boolean;
    sortMode?: "relevance" | "cheapest" | "expensive" | "newest" | "discount";
    categorySlug?: string | null;
    limit?: number;
  } = {}
): Product[] {
  const {
    priceFilter,
    saleOnly = false,
    sortMode = "relevance",
    categorySlug = null,
    limit = 4,
  } = options;

  let pool = catalog.filter((p) => p.is_active !== 0);

  if (categorySlug) {
    pool = pool.filter((p) => p.category?.slug === categorySlug);
  }
  if (saleOnly) {
    pool = pool.filter(
      (p) => typeof p.compare_price === "number" && p.compare_price > p.price
    );
  }
  if (priceFilter?.maxSek !== undefined) {
    pool = pool.filter((p) => p.price <= priceFilter.maxSek!);
  }
  if (priceFilter?.minSek !== undefined) {
    pool = pool.filter((p) => p.price >= priceFilter.minSek!);
  }

  const baseTokens = rawQuery
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  if (baseTokens.length === 0) {
    const sorted = [...pool];
    if (sortMode === "cheapest") sorted.sort((a, b) => a.price - b.price);
    else if (sortMode === "expensive") sorted.sort((a, b) => b.price - a.price);
    else if (sortMode === "discount") {
      sorted.sort((a, b) => {
        const da =
          a.compare_price && a.compare_price > a.price
            ? (a.compare_price - a.price) / a.compare_price
            : 0;
        const db =
          b.compare_price && b.compare_price > b.price
            ? (b.compare_price - b.price) / b.compare_price
            : 0;
        return db - da;
      });
    } else if (sortMode === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    return sorted.slice(0, limit);
  }

  const expanded = expandTokens(baseTokens);
  const scored: Array<{ product: Product; score: number }> = [];

  for (const product of pool) {
    const nameLower = product.name.toLowerCase();
    const catLower = (product.category?.name ?? "").toLowerCase();
    const descLower = stripHtml(product.description).toLowerCase();
    let score = 0;

    for (const tok of baseTokens) {
      if (nameLower.includes(tok)) score += 10;
      if (catLower.includes(tok)) score += 6;
      if (descLower.includes(tok)) score += 3;
    }

    if (score === 0) {
      for (const syn of expanded) {
        if (nameLower.includes(syn)) score += 5;
        else if (catLower.includes(syn)) score += 3;
        else if (descLower.includes(syn)) score += 1.5;
      }
    }

    if (score > 0) {
      // Slight boost for in-stock items
      if (product.stock > 0) score += 0.5;
      scored.push({ product, score });
    }
  }

  scored.sort((a, b) => {
    if (sortMode === "cheapest") return a.product.price - b.product.price;
    if (sortMode === "expensive") return b.product.price - a.product.price;
    if (sortMode === "discount") {
      const da =
        a.product.compare_price && a.product.compare_price > a.product.price
          ? (a.product.compare_price - a.product.price) / a.product.compare_price
          : 0;
      const db =
        b.product.compare_price && b.product.compare_price > b.product.price
          ? (b.product.compare_price - b.product.price) / b.product.compare_price
          : 0;
      return db - da || b.score - a.score;
    }
    if (sortMode === "newest") {
      return (
        new Date(b.product.created_at).getTime() -
          new Date(a.product.created_at).getTime() || b.score - a.score
      );
    }
    return b.score - a.score;
  });

  return scored.slice(0, limit).map((s) => s.product);
}

function matchCategoryInQuery(
  categories: Category[],
  query: string
): Category | null {
  const q = query.toLowerCase();
  for (const cat of categories) {
    const name = cat.name.toLowerCase();
    const slug = cat.slug.toLowerCase().replace(/-/g, " ");
    if (q.includes(name) || q.includes(slug)) {
      return cat;
    }
  }
  return null;
}

function extractOrderReference(text: string): string | null {
  const match = text.match(
    /\b((?:ORD|DEL|NW|SN|SH)[-_]?[A-Z0-9]{4,24}|#[A-Z0-9-]{4,20})\b/i
  );
  if (match) return match[1].replace(/^#/, "").trim();
  return null;
}

function extractEmailAddress(text: string): string | null {
  const match = text.match(/\b([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})\b/i);
  return match ? match[1].trim().toLowerCase() : null;
}

function extractCurrentProductSlug(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  const match = pathname.match(/^\/products\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : null;
}

function resolveReferencedProduct(
  message: string,
  recentProducts: Product[],
  currentPageProduct: Product | null
): Product | null {
  const q = message.toLowerCase();

  if (/\b(första|nr\s*1|nummer\s*1|first|#1)\b/i.test(q) && recentProducts[0]) {
    return recentProducts[0];
  }
  if (/\b(andra|nr\s*2|nummer\s*2|second|#2)\b/i.test(q) && recentProducts[1]) {
    return recentProducts[1];
  }
  if (/\b(tredje|nr\s*3|nummer\s*3|third|#3)\b/i.test(q) && recentProducts[2]) {
    return recentProducts[2];
  }
  if (/\b(fjärde|nr\s*4|nummer\s*4|fourth|#4)\b/i.test(q) && recentProducts[3]) {
    return recentProducts[3];
  }
  if (/\b(billigast|billigaste|cheapest|lowest price)\b/i.test(q) && recentProducts.length > 0) {
    return [...recentProducts].sort((a, b) => a.price - b.price)[0];
  }
  if (/\b(dyrast|dyraste|most expensive|highest price)\b/i.test(q) && recentProducts.length > 0) {
    return [...recentProducts].sort((a, b) => b.price - a.price)[0];
  }

  // Referencing the currently viewed product page ("denna produkt", "den här", "this item")
  if (
    currentPageProduct &&
    /\b(denna|den här|detta|den|this product|this item|it)\b/i.test(q)
  ) {
    return currentPageProduct;
  }

  // Referencing single recently discussed product
  if (
    recentProducts.length > 0 &&
    /\b(den|denna|den här|det|it|that one|this one)\b/i.test(q)
  ) {
    return recentProducts[0];
  }

  return null;
}

function buildProductDetailsReply(
  product: Product,
  isSv: boolean,
  currency: CurrencyCode
): {
  reply: string;
  links: Array<{ label: string; href: string }>;
  suggestedReplies: string[];
} {
  const priceStr = formatPriceServer(product.price, currency);
  const hasSale =
    typeof product.compare_price === "number" &&
    product.compare_price > product.price;
  const discountPct = hasSale
    ? Math.round(
        ((product.compare_price! - product.price) / product.compare_price!) * 100
      )
    : 0;
  const freeShipThreshold = 390;
  const qualifiesFreeShipping = product.price >= freeShipThreshold;
  const remainingForFree = Math.max(0, freeShipThreshold - product.price);
  const cleanDesc = stripHtml(product.description);
  const shortDesc =
    cleanDesc.length > 220 ? `${cleanDesc.slice(0, 217).trim()}…` : cleanDesc;

  const lines: string[] = [];
  if (isSv) {
    lines.push(`Här är aktuell produktinformation för **${product.name}**:`);
    lines.push(
      `• Pris: ${priceStr}${
        hasSale
          ? ` (ord. ${formatPriceServer(product.compare_price!, currency)}, −${discountPct}%)`
          : ""
      }`
    );
    lines.push(
      `• Lagerstatus: ${
        product.stock > 0
          ? `I lager (${product.stock} st tillgängliga)`
          : "Tillfälligt slut i lager"
      }`
    );
    if (product.category?.name) {
      lines.push(`• Kategori: ${product.category.name}`);
    }
    if (product.color || product.size) {
      const parts = [
        product.color ? `Färg: ${product.color}` : null,
        product.size ? `Storlek: ${product.size}` : null,
      ].filter(Boolean);
      lines.push(`• ${parts.join(" · ")}`);
    }
    lines.push(
      qualifiesFreeShipping
        ? `• Frakt: Fri standardfrakt ingår (order över ${formatPriceServer(freeShipThreshold, currency)})`
        : `• Frakt: Standardfrakt ${formatPriceServer(49, currency)} (lägg till ${formatPriceServer(remainingForFree, currency)} för fri frakt)`
    );
    if (shortDesc) {
      lines.push(`\nBeskrivning: ${shortDesc}`);
    }
  } else {
    lines.push(`Here are the current details for **${product.name}**:`);
    lines.push(
      `• Price: ${priceStr}${
        hasSale
          ? ` (was ${formatPriceServer(product.compare_price!, currency)}, −${discountPct}%)`
          : ""
      }`
    );
    lines.push(
      `• Availability: ${
        product.stock > 0
          ? `In stock (${product.stock} available)`
          : "Currently out of stock"
      }`
    );
    if (product.category?.name) {
      lines.push(`• Category: ${product.category.name}`);
    }
    lines.push(
      qualifiesFreeShipping
        ? `• Shipping: Free standard shipping included (orders over ${formatPriceServer(freeShipThreshold, currency)})`
        : `• Shipping: Standard ${formatPriceServer(49, currency)} (add ${formatPriceServer(remainingForFree, currency)} for free shipping)`
    );
    if (shortDesc) {
      lines.push(`\nDescription: ${shortDesc}`);
    }
  }

  return {
    reply: lines.join("\n"),
    links: [
      {
        label: isSv ? "Öppna produktsidan" : "View product page",
        href: `/products/${product.slug}`,
      },
      {
        label: isSv ? "Visa fraktvillkor" : "Shipping info",
        href: "/shipping",
      },
    ],
    suggestedReplies: isSv
      ? ["Storleksguide", "Retur & öppet köp", "Visa liknande på rea"]
      : ["Size guide", "Returns & refunds", "Show deals"],
  };
}

// ── Optional Grounded LLM Polishing (strictly verified DB context only) ─────
async function tryGroundedLlmReply(params: {
  message: string;
  history: AiChatHistoryItem[];
  isSv: boolean;
  currency: CurrencyCode;
  groundedFacts: string;
  draftReply: string;
}): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!geminiKey && !openaiKey) return null;

  const systemPrompt = [
    "You are Noweste's 24/7 professional AI Customer Service assistant (SHEIN.com style: warm, fast, concise, structured, helpful).",
    "The store name is Noweste (previously known as NU75). Support email: support@noweste.com.",
    "STRICT ANTI-HALLUCINATION RULES:",
    "1. NEVER invent product names, prices, discounts, stock levels, promo codes, order numbers, tracking numbers, or order statuses.",
    "2. Use ONLY the verified live database facts provided below. Never translate or alter database product names.",
    "3. Reply in the exact language of the customer's latest message (default Swedish if unclear).",
    "4. Keep answers clear, polite, well-structured (short bullet points where helpful), and concise (max ~140 words).",
    "",
    "VERIFIED LIVE DATABASE & POLICY FACTS:",
    params.groundedFacts,
    "",
    "VERIFIED DRAFT ANSWER:",
    params.draftReply,
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    if (geminiKey) {
      const contents = [
        ...params.history.slice(-6).map((h) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: h.text }],
        })),
        { role: "user", parts: [{ text: params.message }] },
      ];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.2, maxOutputTokens: 360 },
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text.trim().length > 10) {
          return text.trim();
        }
      }
    } else if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: process.env.OPENAI_SUPPORT_MODEL || "gpt-4o-mini",
          temperature: 0.2,
          max_tokens: 360,
          messages: [
            { role: "system", content: systemPrompt },
            ...params.history.slice(-6).map((h) => ({
              role: h.role,
              content: h.text,
            })),
            { role: "user", content: params.message },
          ],
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content;
        if (typeof text === "string" && text.trim().length > 10) {
          return text.trim();
        }
      }
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }

  return null;
}

// ── Main Server-Side AI Customer Service Orchestrator ───────────────────────
export async function generateAiSupportResponse(
  req: AiSupportRequest
): Promise<AiSupportResponse> {
  const startedAt = Date.now();
  const message = (req.message ?? "").trim();
  const language: LanguageCode = req.language ?? "sv";
  const currency: CurrencyCode = req.currency ?? "SEK";
  const history = Array.isArray(req.history) ? req.history.slice(-10) : [];
  const prevCtx: AiConversationContext = req.context ?? {};
  const isSv = isSwedishLike(language, message);
  const q = message.toLowerCase();

  const currentSlug = extractCurrentProductSlug(req.currentPath);

  // Load live DB data in parallel (all cached/fast)
  const [catalog, categories, promos, currentPageProduct] = await Promise.all([
    getProductsServer().catch(() => [] as Product[]),
    getCategoriesServer().catch(() => [] as Category[]),
    getPromoMessages(false).catch(() => []),
    currentSlug
      ? getProductBySlugServer(currentSlug).catch(() => null)
      : Promise.resolve(null),
  ]);

  // Resolve recently discussed products from context
  const recentProducts: Product[] = (prevCtx.lastProductSlugs ?? [])
    .map((slug) => catalog.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p));
  if (
    prevCtx.focusedProductSlug &&
    !recentProducts.some((p) => p.slug === prevCtx.focusedProductSlug)
  ) {
    const focused = catalog.find((p) => p.slug === prevCtx.focusedProductSlug);
    if (focused) recentProducts.unshift(focused);
  }

  const nextCtx: AiConversationContext = { ...prevCtx };
  let detectedTopic = "general";
  let reply = "";
  let links: Array<{ label: string; href: string }> = [];
  let products: AiSupportProductCard[] = [];
  let orders: AiSupportOrderCard[] = [];
  let suggestedReplies: string[] = [];

  const emailInMessage = extractEmailAddress(message);
  const orderRefInMessage = extractOrderReference(message);

  // ── 1. Pending Guest Order Verification Follow-up ─────────────────────────
  const isOrderFollowupWithEmail =
    Boolean(emailInMessage) &&
    (Boolean(prevCtx.pendingOrderLookup) ||
      prevCtx.lastTopic === "orders" ||
      Boolean(orderRefInMessage));

  // ── 2. Order / Tracking / Delivery Lookup (Live DB) ───────────────────────
  const asksAboutOrders =
    isOrderFollowupWithEmail ||
    Boolean(orderRefInMessage) ||
    /(spår|spårningsnummer|paket|order|ordernummer|beställning|var är min|leveransstatus|track|tracking|parcel|where is my|min order|mina ordrar|orderstatus)/i.test(
      q
    );

  const asksAboutCancelOrAddress =
    /(avbeställ|avboka|avbryt|ändra adress|fel adress|cancel|change address|edit order|annuller)/i.test(
      q
    );

  if (asksAboutOrders || asksAboutCancelOrAddress) {
    detectedTopic = asksAboutCancelOrAddress ? "cancel" : "orders";
    nextCtx.lastTopic = detectedTopic;

    const lookupIdentity =
      req.authUserId || req.authEmail
        ? { userId: req.authUserId ?? null, email: req.authEmail ?? null }
        : emailInMessage
          ? { userId: null, email: emailInMessage }
          : null;

    const targetOrderRef = orderRefInMessage ?? prevCtx.pendingOrderLookup ?? null;

    if (lookupIdentity) {
      const deliveries = await getDeliveriesForCustomer(lookupIdentity).catch(
        () => [] as DeliveryWithDetails[]
      );

      let matchedDeliveries = deliveries;
      if (targetOrderRef) {
        const cleanRef = targetOrderRef.toLowerCase();
        matchedDeliveries = deliveries.filter(
          (d) =>
            d.order.order_number?.toLowerCase().includes(cleanRef) ||
            d.delivery_number.toLowerCase().includes(cleanRef) ||
            d.tracking_number?.toLowerCase().includes(cleanRef) ||
            d.order.id.toLowerCase() === cleanRef
        );
      }

      if (asksAboutCancelOrAddress) {
        const latest = matchedDeliveries[0] ?? deliveries[0];
        if (latest) {
          orders = [toOrderCard(latest)];
          nextCtx.lastOrderNumber = latest.order.order_number;
          const canModify =
            latest.status === "ORDER_RECEIVED" ||
            latest.status === "PAYMENT_CONFIRMED" ||
            latest.status === "PROCESSING";
          reply = isSv
            ? canModify
              ? `Din beställning **#${latest.order.order_number}** har just nu status **${DELIVERY_STATUS_LABELS[latest.status]}** och har ännu inte skickats. Kontakta oss omgående på support@noweste.com med ordernummer #${latest.order.order_number} så hjälper vi dig att avboka eller uppdatera leveransadressen!`
              : `Din beställning **#${latest.order.order_number}** har redan status **${DELIVERY_STATUS_LABELS[latest.status]}** och kan därför tyvärr inte längre ändras eller avbokas före leverans. Du har däremot alltid **30 dagars öppet köp** med kostnadsfri retur när paketet kommit fram.`
            : canModify
              ? `Your order **#${latest.order.order_number}** currently has status **${latest.status}** and has not been dispatched yet. Please contact support@noweste.com immediately with #${latest.order.order_number} to cancel or update your delivery address.`
              : `Your order **#${latest.order.order_number}** is already **${latest.status}** and can no longer be modified before delivery. Once it arrives, you are covered by our **30-day return policy**.`;
        } else {
          reply = isSv
            ? "Du kan avboka en beställning eller ändra leveransadress kostnadsfritt så länge paketet inte har skickats. Kontakta vår kundservice på support@noweste.com så snart som möjligt och ange ditt ordernummer."
            : "You can cancel an order or update the shipping address free of charge as long as the parcel hasn't been dispatched. Contact support@noweste.com right away with your order number.";
        }
        links = [
          { label: isSv ? "Mina beställningar" : "My Orders", href: "/orders" },
          { label: isSv ? "Kontakta kundservice" : "Contact Support", href: "/contact" },
        ];
        suggestedReplies = isSv
          ? ["Hur gör jag en retur?", "Frakt & leveranstid", "Kontakta kundservice"]
          : ["How do returns work?", "Shipping & delivery", "Contact support"];
      } else if (matchedDeliveries.length > 0) {
        orders = matchedDeliveries.slice(0, 3).map(toOrderCard);
        nextCtx.lastOrderNumber = orders[0].orderNumber;
        nextCtx.pendingOrderLookup = null;
        const primary = orders[0];
        const summaryLines = orders.map((o) => {
          const trackPart = o.trackingNumber
            ? ` · Spårningsnr: ${o.trackingNumber}`
            : "";
          const etaPart = o.estimatedDelivery
            ? ` · Beräknad leverans: ${o.estimatedDelivery}`
            : "";
          return `• **#${o.orderNumber}** — ${o.statusLabel} (${o.carrier}${trackPart}${etaPart}) · ${formatPriceServer(o.total, currency)}`;
        });
        reply = isSv
          ? `Här är din aktuella order- och leveransstatus direkt från vårt system:\n${summaryLines.join("\n")}${
              primary.trackingNumber
                ? "\n\nKlicka på orderkortet nedan för fullständig spårningstidslinje."
                : "\n\nSpårningsnumret aktiveras automatiskt så snart fraktbolaget skannat paketet."
            }`
          : `Here is your live order & delivery status directly from our system:\n${summaryLines.join("\n")}`;
        links = [
          { label: isSv ? "Öppna Mina beställningar" : "Open My Orders", href: "/orders" },
        ];
        if (primary.trackingUrl) {
          links.push({
            label: isSv ? "Spåra hos fraktbolaget" : "Track with carrier",
            href: primary.trackingUrl,
          });
        }
        suggestedReplies = isSv
          ? ["Kan jag ändra leveransadress?", "Hur gör jag en retur?", "När kommer återbetalning?"]
          : ["Change shipping address", "How to return?", "Refund timeline"];
      } else if (targetOrderRef) {
        nextCtx.pendingOrderLookup = null;
        reply = isSv
          ? `Jag hittar tyvärr ingen beställning med referens **${targetOrderRef}** kopplad till den angivna e-postadressen/kontot. Kontrollera gärna stavningen av ordernumret eller att du är inloggad med samma e-postadress som användes vid köpet.`
          : `I couldn't find an order matching **${targetOrderRef}** for this account/email. Please double-check the order number or make sure you're signed in with the email used at checkout.`;
        links = [
          { label: isSv ? "Mina beställningar" : "My Orders", href: "/orders" },
          { label: isSv ? "Kontakta kundservice" : "Contact Support", href: "/contact" },
        ];
        suggestedReplies = isSv
          ? ["Kontakta kundservice", "Jag fick ingen orderbekräftelse", "Frakt & leveranstid"]
          : ["Contact support", "Missing order confirmation", "Shipping info"];
      } else {
        reply = isSv
          ? "Jag hittar inga registrerade beställningar på ditt konto just nu. Om du beställde som gäst med en annan e-postadress kan du skriva både ditt ordernummer och din e-postadress här, så kollar jag upp statusen direkt!"
          : "I couldn't find any orders under your account right now. If you ordered with a different email, share your order number and email address here and I'll look it up right away!";
        links = [
          { label: isSv ? "Mina beställningar" : "My Orders", href: "/orders" },
          { label: isSv ? "Utforska produkter" : "Explore products", href: "/kategorier" },
        ];
        suggestedReplies = isSv
          ? ["Visa aktuella erbjudanden", "Vad har ni för nyheter?", "Kontakta kundservice"]
          : ["Current deals", "New arrivals", "Contact support"];
      }
    } else {
      // Guest user without email yet — NEVER guess order status
      if (targetOrderRef) {
        nextCtx.pendingOrderLookup = targetOrderRef;
      }
      reply = isSv
        ? targetOrderRef
          ? `För att skydda dina kunduppgifter behöver jag verifiera att order **#${targetOrderRef}** tillhör dig. Skriv e-postadressen du använde vid beställningen här i chatten (eller logga in på ditt konto), så hämtar jag live-status och spårningsnummer direkt!`
          : "Logga in på ditt Noweste-konto så hämtar jag alla dina beställningar, leveransstatus och spårningsnummer direkt! Du kan också skriva ditt **ordernummer + e-postadress** här i chatten."
        : targetOrderRef
          ? `To protect your privacy, please share the email address used for order **#${targetOrderRef}** (or sign in to your account), and I'll fetch live status and tracking immediately!`
          : "Sign in to your Noweste account and I'll fetch your live orders and tracking numbers immediately — or share your **order number + email address** right here.";
      links = [
        { label: isSv ? "Logga in" : "Sign In", href: "/auth/login" },
        { label: isSv ? "Mina beställningar" : "My Orders", href: "/orders" },
      ];
      suggestedReplies = isSv
        ? ["Frakt & leveranstid", "Hur gör jag en retur?", "Problem med inloggning"]
        : ["Shipping & delivery", "Returns & refunds", "Login help"];
    }
  }

  // ── 3. Contextual Follow-Up on Previously Discussed or Currently Viewed Product ──
  if (!reply) {
    const isProductFollowUp =
      /(den första|den andra|den tredje|nr\s*[1-4]|nummer\s*[1-4]|berätta mer|mer info|mer information|finns den i lager|i lager|lagerstatus|vilka storlekar|vilka färger|har den rabatt|vad kostar den|vad kostar frakten på den|first one|second one|tell me more|in stock|details about)/i.test(
        q
      ) ||
      (Boolean(currentPageProduct) &&
        /(denna|den här|this product|this item)/i.test(q) &&
        /(pris|kostar|lager|storlek|färg|rabatt|frakt|material|beskriv|info|price|stock|size|discount|shipping|details)/i.test(
          q
        ));

    if (isProductFollowUp) {
      const target = resolveReferencedProduct(
        message,
        recentProducts,
        currentPageProduct
      );
      if (target) {
        detectedTopic = "product_detail";
        nextCtx.lastTopic = "products";
        nextCtx.focusedProductSlug = target.slug;
        const details = buildProductDetailsReply(target, isSv, currency);
        reply = details.reply;
        links = details.links;
        products = [toProductCard(target)];
        suggestedReplies = details.suggestedReplies;
      }
    }
  }

  // ── 4. Active Discounts, Sales & Campaigns (Live DB) ──────────────────────
  if (
    !reply &&
    /(rabatt|rabattkod|rea|erbjudande|erbjudanden|kampanj|kampanjer|billigast|sale|discount|promo|coupon|deal|deals|offers)/i.test(
      q
    ) &&
    !/(betal|kort|swish|klarna)/i.test(q)
  ) {
    detectedTopic = "discounts";
    nextCtx.lastTopic = "discounts";

    const priceFilter = parsePriceFilter(message, currency);
    const saleProducts = searchProductsSmart(catalog, message, {
      saleOnly: true,
      priceFilter,
      sortMode: /billigast|cheapest/i.test(q) ? "cheapest" : "discount",
      limit: 4,
    });

    const totalSaleCount = catalog.filter(
      (p) => typeof p.compare_price === "number" && p.compare_price > p.price
    ).length;

    const promoLines = promos
      .slice(0, 3)
      .map((p) => `• ${p.badge ? `[${p.badge}] ` : ""}${p.text}`);

    if (saleProducts.length > 0) {
      products = saleProducts.map(toProductCard);
      nextCtx.lastProductSlugs = saleProducts.map((p) => p.slug);
      nextCtx.focusedProductSlug = saleProducts[0].slug;
    }

    if (isSv) {
      const parts: string[] = [];
      if (promoLines.length > 0) {
        parts.push(`Aktuella kampanjer hos Noweste just nu:\n${promoLines.join("\n")}`);
      }
      if (totalSaleCount > 0) {
        parts.push(
          `Vi har just nu **${totalSaleCount.toLocaleString("sv-SE")} produkter med nedsatt pris** i butiken.${
            products.length > 0
              ? " Här är några av våra bästa aktuella erbjudanden:"
              : ""
          }`
        );
      } else {
        parts.push(
          "Just nu finns inga separata rabattkoder utöver de priser och kampanjer som visas direkt i butiken."
        );
      }
      parts.push(
        `Tips: Registrerade kunder som godkänt nyhetsbrev får automatiskt exklusiva erbjudanden och kampanjer från noreply@noweste.com.`
      );
      reply = parts.join("\n\n");
    } else {
      const parts: string[] = [];
      if (promoLines.length > 0) {
        parts.push(`Active campaigns at Noweste right now:\n${promoLines.join("\n")}`);
      }
      if (totalSaleCount > 0) {
        parts.push(
          `We currently have **${totalSaleCount} discounted products** live in the store.`
        );
      }
      reply = parts.join("\n\n");
    }

    links = [
      { label: isSv ? "Se alla erbjudanden" : "View all deals", href: "/deals" },
      { label: isSv ? "Alla kategorier" : "All categories", href: "/kategorier" },
    ];
    suggestedReplies = isSv
      ? ["Berätta mer om den första", "Vilken är billigast?", "Visa nyheter"]
      : ["Tell me about the first one", "Which is cheapest?", "Show new arrivals"];
  }

  // ── 5. New Arrivals (Live DB) ─────────────────────────────────────────────
  if (
    !reply &&
    /(nyheter|nyhet|senaste|nyinkommet|nya produkter|new arrivals|new in|latest products)/i.test(
      q
    )
  ) {
    detectedTopic = "new_arrivals";
    nextCtx.lastTopic = "products";

    const newest = searchProductsSmart(catalog, message, {
      sortMode: "newest",
      priceFilter: parsePriceFilter(message, currency),
      limit: 4,
    });
    products = newest.map(toProductCard);
    nextCtx.lastProductSlugs = newest.map((p) => p.slug);
    nextCtx.focusedProductSlug = newest[0]?.slug ?? null;

    reply = isSv
      ? `Här är de senaste nyheterna direkt från Nowestes sortiment (totalt ${catalog.length.toLocaleString("sv-SE")} produkter i butiken just nu):`
      : `Here are the latest new arrivals directly from Noweste's catalog (${catalog.length} products currently available):`;
    links = [
      { label: isSv ? "Se alla nyheter" : "See all new arrivals", href: "/new-arrivals" },
    ];
    suggestedReplies = isSv
      ? ["Berätta mer om den första", "Visa produkter på rea", "Vilka kategorier har ni?"]
      : ["Details on the first one", "Show discounted items", "What categories do you have?"];
  }

  // ── 6. Categories & Store Catalog Overview (Live DB) ──────────────────────
  if (
    !reply &&
    /(kategorier|kategori|sortiment|vad säljer ni|hur många produkter|categories|what do you sell|catalog)/i.test(
      q
    )
  ) {
    detectedTopic = "categories";
    nextCtx.lastTopic = "categories";

    const countsByCat = new Map<string, number>();
    for (const p of catalog) {
      if (p.category?.slug) {
        countsByCat.set(
          p.category.slug,
          (countsByCat.get(p.category.slug) ?? 0) + 1
        );
      }
    }

    const activeCatsWithCounts = categories
      .map((c) => ({ cat: c, count: countsByCat.get(c.slug) ?? 0 }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const catList = activeCatsWithCounts
      .map((x) => `• ${x.cat.name} (${x.count} produkter)`)
      .join("\n");

    reply = isSv
      ? `Noweste har just nu **${catalog.length.toLocaleString("sv-SE")} aktiva produkter** fördelade på **${categories.length} kategorier**. Här är några av våra största kategorier:\n${catList}\n\nSkriv gärna vad du letar efter (t.ex. "jackor under 500 kr" eller "smycken på rea") så tar jag fram passande produkter direkt!`
      : `Noweste currently offers **${catalog.length} active products** across **${categories.length} categories**. Top categories:\n${catList}\n\nTell me what you're looking for (e.g. "jackets under 500 kr") and I'll find matching items right away!`;

    links = [
      { label: isSv ? "Utforska alla kategorier" : "Explore all categories", href: "/kategorier" },
      ...activeCatsWithCounts.slice(0, 3).map((x) => ({
        label: x.cat.name,
        href: `/category/${x.cat.slug}`,
      })),
    ];
    suggestedReplies = isSv
      ? ["Visa produkter på rea", "Visa nyheter", "Frakt & leveranstid"]
      : ["Show deals", "Show new arrivals", "Shipping info"];
  }

  // ── 7. Returns, Refunds & 3-Year Claims (Reklamation) ─────────────────────
  if (
    !reply &&
    /(retur|returnera|återbetal|pengar tillbaka|reklam|byta|byte|skadad|trasig|defekt|fel vara|ångerrätt|öppet köp|return|refund|exchange|damaged|defective|warranty)/i.test(
      q
    )
  ) {
    detectedTopic = "returns";
    nextCtx.lastTopic = "returns";

    const asksRefundTime = /(återbetal|pengar|hur lång tid|när får jag|refund|how long)/i.test(q);
    const asksDamaged = /(skadad|trasig|defekt|reklam|fel vara|damaged|defective|broken)/i.test(q);

    if (asksDamaged) {
      reply = isSv
        ? "Det var tråkigt att höra att varan är skadad eller felaktig! Hos Noweste har du **3 års reklamationsrätt** enligt konsumentköplagen och vi står för samtliga kostnader vid godkänd reklamation.\n\nGör så här:\n1. Mejla **support@noweste.com** med ditt ordernummer.\n2. Beskriv felet kort och bifoga gärna tydliga foton på varan (och emballaget vid transportskada).\n3. Vi hjälper dig snabbt med ny vara, reparation eller full återbetalning."
        : "I'm sorry to hear your item arrived damaged or defective! At Noweste you have a **3-year warranty** and we cover all costs for approved claims.\n\nPlease email **support@noweste.com** with your order number, a brief description, and photos of the issue so we can arrange a replacement or full refund right away.";
    } else if (asksRefundTime) {
      reply = isSv
        ? "Så snart vi mottagit och godkänt din retur påbörjar vi återbetalningen till samma betalsätt du använde vid köpet:\n• **Swish:** vanligtvis inom 1–2 bankdagar\n• **Kort (Visa/Mastercard) & Apple Pay:** 2–5 bankdagar\n• **Klarna:** fakturan uppdateras eller beloppet återbetalas inom 2–5 bankdagar\n\nDu får ett bekräftelsemejl så fort återbetalningen är genomförd."
        : "As soon as your return is received and approved, we issue the refund to your original payment method:\n• **Swish:** typically 1–2 business days\n• **Card (Visa/Mastercard) & Apple Pay:** 2–5 business days\n• **Klarna:** invoice adjusted or refunded within 2–5 business days";
    } else {
      reply = isSv
        ? "Hos Noweste har du alltid **30 dagars öppet köp** (utöver lagstadgad 14 dagars ångerrätt) och **fri returfrakt** med förbetald retursedel:\n1. Anmäl returen under **Mina beställningar** eller mejla **support@noweste.com** med ditt ordernummer.\n2. Du får en förbetald retursedel och tydliga instruktioner via e-post.\n3. Packa varan oanvänd i originalskick med etiketter kvar och lämna in hos ombud.\n4. Återbetalning sker till samma betalsätt så snart returen godkänts."
        : "At Noweste you always get a **30-day return window** and a **free prepaid return label**:\n1. Register your return under **My Orders** or email **support@noweste.com** with your order number.\n2. Receive your prepaid return label via email.\n3. Pack the unused item in original condition and drop it off.\n4. Refunds are issued to your original payment method once received.";
    }

    links = [
      { label: isSv ? "Retur & reklamation" : "Returns & Claims", href: "/returns" },
      { label: isSv ? "Mina beställningar" : "My Orders", href: "/orders" },
      { label: isSv ? "Kontakta kundservice" : "Contact Support", href: "/contact" },
    ];
    suggestedReplies = isSv
      ? ["Hur lång tid tar återbetalningen?", "Min vara är skadad", "Spåra min beställning"]
      : ["Refund timeline", "My item arrived damaged", "Track my order"];
  }

  // ── 8. Shipping & Delivery ────────────────────────────────────────────────
  if (
    !reply &&
    /(frakt|leveranstid|leverans|levererar|fri frakt|express|postnord|schenker|dhl|early bird|ombud|shipping|delivery|postage|courier|utomlands|outside sweden)/i.test(
      q
    )
  ) {
    detectedTopic = "shipping";
    nextCtx.lastTopic = "shipping";

    const freeThreshold = formatPriceServer(390, currency);
    const stdCost = formatPriceServer(49, currency);
    const expCost = formatPriceServer(129, currency);
    const asksAbroad = /(utomlands|utanför sverige|utlandet|international|outside sweden|worldwide)/i.test(q);

    reply = asksAbroad
      ? isSv
        ? `För närvarande levererar Noweste inom **Sverige** via PostNord, DB Schenker, DHL och Early Bird. Aktuella leveransalternativ och fraktkostnader visas alltid tydligt i kassan innan du slutför köpet.`
        : `Currently, Noweste delivers within **Sweden** via PostNord, DB Schenker, DHL, and Early Bird. All available shipping methods and exact costs are always shown at checkout before you confirm your order.`
      : isSv
        ? `Här är Nowestes leveransalternativ (med full spårning):\n• **Standardfrakt (2–4 arbetsdagar):** ${stdCost} — **GRATIS vid köp över ${freeThreshold}**\n• **Expressfrakt (1–2 arbetsdagar):** ${expCost}\n• **Fraktpartners:** PostNord, DB Schenker, DHL och Early Bird\n\nSå snart paketet lämnat lagret får du spårningsnummer via e-post och under Mina beställningar.`
        : `Here are Noweste's delivery options (with full tracking):\n• **Standard shipping (2–4 business days):** ${stdCost} — **FREE on orders over ${freeThreshold}**\n• **Express shipping (1–2 business days):** ${expCost}\n• **Carriers:** PostNord, DB Schenker, DHL, and Early Bird`;

    links = [
      { label: isSv ? "Läs mer om frakt" : "Shipping info", href: "/shipping" },
      { label: isSv ? "Spåra beställning" : "Track orders", href: "/orders" },
    ];
    suggestedReplies = isSv
      ? ["Var är mitt paket?", "Kan jag ändra leveransadress?", "Retur & öppet köp"]
      : ["Where is my package?", "Change delivery address", "Returns & refunds"];
  }

  // ── 9. Payments & Payment Troubleshooting ─────────────────────────────────
  if (
    !reply &&
    /(betal|kort|swish|klarna|stripe|apple pay|visa|mastercard|faktura|moms|kvitto|nekad|misslyckad|bankid|valuta|payment|pay|checkout|declined|receipt|invoice|vat|currency)/i.test(
      q
    )
  ) {
    detectedTopic = "payment";
    nextCtx.lastTopic = "payment";

    const isPaymentProblem =
      /(nekad|fungerar inte|misslyckad|problem|fel|dubbel|dragen|declined|failed|error|issue|charged twice|didn't work)/i.test(
        q
      );

    reply = isPaymentProblem
      ? isSv
        ? "Om din betalning nekades eller misslyckades kan du kontrollera följande:\n• Att kortet är öppet för internetköp och har tillräckligt saldo\n• Att BankID / 3D Secure-verifieringen slutfördes utan avbrott\n• Prova gärna ett annat betalsätt i Stripe Checkout (t.ex. Swish, Klarna, Apple Pay eller ett annat kort)\n\nHar pengar reserverats utan att du fått orderbekräftelse? Mejla **support@noweste.com** med e-postadress och tidpunkt så kontrollerar vi betalningen direkt!"
        : "If your payment failed or was declined, please check:\n• Your card is enabled for online purchases and has sufficient funds\n• 3D Secure / BankID verification completed cleanly\n• Try another payment method in Stripe Checkout (Swish, Klarna, Apple Pay, or another card)\n\nIf you see a pending charge without an order confirmation, email **support@noweste.com** and we'll verify it immediately."
      : isSv
        ? "Alla betalningar hos Noweste sker 100% krypterat via **Stripe Checkout** (vi lagrar aldrig dina kortuppgifter):\n• **Visa & Mastercard**\n• **Swish**\n• **Klarna**\n• **Apple Pay**\n\nSamtliga priser visas inklusive lagstadgad svensk moms. Du kan enkelt byta språk och valuta i språk-/valutaväljaren i headern eller kategorimenyn."
        : "All payments at Noweste are 100% SSL-encrypted via **Stripe Checkout** (card details are never stored on our servers):\n• **Visa & Mastercard**\n• **Swish**\n• **Klarna**\n• **Apple Pay**\n\nAll prices include VAT and adapt to your chosen currency.";

    links = [
      { label: isSv ? "Gå till varukorgen" : "View Cart", href: "/cart" },
      { label: isSv ? "Kontakta kundservice" : "Contact Support", href: "/contact" },
    ];
    suggestedReplies = isSv
      ? ["Min betalning misslyckades", "Frakt & leveranstid", "Spåra beställning"]
      : ["My payment failed", "Shipping info", "Track my order"];
  }

  // ── 10. Account, Registration, Login & Email Marketing ────────────────────
  if (
    !reply &&
    /(konto|logga in|inloggning|lösenord|registrera|skapa konto|önskelista|nyhetsbrev|avregistrera|radera konto|gdpr|google|account|login|sign in|register|sign up|password|wishlist|newsletter|unsubscribe|delete account)/i.test(
      q
    )
  ) {
    detectedTopic = "account";
    nextCtx.lastTopic = "account";

    const asksNewsletter = /(nyhetsbrev|avregistrera|utskick|marknadsföring|noreply|newsletter|unsubscribe)/i.test(q);
    const asksLoginIssue = /(problem|kan inte|funkar inte|glömt|lösenord|fel|failed|forgot|can't log)/i.test(q);

    if (asksNewsletter) {
      reply = isSv
        ? "Du har full kontroll över dina e-postutskick från **noreply@noweste.com**:\n• Vi skickar endast nyheter, rabatter, kampanjer och personliga påminnelser till registrerade kunder som aktivt godkänt marknadsföring.\n• Du kan aktivera eller avregistrera dig när som helst direkt under **Mitt konto → E-post & marknadsföring**, eller via 1-klickslänken längst ned i varje mejl."
        : "You have full control over emails from **noreply@noweste.com**:\n• Marketing emails are only sent to registered customers who explicitly opt in.\n• Toggle your preference anytime under **My Account**, or use the 1-click unsubscribe link at the bottom of every email.";
    } else if (asksLoginIssue) {
      reply = isSv
        ? "Problem med inloggning eller registrering? Testa gärna detta:\n• Kontrollera att e-postadressen är rättstavad (utan mellanslag) och att lösenordet har minst 6 tecken.\n• Du kan också logga in snabbt med **Fortsätt med Google** på inloggningssidan.\n• Om du glömt ditt lösenord eller behöver hjälp med ditt konto, mejla **support@noweste.com** från din registrerade e-postadress så hjälper vi dig!"
        : "Having trouble signing in or registering?\n• Double-check your email spelling and make sure your password is at least 6 characters.\n• You can also use **Continue with Google** on the sign-in page.\n• If you forgot your password or need account assistance, email **support@noweste.com**.";
    } else {
      reply = isSv
        ? "Med ett kostnadsfritt **Noweste-konto** får du:\n• Full översikt över beställningar, leveranser och spårningsnummer\n• Sparad önskelista & snabbare kassa\n• Möjlighet att aktivera välkomstmejl, exklusiva rabatter och nyhetsutskick från noreply@noweste.com\n\nDu kan skapa konto med e-post och lösenord eller direkt med Google."
        : "With a free **Noweste account** you get:\n• Full order history, live parcel tracking, and easy returns\n• Saved wishlist & faster checkout\n• Optional member deals & new-arrival emails from noreply@noweste.com";
    }

    links = [
      { label: isSv ? "Logga in" : "Sign In", href: "/auth/login" },
      { label: isSv ? "Skapa konto" : "Create Account", href: "/auth/register" },
      { label: isSv ? "Mitt konto" : "My Account", href: "/account" },
    ];
    suggestedReplies = isSv
      ? ["Problem med inloggning", "Hantera nyhetsbrev", "Spåra min beställning"]
      : ["Login help", "Email preferences", "Track my order"];
  }

  // ── 11. Sizing & Fit Guide ────────────────────────────────────────────────
  if (
    !reply &&
    /(storlek|storleksguide|mått|passform|liten i storlek|stor i storlek|size|sizing|fit|chart|measurement)/i.test(
      q
    )
  ) {
    detectedTopic = "sizing";
    nextCtx.lastTopic = "sizing";

    const activeProd = currentPageProduct ?? recentProducts[0] ?? null;
    const prodNote =
      activeProd && activeProd.size
        ? isSv
          ? `\n\nFör **${activeProd.name}** är angiven storlek i databasen: **${activeProd.size}**.`
          : `\n\nFor **${activeProd.name}**, the size listed in our catalog is: **${activeProd.size}**.`
        : "";

    reply = isSv
      ? `Här är vår snabba EU-storleksguide:\n• **XS (EU 34):** Byst 80–84 cm · Midja 62–66 cm · Höft 86–90 cm\n• **S (EU 36):** Byst 84–88 cm · Midja 66–70 cm · Höft 90–94 cm\n• **M (EU 38):** Byst 88–92 cm · Midja 70–74 cm · Höft 94–98 cm\n• **L (EU 40/42):** Byst 92–98 cm · Midja 74–80 cm · Höft 98–104 cm\n• **XL (EU 44):** Byst 98–104 cm · Midja 80–86 cm · Höft 104–110 cm\n\nPå varje produktsida finns även vår interaktiva Storleksguide (CM / IN). Och skulle storleken inte passa har du alltid **30 dagars öppet köp med fri retur**!${prodNote}`
      : `Quick EU Size Guide:\n• **XS (EU 34):** Bust 80–84 cm · Waist 62–66 cm · Hips 86–90 cm\n• **S (EU 36):** Bust 84–88 cm · Waist 66–70 cm · Hips 90–94 cm\n• **M (EU 38):** Bust 88–92 cm · Waist 70–74 cm · Hips 94–98 cm\n• **L (EU 40/42):** Bust 92–98 cm · Waist 74–80 cm · Hips 98–104 cm\n• **XL (EU 44):** Bust 98–104 cm · Waist 80–86 cm · Hips 104–110 cm\n\nEvery product page also includes an interactive CM / IN Size Guide, plus free 30-day returns!${prodNote}`;

    links = activeProd
      ? [{ label: activeProd.name, href: `/products/${activeProd.slug}` }]
      : [{ label: isSv ? "Retur & byte" : "Returns & exchanges", href: "/returns" }];
    suggestedReplies = isSv
      ? ["Hur gör jag en retur?", "Frakt & leveranstid", "Visa produkter på rea"]
      : ["How do returns work?", "Shipping info", "Show deals"];
  }

  // ── 12. Human Support, Contact, Company, Press, Affiliate & Careers ───────
  if (
    !reply &&
    /(människa|agent|kundtjänst|kundservice|kontakt|mejl|mail|telefon|ring|om noweste|om nu75|vilka är ni|företag|press|media|samarbete|affiliate|partner|jobb|karriär|human|support|live agent|email|contact|about|company|careers)/i.test(
      q
    )
  ) {
    detectedTopic = "contact_company";
    nextCtx.lastTopic = "contact_company";

    if (/(press|media|logotyp)/i.test(q)) {
      reply = isSv
        ? "För press- och mediaförfrågningar, kontakta vår pressavdelning på **press@noweste.com**. Vår officiella logotyp och företagspresentation finns även i vårt pressrum."
        : "For press and media inquiries, please email **press@noweste.com** or visit our Press page.";
      links = [{ label: isSv ? "Pressrum" : "Press Room", href: "/press" }];
    } else if (/(affiliate|partner|samarbete|influencer|kreatör)/i.test(q)) {
      reply = isSv
        ? "Vill du samarbeta med Noweste som kreatör, affiliate eller partner? Mejla **partners@noweste.com** eller läs mer och ansök direkt på vår partnersida!"
        : "Interested in partnering with Noweste? Email **partners@noweste.com** or apply on our Affiliate & Partner page.";
      links = [{ label: isSv ? "Partnerprogram" : "Partner Program", href: "/affiliate" }];
    } else if (/(jobb|karriär|ansök|careers|hiring)/i.test(q)) {
      reply = isSv
        ? "Vad kul att du vill jobba hos Noweste! Skicka gärna din ansökan eller spontanansökan till **careers@noweste.com** eller läs mer om våra arbetsområden på karriärsidan."
        : "Interested in joining Noweste? Send your application to **careers@noweste.com** or explore our Careers page.";
      links = [{ label: isSv ? "Karriär" : "Careers", href: "/careers" }];
    } else if (/(om noweste|om nu75|vilka är ni|vad är noweste|vad är nu75|about)/i.test(q)) {
      reply = isSv
        ? `**Noweste** (tidigare NU75) är en modern svensk e-handelsbutik med **${catalog.length.toLocaleString("sv-SE")} produkter** inom mode, accessoarer, hem, skönhet och elektronik.\n• Trygga betalningar via Stripe (Visa, Mastercard, Swish, Klarna, Apple Pay)\n• Spårbara leveranser & fri frakt över ${formatPriceServer(390, currency)}\n• 30 dagars öppet köp & fri returfrakt\n• AI-kundtjänst öppen dygnet runt + personlig support via support@noweste.com`
        : `**Noweste** is a modern Swedish online store with **${catalog.length} products** across fashion, accessories, home, beauty, and electronics — offering secure Stripe payments, tracked delivery, 30-day free returns, and 24/7 AI support.`;
      links = [
        { label: isSv ? "Om Noweste" : "About Noweste", href: "/about" },
        { label: isSv ? "Kontakta oss" : "Contact Us", href: "/contact" },
      ];
    } else {
      reply = isSv
        ? "Vår kundservice hjälper dig gärna personligen!\n• **Kundsupport:** support@noweste.com\n• **Kontaktformulär:** direkt på vår kontaktsida (svar vanligtvis inom 24 timmar på vardagar)\n• **Samarbeten / Press / Karriär:** partners@noweste.com · press@noweste.com · careers@noweste.com\n\nUnder tiden finns jag här dygnet runt om du vill spåra paket, hitta produkter eller få svar direkt."
        : "Our support team is happy to help you personally:\n• **Customer Support:** support@noweste.com\n• **Contact form:** on our Contact page (usually answered within 24 hours on weekdays)\n• **AI Support:** available here 24/7!";
      links = [
        { label: isSv ? "Gå till Kontakta oss" : "Go to Contact Us", href: "/contact" },
        { label: isSv ? "Vanliga frågor (FAQ)" : "FAQ", href: "/faq" },
      ];
    }
    suggestedReplies = isSv
      ? ["Spåra min beställning", "Frakt & leveranstid", "Retur & öppet köp"]
      : ["Track my order", "Shipping info", "Returns & refunds"];
  }

  // ── 13. Greeting & Thanks ─────────────────────────────────────────────────
  if (
    !reply &&
    /^(hej|hejsan|tjena|tja|hallå|god morgon|god dag|god kväll|hello|hi|hey|hei|hallo|bonjour|hola)[\s!?.👋]*$/i.test(
      q
    )
  ) {
    detectedTopic = "greeting";
    reply = isSv
      ? `Hej! 👋 Välkommen till **Nowestes AI-kundtjänst** (öppen dygnet runt). Jag har direkt tillgång till våra **${catalog.length.toLocaleString("sv-SE")} produkter**, aktuella rabatter och din orderstatus.\n\nVad kan jag hjälpa dig med idag?`
      : `Hello! 👋 Welcome to **Noweste AI Customer Service** (available 24/7). I have live access to our **${catalog.length} products**, current deals, and your order status.\n\nHow can I help you today?`;
    suggestedReplies = isSv
      ? ["Var är mitt paket?", "Visa aktuella rabatter", "Vilka kategorier har ni?", "Frakt & returer"]
      : ["Where is my package?", "Current deals", "Browse categories", "Shipping & returns"];
  }

  if (
    !reply &&
    /^(tack|tusen tack|stort tack|tack så mycket|thanks|thank you|takk|tak|danke|merci|gracias)[\s!?.😊🙏]*$/i.test(
      q
    )
  ) {
    detectedTopic = "thanks";
    reply = isSv
      ? "Varsågod! 😊 Det var bara roligt att hjälpa till. Jag finns här dygnet runt om du undrar något mer om produkter, beställningar eller leveranser."
      : "You're very welcome! 😊 I'm here 24/7 whenever you have more questions about products, orders, or deliveries.";
    suggestedReplies = isSv
      ? ["Visa nyheter", "Visa erbjudanden", "Mina beställningar"]
      : ["New arrivals", "Current deals", "My orders"];
  }

  // ── 14. Smart Live Product & Category Search (with Context Follow-ups!) ───
  if (!reply) {
    const priceFilter = parsePriceFilter(message, currency);
    const matchedCat = matchCategoryInQuery(categories, message);
    const wantsCheapest = /(billigast|billigare|lägst pris|cheapest|cheaper|lowest price)/i.test(q);
    const wantsExpensive = /(dyrast|högst pris|most expensive|highest price)/i.test(q);
    const wantsMore = /^(visa fler|fler|mer|något annat|show more|more)$/i.test(q);

    // If follow-up like "något billigare" / "visa fler" when topic was products
    const effectiveCategorySlug =
      matchedCat?.slug ??
      (wantsMore || wantsCheapest || priceFilter.maxSek !== undefined
        ? prevCtx.lastCategorySlug ?? null
        : null);

    const searchQuery = wantsMore && prevCtx.lastCategorySlug ? "" : message;

    const matchedProducts = searchProductsSmart(catalog, searchQuery, {
      priceFilter,
      categorySlug: effectiveCategorySlug,
      sortMode: wantsCheapest
        ? "cheapest"
        : wantsExpensive
          ? "expensive"
          : "relevance",
      limit: 4,
    });

    if (matchedProducts.length > 0) {
      detectedTopic = "product_search";
      nextCtx.lastTopic = "products";
      nextCtx.lastProductSlugs = matchedProducts.map((p) => p.slug);
      nextCtx.focusedProductSlug = matchedProducts[0].slug;
      nextCtx.lastCategorySlug =
        matchedCat?.slug ?? matchedProducts[0].category?.slug ?? prevCtx.lastCategorySlug ?? null;
      products = matchedProducts.map(toProductCard);

      const budgetNote =
        priceFilter.maxSek !== undefined
          ? isSv
            ? ` under ${formatPriceServer(priceFilter.maxSek, currency)}`
            : ` under ${formatPriceServer(priceFilter.maxSek, currency)}`
          : "";

      reply = isSv
        ? matchedCat
          ? `Här är aktuella produkter inom **${matchedCat.name}**${budgetNote} direkt från vårt sortiment:`
          : `Här är aktuella produkter${budgetNote} som matchar din fråga direkt från Nowestes databas:`
        : matchedCat
          ? `Here are live products in **${matchedCat.name}**${budgetNote} from our catalog:`
          : `Here are live products${budgetNote} matching your search from Noweste's catalog:`;

      links = matchedCat
        ? [
            {
              label: isSv ? `Alla i ${matchedCat.name}` : `All in ${matchedCat.name}`,
              href: `/category/${matchedCat.slug}`,
            },
          ]
        : [
            {
              label: isSv ? `Sök "${message}" i butiken` : `Search "${message}" in store`,
              href: `/search?q=${encodeURIComponent(message)}`,
            },
          ];

      suggestedReplies = isSv
        ? ["Berätta mer om den första", "Vilken är billigast?", "Vad kostar frakten?"]
        : ["Details on the first one", "Which is cheapest?", "How much is shipping?"];
    } else {
      detectedTopic = "fallback";
      reply = isSv
        ? `Jag hittade tyvärr ingen exakt produktmatchning för "${message}" i vårt aktuella sortiment på ${catalog.length.toLocaleString("sv-SE")} produkter.\n\nProva gärna ett mer generellt sökord (t.ex. "jacka", "klänning", "väska", "smycken" eller "klocka"), eller fråga mig om beställningar, leveranser, returer, rabatter eller betalningar!`
        : `I couldn't find an exact product match for "${message}" in our live catalog of ${catalog.length} products.\n\nTry a broader keyword (e.g. "jacket", "dress", "bag", "jewelry"), or ask me about orders, shipping, returns, deals, or payments!`;
      links = [
        {
          label: isSv ? `Sök "${message}"` : `Search "${message}"`,
          href: `/search?q=${encodeURIComponent(message)}`,
        },
        { label: isSv ? "Alla kategorier" : "All categories", href: "/kategorier" },
        { label: isSv ? "Kontakta kundservice" : "Contact Support", href: "/contact" },
      ];
      suggestedReplies = isSv
        ? ["Vilka kategorier har ni?", "Visa aktuella rabatter", "Var är mitt paket?", "Kontakta kundservice"]
        : ["Browse categories", "Current deals", "Track my order", "Contact support"];
    }
  }

  // Optional grounded LLM refinement (only runs if GEMINI_API_KEY or OPENAI_API_KEY is set)
  let usedLlm = false;
  const groundedFacts = JSON.stringify({
    storeName: "Noweste",
    totalLiveProducts: catalog.length,
    totalCategories: categories.length,
    currency,
    matchedProducts: products.map((p) => ({
      name: p.name,
      price: formatPriceServer(p.price, currency),
      comparePrice: p.compare_price
        ? formatPriceServer(p.compare_price, currency)
        : null,
      stock: p.stock,
    })),
    matchedOrders: orders.map((o) => ({
      orderNumber: o.orderNumber,
      status: o.statusLabel,
      carrier: o.carrier,
      trackingNumber: o.trackingNumber,
      estimatedDelivery: o.estimatedDelivery,
      total: formatPriceServer(o.total, currency),
    })),
  });

  const llmReply = await tryGroundedLlmReply({
    message,
    history,
    isSv,
    currency,
    groundedFacts,
    draftReply: reply,
  });
  if (llmReply) {
    reply = llmReply;
    usedLlm = true;
  }

  return {
    reply,
    links,
    products,
    orders,
    suggestedReplies,
    context: nextCtx,
    meta: {
      responseMs: Date.now() - startedAt,
      liveDbGrounded: true,
      usedLlm,
      detectedTopic,
    },
  };
}
