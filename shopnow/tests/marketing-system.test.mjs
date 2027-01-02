import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const SRC_ROOT = path.resolve(import.meta.dirname, "..", "src");

function loadTsModule(relPath, mocks = {}, cache = new Map()) {
  const fullPath = relPath.endsWith(".ts")
    ? path.resolve(SRC_ROOT, relPath)
    : path.resolve(SRC_ROOT, `${relPath}.ts`);

  if (cache.has(fullPath)) return cache.get(fullPath).exports;

  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: fullPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  cache.set(fullPath, mod);

  const localRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(mocks, specifier)) {
      return mocks[specifier];
    }
    if (specifier.startsWith("@/")) {
      return loadTsModule(specifier.slice(2), mocks, cache);
    }
    if (specifier.startsWith(".")) {
      const resolved = path.resolve(path.dirname(fullPath), specifier);
      return loadTsModule(path.relative(SRC_ROOT, resolved), mocks, cache);
    }
    return require(specifier);
  };

  const fn = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname) { ${outputText}\n})`,
    { filename: fullPath }
  );
  fn(mod.exports, localRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

const commonMocks = {
  "@/lib/db": { db: { execute: async () => ({ rows: [], rowsAffected: 0 }) } },
  "@/lib/catalog": { getProductsServer: async () => [] },
};

const coupons = loadTsModule("lib/coupons.ts", commonMocks);
const personalization = loadTsModule("lib/customerPersonalization.ts", commonMocks);
const recs = loadTsModule("lib/emailRecommendations.ts", commonMocks);
const templates = loadTsModule("lib/emailTemplates.ts", commonMocks);
const marketingConfig = loadTsModule("lib/marketingConfig.ts", commonMocks);
const brevo = loadTsModule("lib/brevoNewsletter.ts", commonMocks);

const NOW_MS = Date.parse("2026-12-31T18:00:00.000Z");

describe("Coupon category/product restrictions & duplicate guard", () => {
  const baseCoupon = {
    id: "cpn-restrict-1",
    code: "CAT20-XY99Z",
    discount_percent: 20,
    max_deduction_sek: 2,
    user_id: "user-1",
    email: "kund@noweste.com",
    campaign_id: "camp-cat",
    campaign_label: "KATEGORIKAMPANJ · 20 % RABATT",
    source: "automation_16h",
    expires_at: new Date(NOW_MS + 24 * 60 * 60 * 1000).toISOString(),
    valid_from: new Date(NOW_MS - 60 * 1000).toISOString(),
    max_uses: 1,
    used_count: 0,
    is_active: 1,
    external_source: null,
    external_id: null,
    category_slug: "hem-kok",
    category_label: "Hem & Kök",
    restrict_to_category: 1,
    allowed_product_ids_json: null,
    image_url: null,
    offer_url: "/products?category=hem-kok",
    min_order_sek: 200,
    terms_text: null,
    visual_theme: "candlelight",
    synced_at: null,
    created_at: new Date(NOW_MS).toISOString(),
    updated_at: new Date(NOW_MS).toISOString(),
  };

  it("rejects category-restricted coupons when cart has no matching category", () => {
    const failRes = coupons.evaluateCouponRecord(baseCoupon, {
      subtotalSek: 350,
      email: "kund@noweste.com",
      cartItems: [{ productId: "p-shoe", categorySlug: "skor" }],
      nowMs: NOW_MS,
    });
    assert.equal(failRes.valid, false);
    assert.equal(failRes.errorCode, "CATEGORY_NOT_ELIGIBLE");

    const okRes = coupons.evaluateCouponRecord(baseCoupon, {
      subtotalSek: 350,
      email: "kund@noweste.com",
      cartItems: [{ productId: "p-candle", categorySlug: "hem-kok" }],
      nowMs: NOW_MS,
    });
    assert.equal(okRes.valid, true);
    assert.equal(okRes.coupon.discountPercent, 20);
    assert.equal(okRes.coupon.deductedSek, 2);
  });

  it("rejects product-restricted coupons when cart has no matching product ID", () => {
    const prodRestricted = {
      ...baseCoupon,
      restrict_to_category: 0,
      allowed_product_ids_json: JSON.stringify(["p-vip-1", "p-vip-2"]),
    };

    const failRes = coupons.evaluateCouponRecord(prodRestricted, {
      subtotalSek: 350,
      email: "kund@noweste.com",
      cartItems: [{ productId: "p-other", categorySlug: "hem-kok" }],
      nowMs: NOW_MS,
    });
    assert.equal(failRes.valid, false);
    assert.equal(failRes.errorCode, "PRODUCT_NOT_ELIGIBLE");

    const okRes = coupons.evaluateCouponRecord(prodRestricted, {
      subtotalSek: 350,
      email: "kund@noweste.com",
      cartItems: [{ productId: "p-vip-2", categorySlug: "klader" }],
      nowMs: NOW_MS,
    });
    assert.equal(okRes.valid, true);
  });

  it("does not expose SEK deduction amounts in coupon image route, email templates, cart/checkout coupon UI, or promotional offers hub", () => {
    const imgRouteSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/api/coupons/image/[code]/route.tsx"),
      "utf8"
    );
    assert.doesNotMatch(imgRouteSource, /KR I KASSAN|deductionSek|max_deduction_sek|sp\.get\(["']d["']\)/i);
    assert.match(imgRouteSource, /RABATT/);

    const couponVisualsSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "lib/couponVisuals.ts"),
      "utf8"
    );
    assert.doesNotMatch(couponVisualsSource, /params\.set\(["']d["']/);

    const emailTemplatesSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "lib/emailTemplates.ts"),
      "utf8"
    );
    assert.doesNotMatch(emailTemplatesSource, /coupon\.maxDeductionSek|offer\.maxDeductionSek|KR I KASSAN/i);

    const couponBoxSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/cart/CouponCodeBox.tsx"),
      "utf8"
    );
    assert.doesNotMatch(couponBoxSource, /Avdrag i kassan/);
    assert.match(couponBoxSource, /discountPercent\} %/);

    for (const rel of [
      "app/(shop)/cart/page.tsx",
      "components/cart/MobileSheinCart.tsx",
      "app/(shop)/checkout/page.tsx",
      "components/checkout/MobileSheinCheckout.tsx",
    ]) {
      const src = fs.readFileSync(path.resolve(SRC_ROOT, rel), "utf8");
      assert.doesNotMatch(
        src,
        /-\{formatPrice\(couponDeduction\)\}|-\{couponDeduction\.toLocaleString/
      );
      assert.match(src, /&minus;\{appliedCoupon\.discountPercent\} %/);
    }

    const offersHubSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/marketing/PromotionalOffersHub.tsx"),
      "utf8"
    );
    assert.doesNotMatch(offersHubSource, /maxDeductionSek.*kr|deductedSek.*kr|kr avdrag/i);
    assert.match(offersHubSource, /SparkleStarField/);
    assert.match(offersHubSource, /nw-countdown-tick/);
    assert.match(offersHubSource, /nw-price-drop-arrow/);
    assert.match(offersHubSource, /parallaxOffset/);
  });

  it("removes storefront promotional coupon placements from homepage, products page, and root layout while keeping cart/checkout redemption", () => {
    const homeSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/page.tsx"),
      "utf8"
    );
    assert.doesNotMatch(homeSource, /PromotionalOffersHub/);

    const productsSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/(shop)/products/page.tsx"),
      "utf8"
    );
    assert.doesNotMatch(productsSource, /PromotionalOffersHub/);

    const layoutSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/layout.tsx"),
      "utf8"
    );
    assert.doesNotMatch(layoutSource, /PromotionalInteractiveSuite/);
    assert.match(layoutSource, /CouponUrlSync/);
    assert.match(layoutSource, /LazyMarketingWidgets/);

    const lazyWidgetsSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/layout/LazyMarketingWidgets.tsx"),
      "utf8"
    );
    assert.match(lazyWidgetsSource, /PostConfirmationOffersExperience/);
    assert.match(lazyWidgetsSource, /SheinCouponPopupSystem/);

    const postConfirmSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/marketing/PostConfirmationOffersExperience.tsx"),
      "utf8"
    );
    assert.doesNotMatch(postConfirmSource, /maxDeductionSek.*kr|deductedSek.*kr|kr avdrag/i);
    assert.match(postConfirmSource, /registration_confirmed/);
    assert.match(postConfirmSource, /\/api\/coupons\/confirmation-offers/);
    assert.match(postConfirmSource, /sm:items-center/);

    const cartSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/(shop)/cart/page.tsx"),
      "utf8"
    );
    assert.match(cartSource, /CouponCodeBox/);
  });

  it("includes Boozt-style circular bottom-right AI customer service design", () => {
    const launcherSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/support/SheinAiSupportLauncher.tsx"),
      "utf8"
    );
    assert.match(launcherSource, /bg-\[#241D26\]/);
    assert.match(launcherSource, /MessageSquare/);
    assert.match(launcherSource, /Sparkles/);
    assert.match(launcherSource, /Kundtjänst/);

    const widgetSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/support/SheinAiSupportWidget.tsx"),
      "utf8"
    );
    assert.match(widgetSource, /bg-\[#241D26\]/);
    assert.match(widgetSource, /bg-\[#3D3A3E\]/);
    assert.match(widgetSource, /bg-\[#F5F5F5\]/);
    assert.match(widgetSource, /Radera data/);
  });

  it("uses only established lucide-react icons (no custom/AI-generated SVGs) on the customer service page and support widget", () => {
    const contactSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/(shop)/contact/ContactClient.tsx"),
      "utf8"
    );
    assert.doesNotMatch(contactSource, /CustomIcons/);
    assert.doesNotMatch(contactSource, /<svg\b/i);
    for (const iconName of [
      "Headphones",
      "Package",
      "RotateCcw",
      "Truck",
      "User",
      "HelpCircle",
    ]) {
      assert.ok(
        contactSource.includes(iconName),
        `Expected established icon ${iconName} in ContactClient.tsx`
      );
    }

    const widgetSource = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/support/SheinAiSupportWidget.tsx"),
      "utf8"
    );
    assert.doesNotMatch(widgetSource, /SheinAiBotIcon/);
    assert.doesNotMatch(widgetSource, /<svg\b/i);
  });
});

describe("Customer segmentation (GDPR-safe)", () => {
  it("strictly excludes unsubscribed and non-consented customers", () => {
    assert.equal(
      personalization.classifyCustomerSegment({
        marketingOptIn: false,
        isUnsubscribed: false,
        paidOrderCount: 0,
        hasAbandonedCart: true,
        nowMs: NOW_MS,
      }),
      null
    );

    assert.equal(
      personalization.classifyCustomerSegment({
        marketingOptIn: true,
        isUnsubscribed: true,
        paidOrderCount: 3,
        hasAbandonedCart: false,
        nowMs: NOW_MS,
      }),
      null
    );
  });

  it("classifies consented customers into abandoned_cart, purchased_customers, new_customers, and returning_customers", () => {
    assert.equal(
      personalization.classifyCustomerSegment({
        marketingOptIn: true,
        isUnsubscribed: false,
        paidOrderCount: 1,
        hasAbandonedCart: true,
        nowMs: NOW_MS,
      }),
      "abandoned_cart"
    );

    assert.equal(
      personalization.classifyCustomerSegment({
        marketingOptIn: true,
        isUnsubscribed: false,
        paidOrderCount: 2,
        hasAbandonedCart: false,
        nowMs: NOW_MS,
      }),
      "purchased_customers"
    );

    assert.equal(
      personalization.classifyCustomerSegment({
        marketingOptIn: true,
        isUnsubscribed: false,
        createdAt: new Date(NOW_MS - 2 * 24 * 60 * 60 * 1000).toISOString(),
        welcomeSentAt: null,
        paidOrderCount: 0,
        hasAbandonedCart: false,
        nowMs: NOW_MS,
      }),
      "new_customers"
    );

    assert.equal(
      personalization.classifyCustomerSegment({
        marketingOptIn: true,
        isUnsubscribed: false,
        createdAt: new Date(NOW_MS - 30 * 24 * 60 * 60 * 1000).toISOString(),
        welcomeSentAt: new Date(NOW_MS - 29 * 24 * 60 * 60 * 1000).toISOString(),
        lastCampaignEmailAt: new Date(NOW_MS - 2 * 24 * 60 * 60 * 1000).toISOString(),
        paidOrderCount: 0,
        hasAbandonedCart: false,
        nowMs: NOW_MS,
      }),
      "returning_customers"
    );
  });
});

describe("Personalized product recommendations & popular fallback", () => {
  function makeProd(id, catName, catSlug, isFeatured = 0) {
    return {
      id,
      name: `${catName} ${id}`,
      slug: `${catSlug}-${id}`,
      description: null,
      price: 299,
      compare_price: null,
      stock: 10,
      is_active: 1,
      is_featured: isFeatured,
      category_id: `c-${catSlug}`,
      parent_product_id: null,
      color: null,
      size: null,
      created_at: "2026-12-28T10:00:00.000Z",
      updated_at: "2026-12-28T10:00:00.000Z",
      images: [
        {
          id: `${id}-img`,
          product_id: id,
          url: `https://cdn.example.com/${id}.jpg`,
          alt: id,
          sort_order: 0,
        },
      ],
      category: {
        id: `c-${catSlug}`,
        name: catName,
        slug: catSlug,
        description: null,
        image: null,
        icon: null,
        is_active: 1,
        sort_order: 0,
        created_at: "",
      },
    };
  }

  const catalog = [
    makeProd("p1", "Skor", "skor", 0),
    makeProd("p2", "Elektronik", "elektronik", 0),
    makeProd("p3", "Hem & Kök", "hem-kok", 0),
    makeProd("p4", "Klänningar", "klanningar", 1),
    makeProd("p5", "Sport", "sport", 0),
    makeProd("p6", "Smycken", "smycken", 0),
  ];

  it("prioritizes products matching customer's visited categories and viewed items", () => {
    const res = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      customerInterest: {
        preferredCategorySlugs: ["hem-kok", "sport"],
        viewedProductIds: ["p3"],
      },
      desiredCount: 3,
      nowMs: NOW_MS,
    });

    assert.equal(res.products[0].id, "p3");
    assert.ok(res.products.some((p) => p.id === "p5"));
  });

  it("falls back to popular products when customer interest data is empty", () => {
    const popularCounts = new Map([
      ["p6", 120],
      ["p2", 85],
    ]);

    const res = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      popularCounts,
      desiredCount: 3,
      nowMs: NOW_MS,
    });

    assert.ok(res.products.some((p) => p.id === "p6"));
    assert.ok(res.products.some((p) => p.id === "p2"));
  });
});

describe("Abandoned cart email template & GDPR consent rules", () => {
  it("renders abandoned_cart email with cart items, percentage-only coupon, and unsubscribe link", () => {
    const rendered = templates.renderAutomatedEmail({
      type: "abandoned_cart",
      customerName: "Maja",
      customerEmail: "maja@example.com",
      unsubscribeUrl: "https://noweste.com/api/email/unsubscribe?token=t123",
      appUrl: "https://noweste.com",
      couponOffer: {
        code: "KORG15-AB12C",
        discountPercent: 15,
        maxDeductionSek: 2,
        expiresAt: new Date(NOW_MS + 24 * 60 * 60 * 1000).toISOString(),
        campaignLabel: "VARUKORGSKUPONG · 15 % RABATT",
        offerUrl: "/cart",
        visualTheme: "coral_flash",
      },
      products: [
        {
          name: "Doftljus Amber",
          slug: "doftljus-amber",
          price: 199,
          compare_price: null,
          imageUrl: "https://cdn.example.com/amber.jpg",
          categoryName: "Hem & Kök",
          badgeLabel: "I din varukorg",
        },
      ],
    });

    assert.match(rendered.subject, /15 % RABATT/);
    assert.doesNotMatch(rendered.subject, /−2 kr/);
    assert.match(rendered.html, /Doftljus Amber/);
    assert.match(rendered.html, /KORG15-AB12C/);
    assert.match(rendered.html, /15 % RABATT/);
    assert.doesNotMatch(rendered.html, /−2 kr/);
    assert.match(rendered.html, /GÅ TILL MIN VARUKORG/);
    assert.match(rendered.html, /Avregistrera dig här/);
  });

  it("configures automatic post-registration offer sequence in registration UI, register API, and keeps Google OAuth opt-in explicit", () => {
    const registerUi = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/auth/register/page.tsx"),
      "utf8"
    );
    assert.match(registerUi, /marketingConsent:\s*true/);

    const registerApi = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/api/auth/register/route.ts"),
      "utf8"
    );
    assert.match(registerApi, /marketingConsent !== false/);

    const googleCallback = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/api/auth/google/callback/route.ts"),
      "utf8"
    );
    assert.match(googleCallback, /optIn:\s*false/);
    assert.match(googleCallback, /sendWelcome:\s*false/);
  });
});

describe("Environment-driven marketing configuration & Brevo contact sync", () => {
  it("reads configurable intervals, caps, and sender identity from environment variables", () => {
    const saved = {
      EMAIL_CAMPAIGN_INTERVAL_MINUTES: process.env.EMAIL_CAMPAIGN_INTERVAL_MINUTES,
      EMAIL_MAX_MARKETING_PER_DAY: process.env.EMAIL_MAX_MARKETING_PER_DAY,
      EMAIL_AUTOMATION_ENABLED: process.env.EMAIL_AUTOMATION_ENABLED,
    };
    try {
      delete process.env.EMAIL_WELCOME_DELAY_MINUTES;
      delete process.env.EMAIL_CAMPAIGN_INTERVAL_MINUTES;
      delete process.env.EMAIL_MAX_MARKETING_PER_DAY;
      delete process.env.EMAIL_AUTOMATION_ENABLED;

      assert.equal(marketingConfig.getWelcomeDelayMinutes(), 1);
      assert.equal(marketingConfig.getCampaignIntervalMinutes(), 720);
      assert.equal(marketingConfig.getCampaignIntervalHours(), 12);
      assert.equal(marketingConfig.getMaxMarketingPerCustomerPerDay(), 3);
      assert.equal(marketingConfig.isMarketingAutomationEnabled(), true);

      process.env.EMAIL_WELCOME_DELAY_MINUTES = "2";
      process.env.EMAIL_CAMPAIGN_INTERVAL_MINUTES = "30";
      process.env.EMAIL_MAX_MARKETING_PER_DAY = "5";
      process.env.EMAIL_AUTOMATION_ENABLED = "false";

      assert.equal(marketingConfig.getWelcomeDelayMinutes(), 2);
      assert.equal(marketingConfig.getCampaignIntervalMinutes(), 30);
      assert.equal(marketingConfig.getMaxMarketingPerCustomerPerDay(), 5);
      assert.equal(marketingConfig.isMarketingAutomationEnabled(), false);
    } finally {
      delete process.env.EMAIL_WELCOME_DELAY_MINUTES;
      for (const [k, v] of Object.entries(saved)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });

  it("syncs contact attributes and blacklists unsubscribed contacts in Brevo API v3", async () => {
    const prevKey = process.env.BREVO_API_KEY;
    const prevFetch = globalThis.fetch;
    const requests = [];

    process.env.BREVO_API_KEY = "xkeysib-test-valid-key-9876543210";
    globalThis.fetch = async (url, init) => {
      requests.push({ url: String(url), body: JSON.parse(init.body) });
      return { ok: true, status: 201, text: async () => "{}" };
    };

    try {
      const syncRes = await brevo.syncBrevoContact({
        email: "Lina@Example.com",
        name: "Lina Berg",
        segment: "new_customers",
        marketingOptIn: true,
        consentedAt: "2026-12-31T18:00:00.000Z",
        lastCouponCode: "VALKOMMEN20-ABCDE",
      });
      assert.equal(syncRes.synced, true);
      assert.equal(requests[0].body.email, "lina@example.com");
      assert.equal(requests[0].body.emailBlacklisted, false);
      assert.equal(requests[0].body.attributes.FIRSTNAME, "Lina");
      assert.equal(requests[0].body.attributes.SEGMENT, "new_customers");

      const unsubRes = await brevo.blacklistBrevoContact("lina@example.com");
      assert.equal(unsubRes.synced, true);
      assert.equal(requests[1].body.emailBlacklisted, true);
      assert.equal(requests[1].body.attributes.MARKETING_OPT_IN, false);
    } finally {
      globalThis.fetch = prevFetch;
      if (prevKey === undefined) delete process.env.BREVO_API_KEY;
      else process.env.BREVO_API_KEY = prevKey;
    }
  });
});
