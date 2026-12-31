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
      const targetRel = specifier.slice(2);
      return loadTsModule(targetRel, mocks, cache);
    }
    if (specifier.startsWith(".")) {
      const resolved = path.resolve(path.dirname(fullPath), specifier);
      const nextRel = path.relative(SRC_ROOT, resolved);
      return loadTsModule(nextRel, mocks, cache);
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
  "@/lib/db": { db: { execute: async () => ({ rows: [] }) } },
  "@/lib/catalog": { getProductsServer: async () => [] },
};

const coupons = loadTsModule("lib/coupons.ts", commonMocks);
const templates = loadTsModule("lib/emailTemplates.ts", commonMocks);
const visuals = loadTsModule("lib/couponVisuals.ts", commonMocks);
const sync = loadTsModule("lib/couponSync.ts", commonMocks);

const NOW_MS = Date.parse("2026-12-29T18:00:00.000Z");

describe("Coupon tier rules & capped deductions", () => {
  it("enforces exact capped deductions for 15%, 20%, 30%, and 40%", () => {
    assert.equal(coupons.calculateCouponDeduction(15, 500), 2);
    assert.equal(coupons.calculateCouponDeduction(20, 500), 3);
    assert.equal(coupons.calculateCouponDeduction(30, 500), 4);
    assert.equal(coupons.calculateCouponDeduction(40, 500), 6);

    // Even on large orders, cap is strictly enforced
    assert.equal(coupons.calculateCouponDeduction(40, 9999), 6);
    assert.equal(coupons.calculateCouponDeduction(15, 100), 2);

    // Never deducts more than subtotal or negative
    assert.equal(coupons.calculateCouponDeduction(40, 3), 3);
    assert.equal(coupons.calculateCouponDeduction(15, 0), 0);
    assert.equal(coupons.calculateCouponDeduction(20, -50), 0);
  });

  it("rotates cleanly through 15 -> 20 -> 30 -> 40 -> 15", () => {
    assert.equal(coupons.pickNextCouponTier(null), 15);
    assert.equal(coupons.pickNextCouponTier(15), 20);
    assert.equal(coupons.pickNextCouponTier(20), 30);
    assert.equal(coupons.pickNextCouponTier(30), 40);
    assert.equal(coupons.pickNextCouponTier(40), 15);
  });

  it("uses 16-hour post-welcome delay and 16-hour recurring coupon campaign interval", () => {
    assert.equal(coupons.COUPON_WELCOME_DELAY_HOURS, 16);
    assert.equal(coupons.COUPON_WELCOME_DELAY_MINUTES, 16 * 60);
    assert.equal(coupons.COUPON_WELCOME_DELAY_MS, 16 * 60 * 60 * 1000);
    assert.equal(coupons.COUPON_AUTOMATION_INTERVAL_HOURS, 16);
    assert.equal(coupons.COUPON_AUTOMATION_INTERVAL_MINUTES, 16 * 60);
    assert.equal(coupons.COUPON_AUTOMATION_INTERVAL_MS, 16 * 60 * 60 * 1000);
  });
});

describe("evaluateCouponRecord validation", () => {
  const baseRecord = {
    id: "cpn-1",
    code: "NW30-AB12C",
    discount_percent: 30,
    max_deduction_sek: 4,
    user_id: "user-1",
    email: "kund@noweste.com",
    campaign_id: "camp-1",
    campaign_label: "SUPERKAMPANJ · 30 % RABATT",
    source: "automation_16h",
    expires_at: new Date(NOW_MS + 12 * 60 * 60 * 1000).toISOString(),
    max_uses: 1,
    used_count: 0,
    is_active: 1,
    created_at: new Date(NOW_MS).toISOString(),
    updated_at: new Date(NOW_MS).toISOString(),
  };

  it("accepts a valid active coupon and returns exact capped deduction", () => {
    const res = coupons.evaluateCouponRecord(baseRecord, {
      subtotalSek: 450,
      email: "kund@noweste.com",
      nowMs: NOW_MS,
    });
    assert.equal(res.valid, true);
    assert.equal(res.coupon.code, "NW30-AB12C");
    assert.equal(res.coupon.discountPercent, 30);
    assert.equal(res.coupon.maxDeductionSek, 4);
    assert.equal(res.coupon.deductedSek, 4);
  });

  it("rejects expired, inactive, exhausted, and email-mismatched coupons", () => {
    const expired = coupons.evaluateCouponRecord(
      {
        ...baseRecord,
        expires_at: new Date(NOW_MS - 1000).toISOString(),
      },
      { subtotalSek: 450, nowMs: NOW_MS }
    );
    assert.equal(expired.valid, false);
    assert.equal(expired.errorCode, "EXPIRED");

    const inactive = coupons.evaluateCouponRecord(
      { ...baseRecord, is_active: 0 },
      { subtotalSek: 450, nowMs: NOW_MS }
    );
    assert.equal(inactive.valid, false);
    assert.equal(inactive.errorCode, "INACTIVE");

    const exhausted = coupons.evaluateCouponRecord(
      { ...baseRecord, used_count: 1 },
      { subtotalSek: 450, nowMs: NOW_MS }
    );
    assert.equal(exhausted.valid, false);
    assert.equal(exhausted.errorCode, "EXHAUSTED");

    const wrongEmail = coupons.evaluateCouponRecord(baseRecord, {
      subtotalSek: 450,
      email: "annan@exempel.se",
      nowMs: NOW_MS,
    });
    assert.equal(wrongEmail.valid, false);
    assert.equal(wrongEmail.errorCode, "EMAIL_MISMATCH");

    const notStarted = coupons.evaluateCouponRecord(
      {
        ...baseRecord,
        valid_from: new Date(NOW_MS + 60 * 60 * 1000).toISOString(),
      },
      { subtotalSek: 450, nowMs: NOW_MS }
    );
    assert.equal(notStarted.valid, false);
    assert.equal(notStarted.errorCode, "NOT_STARTED");

    const minOrderFail = coupons.evaluateCouponRecord(
      { ...baseRecord, min_order_sek: 500 },
      { subtotalSek: 350, nowMs: NOW_MS }
    );
    assert.equal(minOrderFail.valid, false);
    assert.equal(minOrderFail.errorCode, "MIN_ORDER_NOT_MET");

    const emptyCartPreview = coupons.evaluateCouponRecord(
      { ...baseRecord, min_order_sek: 500 },
      { subtotalSek: 0, nowMs: NOW_MS, allowEmptyCartPreview: true }
    );
    assert.equal(emptyCartPreview.valid, true);
    assert.equal(emptyCartPreview.coupon.deductedSek, 4);
  });
});

describe("Email templates: registration confirmation, welcome coupon, and 16h coupon campaigns", () => {
  const sampleProducts = [
    {
      name: "Stickad tröja Premium",
      slug: "stickad-troja-premium",
      price: 349,
      compare_price: null,
      imageUrl: "https://cdn.example.com/sweater.jpg",
      categoryName: "Stickat",
      isDiscounted: false,
      discountPercent: null,
      badgeLabel: null,
    },
  ];

  it("renders registration_confirmation with Noweste logo, clean account summary, NO 'på väg' filler text, and no Mastercard/Visa/Swish", () => {
    const rendered = templates.renderAutomatedEmail({
      type: "registration_confirmation",
      customerName: "Sara Lind",
      customerEmail: "sara@example.com",
      unsubscribeUrl: "https://noweste.com/account",
      appUrl: "https://noweste.com",
      welcomeOfferPending: true,
      products: [],
    });

    assert.match(rendered.subject, /Registreringsbekräftelse/);
    assert.match(rendered.html, /noweste-logo\.png/);
    assert.match(rendered.html, /sara@example\.com/);
    assert.match(rendered.html, /Kontosammanfattning/);
    assert.match(rendered.html, /Aktivt medlemskonto/);
    assert.doesNotMatch(rendered.html, /på väg|Om en minut skickar vi/i);
    assert.match(rendered.html, /LOGGA IN PÅ MITT KONTO/);
    assert.match(rendered.html, /UTFORSKA NOWESTE/);
    assert.doesNotMatch(rendered.html, /Mastercard|Visa|Swish/i);
  });

  it("renders welcome email with visual SHEIN coupon images, minimal copy, direct offer & cart links, and no Mastercard/Visa/Swish", () => {
    const rendered = templates.renderAutomatedEmail({
      type: "welcome",
      customerName: "Sara Lind",
      customerEmail: "sara@example.com",
      unsubscribeUrl: "https://noweste.com/api/email/unsubscribe?token=xyz",
      appUrl: "https://noweste.com",
      couponOffer: {
        code: "VALKOMMEN15-AB12C",
        discountPercent: 15,
        maxDeductionSek: 2,
        expiresAt: new Date(NOW_MS + 7 * 24 * 60 * 60 * 1000).toISOString(),
        campaignLabel: "HEM & LEVANDE LJUS · 15 %",
        categoryLabel: "Hem & Levande Ljus",
        imageUrl: "https://cdn.example.com/candle.jpg",
        offerUrl: "/products?category=hem-kok",
        visualTheme: "candlelight",
      },
      bonusCouponOffer: {
        code: "START20-XY98Z",
        discountPercent: 20,
        maxDeductionSek: 3,
        expiresAt: new Date(NOW_MS + 48 * 60 * 60 * 1000).toISOString(),
        campaignLabel: "UTVALDA FAVORITER · 20 %",
        categoryLabel: "Utvalda Favoriter",
        imageUrl: "https://cdn.example.com/sweater.jpg",
        offerUrl: "/products?featured=true",
        visualTheme: "coral_flash",
      },
      products: sampleProducts,
    });

    assert.match(rendered.subject, /20 % rabatt/);
    assert.match(rendered.html, /\/api\/coupons\/image\/VALKOMMEN15-AB12C/);
    assert.match(rendered.html, /\/api\/coupons\/image\/START20-XY98Z/);
    assert.match(rendered.html, /\/api\/coupons\/go\/VALKOMMEN15-AB12C/);
    assert.match(rendered.html, /\/cart\?coupon=VALKOMMEN15-AB12C/);
    assert.match(rendered.html, /15 %/);
    assert.match(rendered.html, /−2 kr/);
    assert.match(rendered.html, /VALKOMMEN15-AB12C/);
    assert.match(rendered.html, /20 %/);
    assert.match(rendered.html, /−3 kr/);
    assert.match(rendered.html, /START20-XY98Z/);
    assert.match(rendered.html, /https:\/\/cdn\.example\.com\/sweater\.jpg/);
    assert.match(rendered.html, /stickad-troja-premium/);
    assert.match(rendered.html, /Se produkt/);
    assert.match(rendered.html, /Aktivera kupong/);
    assert.match(rendered.html, /Avregistrera dig här/);
    assert.doesNotMatch(rendered.html, /Så använder du din rabattkupong/i);
    assert.match(rendered.text, /VALKOMMEN15-AB12C/);
    assert.match(rendered.text, /START20-XY98Z/);
    assert.doesNotMatch(rendered.html, /Mastercard|Visa|Swish/i);
  });

  it("renders 16h coupon campaigns for all 4 tiers with dynamic coupon image, offer redirect, and direct cart link", () => {
    const cases = [
      { pct: 15, ded: 2 },
      { pct: 20, ded: 3 },
      { pct: 30, ded: 4 },
      { pct: 40, ded: 6 },
    ];

    for (const { pct, ded } of cases) {
      const code = `NW${pct}-TEST1`;
      const rendered = templates.renderAutomatedEmail({
        type: "coupon_campaign",
        customerName: "Erik",
        customerEmail: "erik@example.com",
        unsubscribeUrl: "https://noweste.com/api/email/unsubscribe?token=abc",
        appUrl: "https://noweste.com",
        couponOffer: {
          code,
          discountPercent: pct,
          maxDeductionSek: ded,
          expiresAt: new Date(NOW_MS + 24 * 60 * 60 * 1000).toISOString(),
          campaignLabel: `KAMPANJ · ${pct} % RABATT`,
          categoryLabel: "Hem & Levande Ljus",
          visualTheme: "candlelight",
        },
        products: sampleProducts,
      });

      assert.match(rendered.html, new RegExp(`/api/coupons/image/${code}`));
      assert.match(rendered.html, new RegExp(`/api/coupons/go/${code}`));
      assert.match(rendered.html, new RegExp(`${pct} %`));
      assert.match(rendered.html, new RegExp(`−${ded} kr`));
      assert.match(rendered.html, new RegExp(code));
      assert.match(rendered.html, /\/cart\?coupon=/);
      assert.doesNotMatch(rendered.html, /Mastercard|Visa|Swish/i);
    }
  });
});

describe("Varied campaign visuals & Doxa/XML/API coupon sync", () => {
  it("varies welcome offers across registrations in discount tiers, themes, and categories", () => {
    const sets = ["u-1", "u-2", "u-3", "u-4", "u-5"].map((id) =>
      visuals.pickVariedWelcomeOfferSet(id)
    );
    const primaryTiers = new Set(sets.map((s) => s.primaryTier));
    const primaryThemes = new Set(sets.map((s) => s.primaryProfile.theme));
    assert.ok(primaryTiers.size >= 2, "Expected varied primary discount tiers");
    assert.ok(primaryThemes.size >= 3, "Expected varied campaign visual themes");
    for (const set of sets) {
      assert.notEqual(set.primaryProfile.theme, set.bonusProfile.theme);
    }
  });

  it("picks candle/home showcase imagery for candlelight campaign profile", () => {
    const catalog = [
      {
        id: "p-shoe",
        name: "Löparskor Pro",
        slug: "loparskor-pro",
        price: 599,
        compare_price: null,
        stock: 10,
        is_active: 1,
        is_featured: 1,
        category: { name: "Sport", slug: "sport" },
        images: [{ url: "https://cdn.example.com/shoe.jpg" }],
      },
      {
        id: "p-candle",
        name: "Doftljus Vanilj & Levande Ljus Set",
        slug: "doftljus-set",
        price: 199,
        compare_price: 249,
        stock: 15,
        is_active: 1,
        is_featured: 0,
        category: { name: "Hem & Kök", slug: "hem-kok" },
        images: [{ url: "https://cdn.example.com/candle.jpg" }],
      },
    ];
    const profile = visuals.getCouponCampaignProfileByTheme("candlelight");
    const chosen = visuals.pickCouponShowcaseImage({ catalog, profile });
    assert.equal(chosen, "https://cdn.example.com/candle.jpg");
  });

  it("parses supplier XML and JSON coupon feeds accurately", () => {
    const xml = `
      <coupons>
        <coupon>
          <id>sup-101</id>
          <code>LJUS30</code>
          <discount_percent>30</discount_percent>
          <title>Höstmys &amp; Levande Ljus</title>
          <category_slug>hem-kok</category_slug>
          <category_label>Hem &amp; Levande Ljus</category_label>
          <image_url>https://cdn.supplier.com/candles.jpg</image_url>
          <offer_url>/products?category=hem-kok</offer_url>
          <min_order_sek>200</min_order_sek>
          <expires_at>2027-01-15T23:59:00Z</expires_at>
          <active>true</active>
        </coupon>
      </coupons>
    `;
    const xmlCoupons = sync.parseSupplierCouponsXml(xml, NOW_MS);
    assert.equal(xmlCoupons.length, 1);
    assert.equal(xmlCoupons[0].code, "LJUS30");
    assert.equal(xmlCoupons[0].discountPercent, 30);
    assert.equal(xmlCoupons[0].categorySlug, "hem-kok");
    assert.equal(xmlCoupons[0].visualTheme, "candlelight");
    assert.equal(xmlCoupons[0].minOrderSek, 200);
    assert.equal(xmlCoupons[0].imageUrl, "https://cdn.supplier.com/candles.jpg");

    const jsonCoupons = sync.parseSupplierCouponsJson(
      {
        offers: [
          {
            id: "api-202",
            promo_code: "VIP40",
            percent: 40,
            title: "VIP Helgkampanj",
            category: "klader",
            image_url: "https://cdn.supplier.com/vip.jpg",
            valid_until: "2027-02-01T12:00:00Z",
            status: "active",
          },
        ],
      },
      NOW_MS
    );
    assert.equal(jsonCoupons.length, 1);
    assert.equal(jsonCoupons[0].code, "VIP40");
    assert.equal(jsonCoupons[0].discountPercent, 40);
    assert.equal(jsonCoupons[0].visualTheme, "crimson_drop");
    assert.equal(jsonCoupons[0].isActive, true);
  });
});

describe("No Mastercard, Visa, or Swish in footers, coupons, or email layout", () => {
  const filesToCheck = [
    "components/layout/Footer.tsx",
    "components/layout/MobileSheinCategoryFooter.tsx",
    "components/cart/CouponCodeBox.tsx",
    "components/cart/CouponUrlSync.tsx",
    "lib/emailLayout.ts",
    "lib/emailTemplates.ts",
  ];

  for (const rel of filesToCheck) {
    it(`${rel} does not reference Mastercard, Visa, or Swish`, () => {
      const content = fs.readFileSync(path.resolve(SRC_ROOT, rel), "utf8");
      assert.doesNotMatch(content, /\b(Mastercard|Swish)\b/i);
      assert.doesNotMatch(content, /visa-icon|alt="Visa"|alt='Visa'/i);
    });
  }
});

describe("Email automation ordering & duplicate prevention", () => {
  function createMockAutomationHarness({ failFirstSend = false } = {}) {
    const prefStore = new Map();
    const sentEmails = [];
    let sendCounter = 0;

    const mockDb = {
      execute: async (input) => {
        const sql = typeof input === "string" ? input : input.sql;
        const args = typeof input === "string" ? [] : input.args ?? [];
        const normalized = sql.replace(/\s+/g, " ").trim();

        if (/^PRAGMA table_info/i.test(normalized)) {
          return {
            rows: [
              { name: "registration_confirmed_at" },
              { name: "last_coupon_email_at" },
              { name: "last_coupon_tier" },
              { name: "coupon_campaign_step" },
              { name: "content_theme" },
              { name: "requested_type" },
              { name: "layout_variant" },
              { name: "copy_variant" },
              { name: "has_real_discounts" },
              { name: "discount_fallback" },
              { name: "product_slugs_json" },
            ],
          };
        }

        if (/^SELECT \* FROM email_marketing_preferences WHERE user_id = \?/i.test(normalized)) {
          const row = prefStore.get(args[0]);
          return { rows: row ? [{ ...row }] : [] };
        }

        if (/^SELECT \* FROM email_marketing_preferences WHERE lower\(email\) = \?/i.test(normalized)) {
          const target = String(args[0]).toLowerCase();
          const row = [...prefStore.values()].find(
            (r) => String(r.email).toLowerCase() === target
          );
          return { rows: row ? [{ ...row }] : [] };
        }

        if (/^SELECT p\.\*, COALESCE\(p\.customer_name, u\.name\)/i.test(normalized)) {
          const rows = [...prefStore.values()]
            .filter((r) => r.marketing_opt_in === 1 && !r.unsubscribed_at)
            .map((r) => ({
              ...r,
              resolved_name: r.customer_name,
              user_email: r.email,
            }));
          return { rows };
        }

        if (/^UPDATE email_marketing_preferences SET registration_confirmed_at = \?, updated_at = \? WHERE user_id = \? AND registration_confirmed_at IS NULL/i.test(normalized)) {
          const [ts, updatedAt, userId] = args;
          const row = prefStore.get(userId);
          if (!row || row.registration_confirmed_at !== null) {
            return { rows: [], rowsAffected: 0 };
          }
          row.registration_confirmed_at = ts;
          row.updated_at = updatedAt;
          return { rows: [], rowsAffected: 1 };
        }

        if (/^UPDATE email_marketing_preferences SET registration_confirmed_at = NULL, updated_at = \? WHERE user_id = \? AND registration_confirmed_at = \?/i.test(normalized)) {
          const [updatedAt, userId, expectedTs] = args;
          const row = prefStore.get(userId);
          if (!row || row.registration_confirmed_at !== expectedTs) {
            return { rows: [], rowsAffected: 0 };
          }
          row.registration_confirmed_at = null;
          row.updated_at = updatedAt;
          return { rows: [], rowsAffected: 1 };
        }

        if (/^UPDATE email_marketing_preferences SET welcome_sent_at = \?, updated_at = \? WHERE user_id = \? AND marketing_opt_in = 1 AND unsubscribed_at IS NULL AND welcome_sent_at IS NULL/i.test(normalized)) {
          const [ts, updatedAt, userId] = args;
          const row = prefStore.get(userId);
          if (
            !row ||
            row.marketing_opt_in !== 1 ||
            row.unsubscribed_at !== null ||
            row.welcome_sent_at !== null
          ) {
            return { rows: [], rowsAffected: 0 };
          }
          row.welcome_sent_at = ts;
          row.updated_at = updatedAt;
          return { rows: [], rowsAffected: 1 };
        }

        if (/^UPDATE email_marketing_preferences SET welcome_sent_at = NULL, updated_at = \? WHERE user_id = \? AND welcome_sent_at = \?/i.test(normalized)) {
          const [updatedAt, userId, expectedTs] = args;
          const row = prefStore.get(userId);
          if (!row || row.welcome_sent_at !== expectedTs) {
            return { rows: [], rowsAffected: 0 };
          }
          row.welcome_sent_at = null;
          row.updated_at = updatedAt;
          return { rows: [], rowsAffected: 1 };
        }

        if (/^UPDATE email_marketing_preferences SET last_coupon_email_at = \?, updated_at = \? WHERE user_id = \? AND marketing_opt_in = 1 AND unsubscribed_at IS NULL AND welcome_sent_at IS NOT NULL AND last_coupon_email_at IS NULL/i.test(normalized)) {
          const [ts, updatedAt, userId] = args;
          const row = prefStore.get(userId);
          if (
            !row ||
            row.marketing_opt_in !== 1 ||
            row.unsubscribed_at !== null ||
            !row.welcome_sent_at ||
            row.last_coupon_email_at !== null
          ) {
            return { rows: [], rowsAffected: 0 };
          }
          row.last_coupon_email_at = ts;
          row.updated_at = updatedAt;
          return { rows: [], rowsAffected: 1 };
        }

        if (/^UPDATE email_marketing_preferences SET last_coupon_email_at = \?, updated_at = \? WHERE user_id = \? AND marketing_opt_in = 1 AND unsubscribed_at IS NULL AND last_coupon_email_at = \?/i.test(normalized)) {
          const [ts, updatedAt, userId, prevTs] = args;
          const row = prefStore.get(userId);
          if (
            !row ||
            row.marketing_opt_in !== 1 ||
            row.unsubscribed_at !== null ||
            row.last_coupon_email_at !== prevTs
          ) {
            return { rows: [], rowsAffected: 0 };
          }
          row.last_coupon_email_at = ts;
          row.updated_at = updatedAt;
          return { rows: [], rowsAffected: 1 };
        }

        if (/^UPDATE email_marketing_preferences SET last_campaign_email_at = \?, last_coupon_tier = \?, coupon_campaign_step = coupon_campaign_step \+ 1, updated_at = \? WHERE user_id = \?/i.test(normalized)) {
          const [ts, tier, updatedAt, userId] = args;
          const row = prefStore.get(userId);
          if (row) {
            row.last_campaign_email_at = ts;
            row.last_coupon_tier = tier;
            row.coupon_campaign_step = (row.coupon_campaign_step ?? 0) + 1;
            row.updated_at = updatedAt;
          }
          return { rows: [], rowsAffected: row ? 1 : 0 };
        }

        if (/^UPDATE email_marketing_preferences SET last_coupon_email_at = \?, updated_at = \? WHERE user_id = \? AND last_coupon_email_at = \?/i.test(normalized)) {
          const [prevTs, updatedAt, userId, claimTs] = args;
          const row = prefStore.get(userId);
          if (!row || row.last_coupon_email_at !== claimTs) {
            return { rows: [], rowsAffected: 0 };
          }
          row.last_coupon_email_at = prevTs;
          row.updated_at = updatedAt;
          return { rows: [], rowsAffected: 1 };
        }

        return { rows: [], rowsAffected: 1 };
      },
    };

    const mockEmail = {
      getAppUrl: () => "https://noweste.com",
      getEmailFrom: () => "Noweste <noreply@noweste.com>",
      isEmailProviderConfigured: () => true,
      sendRawEmail: async ({ to, subject, scheduledAt, tags }) => {
        sendCounter += 1;
        // Yield briefly so concurrent invocations overlap realistically
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (failFirstSend && sendCounter === 1) {
          return { success: false, error: "Temporary SMTP error" };
        }
        const kind = /Registreringsbekräftelse/i.test(subject)
          ? "registration_confirmation"
          : Array.isArray(tags) && tags.includes("welcome-offer-coupons")
            ? "welcome"
            : "coupon_campaign";
        sentEmails.push({ to, subject, kind, scheduledAt: scheduledAt ?? null, tags: tags ?? [] });
        return { success: true, id: `msg-${sendCounter}`, scheduledAt };
      },
    };

    const mockBrevo = {
      getBrevoConfigStatus: () => ({ activeTransport: "brevo_api" }),
    };

    const mockRecommendations = {
      ensureEmailProductHistoryTable: async () => {},
      fetchEligibleEmailCatalog: async () => [],
      getPopularProductOrderCounts: async () => new Map(),
      getVerifiedDiscountInfo: () => ({ isDiscounted: false, discountPercent: null }),
      loadEmailHistorySnapshot: async () => ({
        recentProductIds: new Set(),
        lastTheme: null,
        lastLayout: null,
        lastCopyVariant: null,
        sendsSinceLastDiscount: 99,
        lastDiscountSentAt: null,
      }),
      recordEmailProductHistory: async () => {},
      selectEmailRecommendations: () => ({
        requestedType: "welcome",
        resolvedTheme: "recommendations",
        layoutVariant: "grid_2col",
        copyVariant: {
          key: "rec_1",
          subject: "Utvalda favoriter",
          heroTitle: "UTVALDA FAVORITER",
          intro: "Intro",
          preheader: "Preheader",
          heroBg: "#111111",
          heroTag: "UTVALT",
          sectionTitle: "Rekommenderat",
          ctaLabel: "Shoppa",
          ctaPath: "/products",
        },
        products: [],
        showDiscounts: false,
        discountFallback: false,
        fallbackReason: null,
        verifiedDiscountCount: 0,
        maxDiscountPercent: null,
        promoCodeToShow: null,
      }),
    };

    const marketing = loadTsModule("lib/emailMarketing.ts", {
      "@/lib/db": { db: mockDb },
      "@/lib/email": mockEmail,
      "@/lib/brevoNewsletter": mockBrevo,
      "@/lib/emailRecommendations": mockRecommendations,
      "@/lib/couponSync": {
        syncCouponsFromExternalSources: async () => ({
          syncedAt: new Date(NOW_MS).toISOString(),
          totalFetched: 0,
          totalCreated: 0,
          totalUpdated: 0,
          totalDeactivated: 0,
          sources: [],
        }),
      },
      "@/lib/catalog": { getProductsServer: async () => [] },
    });

    return { marketing, prefStore, sentEmails };
  }

  it("evaluateSixteenHourRecipientStage enforces welcome before 16h campaigns and 16h cooldown after welcome", () => {
    const { marketing } = createMockAutomationHarness();
    const { evaluateSixteenHourRecipientStage } = marketing;

    // 1. Brand new registered user missing confirmation & welcome
    assert.equal(
      evaluateSixteenHourRecipientStage(
        {
          consent_source: "register",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: null,
        },
        NOW_MS,
        false
      ),
      "send_registration_then_welcome"
    );

    // Even with force=true, new customer must receive confirmation + welcome first
    assert.equal(
      evaluateSixteenHourRecipientStage(
        {
          consent_source: "register",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: null,
        },
        NOW_MS,
        true
      ),
      "send_registration_then_welcome"
    );

    // 2. Confirmed user who still needs welcome email
    assert.equal(
      evaluateSixteenHourRecipientStage(
        {
          consent_source: "register",
          registration_confirmed_at: new Date(NOW_MS - 1000).toISOString(),
          welcome_sent_at: null,
          last_coupon_email_at: null,
        },
        NOW_MS,
        false
      ),
      "send_welcome"
    );

    // 3. Welcome sent 15 hours ago -> must wait 16 hours before first recurring coupon campaign
    assert.equal(
      evaluateSixteenHourRecipientStage(
        {
          consent_source: "register",
          registration_confirmed_at: new Date(NOW_MS - 16 * 60 * 60 * 1000).toISOString(),
          welcome_sent_at: new Date(NOW_MS - 15 * 60 * 60 * 1000).toISOString(),
          last_coupon_email_at: null,
        },
        NOW_MS,
        false
      ),
      "cooldown"
    );

    // 4. Welcome sent 16 hours ago -> eligible for first recurring coupon campaign
    assert.equal(
      evaluateSixteenHourRecipientStage(
        {
          consent_source: "register",
          registration_confirmed_at: new Date(NOW_MS - 17 * 60 * 60 * 1000).toISOString(),
          welcome_sent_at: new Date(NOW_MS - 16 * 60 * 60 * 1000).toISOString(),
          last_coupon_email_at: null,
        },
        NOW_MS,
        false
      ),
      "send_coupon_campaign"
    );

    // 5. Existing user on coupon cycle waits 16 hours between campaigns
    assert.equal(
      evaluateSixteenHourRecipientStage(
        {
          consent_source: "account",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: new Date(NOW_MS - 15 * 60 * 60 * 1000).toISOString(),
        },
        NOW_MS,
        false
      ),
      "cooldown"
    );
    assert.equal(
      evaluateSixteenHourRecipientStage(
        {
          consent_source: "account",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: new Date(NOW_MS - 16 * 60 * 60 * 1000).toISOString(),
        },
        NOW_MS,
        false
      ),
      "send_coupon_campaign"
    );
  });

  it("sends confirmation -> welcome -> 16h campaign in strict order and blocks welcome if confirmation fails", async () => {
    const { marketing, prefStore, sentEmails } = createMockAutomationHarness({
      failFirstSend: true,
    });

    prefStore.set("u-1", {
      user_id: "u-1",
      email: "ny.kund@example.com",
      customer_name: "Ny Kund",
      marketing_opt_in: 1,
      consent_source: "register",
      consented_at: new Date(NOW_MS).toISOString(),
      unsubscribed_at: null,
      welcome_sent_at: null,
      registration_confirmed_at: null,
      last_login_email_at: null,
      last_campaign_email_at: null,
      last_coupon_email_at: null,
      last_coupon_tier: null,
      coupon_campaign_step: 0,
      unsubscribe_token: "tok-1",
      created_at: new Date(NOW_MS).toISOString(),
      updated_at: new Date(NOW_MS).toISOString(),
    });

    // Attempt 1: confirmation fails -> welcome MUST NOT be sent out of order
    const firstAttempt = await marketing.runPostRegistrationEmailSequence({
      userId: "u-1",
      email: "ny.kund@example.com",
      name: "Ny Kund",
      sendWelcome: true,
    });
    assert.equal(firstAttempt.confirmation.sent, false);
    assert.equal(firstAttempt.welcome, null);
    assert.equal(sentEmails.length, 0);
    assert.equal(prefStore.get("u-1").registration_confirmed_at, null);
    assert.equal(prefStore.get("u-1").welcome_sent_at, null);

    // Next hourly cron catches up in exact order (confirmation -> welcome) and does NOT send a 16h campaign yet
    const cronCatchup = await marketing.runSixteenHourCouponAutomation({
      nowMs: NOW_MS + 30 * 60 * 1000,
    });
    assert.equal(cronCatchup.sentCount, 0);
    assert.deepEqual(
      sentEmails.map((e) => e.kind),
      ["registration_confirmation", "welcome"]
    );

    // Pin welcome_sent_at to NOW_MS + 1m for deterministic 16-hour progression checks
    const HOUR_MS = 60 * 60 * 1000;
    const welcomeMs = NOW_MS + 60 * 1000;
    prefStore.get("u-1").welcome_sent_at = new Date(welcomeMs).toISOString();

    // 15 hours after welcome: still in 16-hour cooldown -> no recurring coupon campaign yet
    const cronTooEarly = await marketing.runSixteenHourCouponAutomation({
      nowMs: welcomeMs + 15 * HOUR_MS,
    });
    assert.equal(cronTooEarly.sentCount, 0);
    assert.equal(sentEmails.length, 2);

    // 16 hours after welcome: first recurring coupon campaign is sent
    const firstCampaignMs = welcomeMs + 16 * HOUR_MS;
    const cronAt16h = await marketing.runSixteenHourCouponAutomation({
      nowMs: firstCampaignMs,
    });
    assert.equal(cronAt16h.sentCount, 1);
    assert.equal(cronAt16h.couponsCreated[0].discountPercent, 15);
    assert.deepEqual(
      sentEmails.map((e) => e.kind),
      ["registration_confirmation", "welcome", "coupon_campaign"]
    );

    // 15 hours after first campaign: still in 16-hour cooldown -> no second campaign yet
    const cronAt31h = await marketing.runSixteenHourCouponAutomation({
      nowMs: firstCampaignMs + 15 * HOUR_MS,
    });
    assert.equal(cronAt31h.sentCount, 0);

    // 16 hours after first campaign: second coupon campaign rotates to 20%
    const cronAt32h = await marketing.runSixteenHourCouponAutomation({
      nowMs: firstCampaignMs + 16 * HOUR_MS,
    });
    assert.equal(cronAt32h.sentCount, 1);
    assert.equal(cronAt32h.couponsCreated[0].discountPercent, 20);
  });

  it("prevents duplicate confirmation, welcome, and 16h campaign emails under concurrent calls", async () => {
    const { marketing, prefStore, sentEmails } = createMockAutomationHarness();

    prefStore.set("u-2", {
      user_id: "u-2",
      email: "dubbel@example.com",
      customer_name: "Dubbel Test",
      marketing_opt_in: 1,
      consent_source: "register",
      consented_at: new Date(NOW_MS).toISOString(),
      unsubscribed_at: null,
      welcome_sent_at: null,
      registration_confirmed_at: null,
      last_login_email_at: null,
      last_campaign_email_at: null,
      last_coupon_email_at: null,
      last_coupon_tier: null,
      coupon_campaign_step: 0,
      unsubscribe_token: "tok-2",
      created_at: new Date(NOW_MS).toISOString(),
      updated_at: new Date(NOW_MS).toISOString(),
    });

    // Concurrent registration confirmation calls -> only 1 sent
    await Promise.all([
      marketing.sendRegistrationConfirmationEmail({
        userId: "u-2",
        email: "dubbel@example.com",
        name: "Dubbel Test",
      }),
      marketing.sendRegistrationConfirmationEmail({
        userId: "u-2",
        email: "dubbel@example.com",
        name: "Dubbel Test",
      }),
    ]);
    assert.equal(
      sentEmails.filter((e) => e.kind === "registration_confirmation").length,
      1
    );

    // Concurrent welcome calls -> only 1 sent
    await Promise.all([
      marketing.sendWelcomeEmailIfConsented({
        userId: "u-2",
        email: "dubbel@example.com",
        name: "Dubbel Test",
      }),
      marketing.sendWelcomeEmailIfConsented({
        userId: "u-2",
        email: "dubbel@example.com",
        name: "Dubbel Test",
      }),
    ]);
    assert.equal(sentEmails.filter((e) => e.kind === "welcome").length, 1);

    // Advance 16 hours after welcome and run two concurrent cron invocations -> only 1 sent
    const t16h =
      Date.parse(prefStore.get("u-2").welcome_sent_at) + 16 * 60 * 60 * 1000;
    const [r1, r2] = await Promise.all([
      marketing.runSixteenHourCouponAutomation({ nowMs: t16h }),
      marketing.runSixteenHourCouponAutomation({ nowMs: t16h }),
    ]);
    assert.equal(r1.sentCount + r2.sentCount, 1);
    assert.equal(
      sentEmails.filter((e) => e.kind === "coupon_campaign").length,
      1
    );
  });

  it("schedules welcome offers & varied coupon images via Brevo exactly 1 minute after welcome email", async () => {
    const { marketing, prefStore, sentEmails } = createMockAutomationHarness();
    assert.equal(marketing.WELCOME_EMAIL_DELAY_MINUTES, 1);
    assert.equal(marketing.WELCOME_EMAIL_DELAY_MS, 60 * 1000);

    prefStore.set("u-3", {
      user_id: "u-3",
      email: "ny.medlem@example.com",
      customer_name: "Lina Berg",
      marketing_opt_in: 1,
      consent_source: "register",
      consented_at: new Date(NOW_MS).toISOString(),
      unsubscribed_at: null,
      welcome_sent_at: null,
      registration_confirmed_at: null,
      last_login_email_at: null,
      last_campaign_email_at: null,
      last_coupon_email_at: null,
      last_coupon_tier: null,
      coupon_campaign_step: 0,
      unsubscribe_token: "tok-3",
      created_at: new Date(NOW_MS).toISOString(),
      updated_at: new Date(NOW_MS).toISOString(),
    });

    const seq = await marketing.runPostRegistrationEmailSequence({
      userId: "u-3",
      email: "ny.medlem@example.com",
      name: "Lina Berg",
      sendWelcome: true,
      nowMs: NOW_MS,
    });

    assert.equal(seq.confirmation.sent, true);
    assert.equal(seq.welcome.sent, true);
    assert.match(seq.welcome.couponCode, /^VALKOMMEN(15|20|30|40)-/);
    assert.match(seq.welcome.bonusCouponCode, /^START(15|20|30|40)-/);
    const expectedScheduledIso = new Date(
      NOW_MS + marketing.WELCOME_EMAIL_DELAY_MS
    ).toISOString();
    assert.equal(seq.welcome.scheduledAt, expectedScheduledIso);

    assert.equal(sentEmails.length, 2);
    assert.equal(sentEmails[0].kind, "registration_confirmation");
    assert.equal(sentEmails[0].scheduledAt, null);
    assert.equal(sentEmails[1].kind, "welcome");
    assert.equal(sentEmails[1].scheduledAt, expectedScheduledIso);

    // Calling sequence a second time must not send any duplicate
    const secondRun = await marketing.runPostRegistrationEmailSequence({
      userId: "u-3",
      email: "ny.medlem@example.com",
      name: "Lina Berg",
      sendWelcome: true,
      nowMs: NOW_MS + 5000,
    });
    assert.equal(secondRun.confirmation.sent, false);
    assert.equal(secondRun.confirmation.reason, "already_sent");
    assert.equal(secondRun.welcome.sent, false);
    assert.equal(secondRun.welcome.reason, "already_sent");
    assert.equal(sentEmails.length, 2);
  });
});

describe("Brevo scheduledAt payload & fallback behavior", () => {
  it("normalizes future ISO scheduledAt timestamps and ignores past timestamps", () => {
    const brevo = loadTsModule("lib/brevoNewsletter.ts", commonMocks);
    const futureIso = new Date(NOW_MS + 60_000).toISOString();
    assert.equal(brevo.normalizeBrevoScheduledAt(futureIso, NOW_MS), futureIso);
    assert.equal(
      brevo.normalizeBrevoScheduledAt(new Date(NOW_MS - 10_000).toISOString(), NOW_MS),
      undefined
    );
    assert.equal(brevo.normalizeBrevoScheduledAt("not-a-date", NOW_MS), undefined);
  });

  it("includes scheduledAt in Brevo API v3 payload and falls back safely if Brevo rejects scheduledAt", async () => {
    const brevo = loadTsModule("lib/brevoNewsletter.ts", commonMocks);
    const prevKey = process.env.BREVO_API_KEY;
    const prevFetch = globalThis.fetch;
    const capturedPayloads = [];

    process.env.BREVO_API_KEY = "xkeysib-test-valid-key-1234567890";
    try {
      // Case 1: Brevo accepts scheduledAt directly
      globalThis.fetch = async (_url, init) => {
        capturedPayloads.push(JSON.parse(init.body));
        return {
          ok: true,
          status: 201,
          text: async () => JSON.stringify({ messageId: "<sched-ok@brevo>" }),
        };
      };

      const targetIso = new Date(Date.now() + 60_000).toISOString();
      const okRes = await brevo.sendBrevoTransactionalEmail({
        to: "kund@example.com",
        subject: "Välkomstkuponger",
        html: "<p>Hej</p>",
        scheduledAt: targetIso,
        tags: ["welcome-offer-coupons"],
      });
      assert.equal(okRes.success, true);
      assert.equal(okRes.scheduledAt, targetIso);
      assert.equal(capturedPayloads[0].scheduledAt, targetIso);

      // Case 2: Brevo returns HTTP 400 on scheduledAt -> falls back immediately (<1 min) without scheduledAt
      capturedPayloads.length = 0;
      let calls = 0;
      globalThis.fetch = async (_url, init) => {
        calls += 1;
        capturedPayloads.push(JSON.parse(init.body));
        if (calls === 1) {
          return {
            ok: false,
            status: 400,
            text: async () =>
              JSON.stringify({
                code: "invalid_parameter",
                message: "Scheduled date should not be less than current date",
              }),
          };
        }
        return {
          ok: true,
          status: 201,
          text: async () => JSON.stringify({ messageId: "<sched-retry@brevo>" }),
        };
      };

      const retryRes = await brevo.sendBrevoTransactionalEmail({
        to: "kund@example.com",
        subject: "Välkomstkuponger",
        html: "<p>Hej</p>",
        scheduledAt: targetIso,
      });
      assert.equal(retryRes.success, true);
      assert.equal(calls, 2);
      assert.equal(capturedPayloads[1].scheduledAt, undefined);
    } finally {
      globalThis.fetch = prevFetch;
      if (prevKey === undefined) delete process.env.BREVO_API_KEY;
      else process.env.BREVO_API_KEY = prevKey;
    }
  });
});
