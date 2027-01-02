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
const couponOffers = loadTsModule("lib/couponOffers.ts", commonMocks);
const templates = loadTsModule("lib/emailTemplates.ts", commonMocks);
const visuals = loadTsModule("lib/couponVisuals.ts", commonMocks);
const sync = loadTsModule("lib/couponSync.ts", commonMocks);

const NOW_MS = Date.parse("2026-12-29T18:00:00.000Z");

describe("Coupon tier rules & capped deductions", () => {
  it("enforces exact internal SEK deductions across all 16 tiers (15% through 100%) without exposing kr labels", () => {
    const expectedMap = [
      [15, 1],
      [20, 2],
      [25, 3],
      [30, 3],
      [35, 3],
      [40, 4],
      [45, 4],
      [50, 5],
      [60, 6],
      [65, 7],
      [70, 8],
      [75, 9],
      [80, 10],
      [85, 11],
      [95, 12],
      [100, 13],
    ];

    assert.deepEqual(
      [...coupons.COUPON_TIER_ORDER],
      expectedMap.map(([pct]) => pct)
    );

    for (const [pct, expectedSek] of expectedMap) {
      assert.equal(coupons.calculateCouponDeduction(pct, 500), expectedSek);
      assert.equal(coupons.calculateCouponDeduction(pct, 9999), expectedSek);
      assert.doesNotMatch(coupons.COUPON_TIERS[pct].badgeText, /\bkr\b/i);
      assert.doesNotMatch(coupons.COUPON_TIERS[pct].deductionLabel, /\bkr\b/i);
    }

    // 55 % and upwards normalizes into ascending tiers all the way to 100 %
    assert.equal(coupons.normalizeToCouponTier(55), 60);
    assert.equal(coupons.normalizeToCouponTier(90), 95);
    assert.equal(coupons.normalizeToCouponTier(100), 100);

    // Never deducts more than subtotal or negative
    assert.equal(coupons.calculateCouponDeduction(40, 3), 3);
    assert.equal(coupons.calculateCouponDeduction(100, 5), 5);
    assert.equal(coupons.calculateCouponDeduction(15, 0), 0);
    assert.equal(coupons.calculateCouponDeduction(20, -50), 0);
  });

  it("rotates cleanly through all 16 official tiers from 15% up to 100% and back to 15%", () => {
    assert.equal(coupons.pickNextCouponTier(null), 15);
    let current = coupons.pickNextCouponTier(null);
    const visited = [current];
    for (let i = 1; i < coupons.COUPON_TIER_ORDER.length; i++) {
      current = coupons.pickNextCouponTier(current);
      visited.push(current);
    }
    assert.deepEqual(visited, [...coupons.COUPON_TIER_ORDER]);
    assert.equal(coupons.pickNextCouponTier(100), 15);
  });

  it("uses 1-minute post-registration offer email delay and 12-hour recurring coupon campaign interval", () => {
    assert.equal(coupons.COUPON_WELCOME_DELAY_MINUTES, 1);
    assert.equal(coupons.COUPON_WELCOME_DELAY_MS, 60 * 1000);
    assert.equal(coupons.COUPON_AUTOMATION_INTERVAL_HOURS, 12);
    assert.equal(coupons.COUPON_AUTOMATION_INTERVAL_MINUTES, 720);
    assert.equal(coupons.COUPON_AUTOMATION_INTERVAL_MS, 12 * 60 * 60 * 1000);
  });
});

describe("evaluateCouponRecord validation", () => {
  const baseRecord = {
    id: "cpn-1",
    code: "NW30-AB12C",
    discount_percent: 30,
    max_deduction_sek: 3,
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
    assert.equal(res.coupon.maxDeductionSek, 3);
    assert.equal(res.coupon.deductedSek, 3);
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
    assert.equal(emptyCartPreview.coupon.deductedSek, 3);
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

  it("renders registration_confirmation with clean typographic Noweste header, NO extra top logo/icon, NO decorative icons, anti-clipping mobile/desktop layout, and no Mastercard/Visa/Swish", () => {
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
    assert.match(rendered.html, />NOWESTE<\/a>/);
    // Ingen extra ikon/logotyp ovanför Noweste och inga onödiga bildikoner
    assert.doesNotMatch(rendered.html, /<img\b/i);
    assert.doesNotMatch(rendered.html, /noweste-logo\.png/);
    assert.doesNotMatch(rendered.html, /email-icons/i);
    assert.doesNotMatch(rendered.html, /&#128274;|&#8634;|&#10003;|✓|👋/);
    assert.match(rendered.html, /sara@example\.com/);
    assert.match(rendered.html, /Kontosammanfattning/);
    assert.match(rendered.html, /Aktivt medlemskonto/);
    assert.doesNotMatch(rendered.html, /på väg|Om en minut skickar vi/i);
    assert.match(rendered.html, /Logga in på mitt konto/);
    assert.match(rendered.html, /Utforska Noweste/);
    assert.match(rendered.html, /word-break:break-word/);
    // Kompakt HTML långt under Gmails 102 KB-gräns så innehållet aldrig klipps av
    assert.ok(Buffer.byteLength(rendered.html, "utf8") < 12_000);
    assert.doesNotMatch(rendered.html, /Mastercard|Visa|Swish/i);

    // Med confirmationUrl ska knappen leda kunden via registreringsbekräftelsen till erbjudanden på webbplatsen
    const withConfirmLink = templates.renderAutomatedEmail({
      type: "registration_confirmation",
      customerName: "Sara Lind",
      customerEmail: "sara@example.com",
      unsubscribeUrl: "https://noweste.com/account",
      appUrl: "https://noweste.com",
      confirmationUrl:
        "https://noweste.com/api/auth/confirm-registration?token=tok-confirm-123",
      welcomeOfferPending: true,
      products: [],
    });
    assert.match(withConfirmLink.html, /Bekräfta registrering &amp; se erbjudanden/);
    assert.match(
      withConfirmLink.html,
      /\/api\/auth\/confirm-registration\?token=tok-confirm-123/
    );
    assert.doesNotMatch(withConfirmLink.html, /<img\b/i);
    assert.ok(Buffer.byteLength(withConfirmLink.html, "utf8") < 12_000);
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
    assert.match(rendered.html, /15 % RABATT/);
    assert.doesNotMatch(rendered.html, /−2 kr/);
    assert.match(rendered.html, /VALKOMMEN15-AB12C/);
    assert.match(rendered.html, /20 % RABATT/);
    assert.doesNotMatch(rendered.html, /−3 kr/);
    assert.match(rendered.html, /START20-XY98Z/);
    assert.match(rendered.html, /https:\/\/cdn\.example\.com\/sweater\.jpg/);
    assert.match(rendered.html, /stickad-troja-premium/);
    assert.match(rendered.html, /Se produkt/);
    assert.match(rendered.html, /Aktivera kupong/);
    assert.match(rendered.html, /Avregistrera dig här/);
    assert.doesNotMatch(rendered.html, /Så använder du din rabattkupong/i);
    assert.match(rendered.text, /VALKOMMEN15-AB12C/);
    assert.match(rendered.text, /START20-XY98Z/);
    assert.doesNotMatch(rendered.text, /−2 kr|−3 kr/);
    assert.match(rendered.html, /white-space:nowrap/);
    assert.doesNotMatch(rendered.html, /Mastercard|Visa|Swish/i);
  });

  it("never emits localhost URLs in coupon image or offer URLs for Gmail compatibility", () => {
    const couponVisuals = loadTsModule("lib/couponVisuals", commonMocks);
    const imgUrl = couponVisuals.buildCouponImageUrl("http://localhost:3000", {
      code: "VALKOMMEN20-KTVF8",
      discountPercent: 20,
      maxDeductionSek: 3,
    });
    const offerUrl = couponVisuals.buildCouponOfferUrl(
      "http://localhost:3000",
      "VALKOMMEN20-KTVF8"
    );
    assert.doesNotMatch(imgUrl, /localhost|127\.0\.0\.1/);
    assert.doesNotMatch(offerUrl, /localhost|127\.0\.0\.1/);
    assert.match(imgUrl, /^https:\/\/.+\/api\/coupons\/image\/VALKOMMEN20-KTVF8/);
  });

  it("renders 16h coupon campaigns across percentage tiers (15% through 100%) showing ONLY percentage and NEVER SEK deduction", () => {
    const cases = [
      { pct: 15, ded: 1 },
      { pct: 20, ded: 2 },
      { pct: 25, ded: 3 },
      { pct: 40, ded: 4 },
      { pct: 50, ded: 5 },
      { pct: 75, ded: 9 },
      { pct: 95, ded: 12 },
      { pct: 100, ded: 13 },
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
      assert.match(rendered.html, new RegExp(`${pct} % RABATT`));
      assert.doesNotMatch(rendered.html, new RegExp(`(−|-|–)\\s*${ded} kr`));
      assert.doesNotMatch(rendered.subject, new RegExp(`(−|-|–)\\s*${ded} kr`));
      assert.doesNotMatch(rendered.text, new RegExp(`(−|-|–)\\s*${ded} kr`));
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
    "components/layout/FooterSocialIcons.tsx",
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

  it("verifies every internal footer link maps to a real App Router page and uses uniform established SVG icons", () => {
    const footerFiles = [
      "components/layout/Footer.tsx",
      "components/layout/MobileSheinCategoryFooter.tsx",
      "components/layout/FooterNewsletter.tsx",
    ];
    const discoveredHrefs = new Set();

    for (const rel of footerFiles) {
      const src = fs.readFileSync(path.resolve(SRC_ROOT, rel), "utf8");
      for (const m of src.matchAll(/href:\s*"(\/[^"]*)"|href="(\/[^"]*)"/g)) {
        const href = m[1] || m[2];
        if (href) discoveredHrefs.add(href);
      }
      assert.doesNotMatch(src, /viewBox="0 0 44 44"/);
      assert.doesNotMatch(src, /#141B34/);
    }

    assert.ok(
      discoveredHrefs.size >= 14,
      `Expected at least 14 distinct internal footer links, found ${discoveredHrefs.size}`
    );

    for (const href of discoveredHrefs) {
      const cleanPath = href.replace(/^\//, "");
      const directPage = cleanPath
        ? path.resolve(SRC_ROOT, "app", cleanPath, "page.tsx")
        : path.resolve(SRC_ROOT, "app/page.tsx");
      const shopGroupPage = cleanPath
        ? path.resolve(SRC_ROOT, "app/(shop)", cleanPath, "page.tsx")
        : path.resolve(SRC_ROOT, "app/page.tsx");

      assert.ok(
        fs.existsSync(directPage) || fs.existsSync(shopGroupPage),
        `Broken footer route: ${href} (checked ${directPage} and ${shopGroupPage})`
      );
    }

    const socialSrc = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/layout/FooterSocialIcons.tsx"),
      "utf8"
    );
    assert.match(socialSrc, /viewBox="0 0 24 24"/);
    assert.match(socialSrc, /fill="currentColor"/);
    assert.match(socialSrc, /rel="noopener noreferrer"/);
    for (const network of ["Facebook", "Instagram", "TikTok", "Snapchat", "Google"]) {
      assert.ok(
        socialSrc.includes(`"${network}"`),
        `Expected ${network} in FooterSocialIcons.tsx`
      );
    }

    const wrapperSrc = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/layout/FooterWrapper.tsx"),
      "utf8"
    );
    assert.match(wrapperSrc, /return <Footer \/>;/);
    assert.match(wrapperSrc, /\/kategorier/);
  });
});

describe("Email automation ordering & duplicate prevention", () => {
  function createMockAutomationHarness({
    failFirstSend = false,
    seedCampaignCoupons = [],
  } = {}) {
    const prefStore = new Map();
    const dispatchStore = []; // simulates customer_coupon_dispatches with UNIQUE(email, offer_key)
    const campaignCouponsStore = [...seedCampaignCoupons];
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
              { name: "valid_from" },
              { name: "external_source" },
              { name: "external_id" },
              { name: "category_slug" },
              { name: "category_label" },
              { name: "restrict_to_category" },
              { name: "allowed_product_ids_json" },
              { name: "image_url" },
              { name: "offer_url" },
              { name: "min_order_sek" },
              { name: "terms_text" },
              { name: "visual_theme" },
              { name: "synced_at" },
            ],
          };
        }

        // customer_coupon_dispatches queries
        if (/^SELECT offer_key, coupon_code, discount_percent FROM customer_coupon_dispatches/i.test(normalized)) {
          const rows = dispatchStore.filter((d) => {
            if (d.status !== "sending" && d.status !== "sent") return false;
            if (args.length === 2) {
              return d.user_id === args[0] || d.email === String(args[1]).toLowerCase();
            }
            return d.user_id === args[0] || d.email === String(args[0]).toLowerCase();
          });
          return { rows };
        }

        if (/^INSERT OR IGNORE INTO customer_coupon_dispatches/i.test(normalized)) {
          const [
            id,
            user_id,
            email,
            offer_key,
            coupon_id,
            coupon_code,
            discount_percent,
            source,
            campaign_id,
            email_type,
            dispatched_at,
          ] = args;
          const normEmail = String(email).toLowerCase();
          const exists = dispatchStore.some(
            (d) => d.email === normEmail && d.offer_key === offer_key
          );
          if (exists) {
            return { rows: [], rowsAffected: 0 };
          }
          dispatchStore.push({
            id,
            user_id,
            email: normEmail,
            offer_key,
            coupon_id,
            coupon_code,
            discount_percent,
            source,
            campaign_id,
            email_type,
            status: "sending",
            dispatched_at,
          });
          return { rows: [], rowsAffected: 1 };
        }

        if (/^UPDATE customer_coupon_dispatches SET status = 'sent'/i.test(normalized)) {
          const [couponId, couponCode, id] = args;
          const row = dispatchStore.find((d) => d.id === id);
          if (row) {
            row.status = "sent";
            if (couponId) row.coupon_id = couponId;
            if (couponCode) row.coupon_code = couponCode;
          }
          return { rows: [], rowsAffected: row ? 1 : 0 };
        }

        if (/^DELETE FROM customer_coupon_dispatches WHERE id = \? AND status = 'sending'/i.test(normalized)) {
          const [id] = args;
          const idx = dispatchStore.findIndex(
            (d) => d.id === id && d.status === "sending"
          );
          if (idx >= 0) {
            dispatchStore.splice(idx, 1);
            return { rows: [], rowsAffected: 1 };
          }
          return { rows: [], rowsAffected: 0 };
        }

        if (/^SELECT \* FROM discount_coupons WHERE is_active = 1 AND user_id IS NULL AND email IS NULL/i.test(normalized)) {
          const [nowIso] = args;
          const nowTs = Date.parse(String(nowIso));
          const rows = campaignCouponsStore.filter(
            (c) =>
              c.is_active === 1 &&
              c.used_count < c.max_uses &&
              Date.parse(c.expires_at) > nowTs &&
              (!c.valid_from || Date.parse(c.valid_from) <= nowTs)
          );
          return { rows };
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

        if (/^UPDATE email_marketing_preferences SET welcome_sent_at = \?, last_coupon_tier = \?, coupon_campaign_step = coupon_campaign_step \+ 1, updated_at = \? WHERE user_id = \? AND welcome_sent_at = \?/i.test(normalized)) {
          const [effectiveTs, tier, updatedAt, userId, claimTs] = args;
          const row = prefStore.get(userId);
          if (!row || row.welcome_sent_at !== claimTs) {
            return { rows: [], rowsAffected: 0 };
          }
          row.welcome_sent_at = effectiveTs;
          row.last_coupon_tier = tier;
          row.coupon_campaign_step = (row.coupon_campaign_step ?? 0) + 1;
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
      sendRawEmail: async ({ to, subject, html, text, scheduledAt, tags }) => {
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
        sentEmails.push({
          to,
          subject,
          html: html ?? "",
          text: text ?? "",
          kind,
          scheduledAt: scheduledAt ?? null,
          tags: tags ?? [],
        });
        return { success: true, id: `msg-${sendCounter}`, scheduledAt };
      },
    };

    const mockBrevo = {
      getBrevoConfigStatus: () => ({ activeTransport: "brevo_api" }),
      syncBrevoContact: async () => ({ synced: true }),
      blacklistBrevoContact: async () => ({ synced: true }),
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

    return { marketing, prefStore, dispatchStore, campaignCouponsStore, sentEmails };
  }

  it("evaluateTwelveHourRecipientStage enforces welcome before 12h campaigns and 12h cooldown after welcome", () => {
    const { marketing } = createMockAutomationHarness();
    const { evaluateTwelveHourRecipientStage } = marketing;
    const HOUR_MS = 60 * 60 * 1000;

    // 1. Brand new registered user missing confirmation & welcome
    assert.equal(
      evaluateTwelveHourRecipientStage(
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
      evaluateTwelveHourRecipientStage(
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
      evaluateTwelveHourRecipientStage(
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

    // 3. Welcome sent 11 hours ago -> must wait 12 hours before first recurring coupon campaign
    assert.equal(
      evaluateTwelveHourRecipientStage(
        {
          consent_source: "register",
          registration_confirmed_at: new Date(NOW_MS - 12 * HOUR_MS).toISOString(),
          welcome_sent_at: new Date(NOW_MS - 11 * HOUR_MS).toISOString(),
          last_coupon_email_at: null,
        },
        NOW_MS,
        false
      ),
      "cooldown"
    );

    // 4. Welcome sent 12 hours ago -> eligible for first recurring coupon campaign
    assert.equal(
      evaluateTwelveHourRecipientStage(
        {
          consent_source: "register",
          registration_confirmed_at: new Date(NOW_MS - 13 * HOUR_MS).toISOString(),
          welcome_sent_at: new Date(NOW_MS - 12 * HOUR_MS).toISOString(),
          last_coupon_email_at: null,
        },
        NOW_MS,
        false
      ),
      "send_coupon_campaign"
    );

    // 5. Existing user on coupon cycle waits 12 hours between campaigns
    assert.equal(
      evaluateTwelveHourRecipientStage(
        {
          consent_source: "account",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: new Date(NOW_MS - 11 * HOUR_MS).toISOString(),
        },
        NOW_MS,
        false
      ),
      "cooldown"
    );
    assert.equal(
      evaluateTwelveHourRecipientStage(
        {
          consent_source: "account",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: new Date(NOW_MS - 12 * HOUR_MS).toISOString(),
        },
        NOW_MS,
        false
      ),
      "send_coupon_campaign"
    );

    // 6. Cron jitter grace (up to 2 minutes before 12h) prevents skipping an entire cron cycle
    assert.equal(
      evaluateTwelveHourRecipientStage(
        {
          consent_source: "account",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: new Date(
            NOW_MS - (12 * HOUR_MS - 30 * 1000)
          ).toISOString(),
        },
        NOW_MS,
        false
      ),
      "send_coupon_campaign"
    );
    assert.equal(
      evaluateTwelveHourRecipientStage(
        {
          consent_source: "account",
          registration_confirmed_at: null,
          welcome_sent_at: null,
          last_coupon_email_at: new Date(
            NOW_MS - (12 * HOUR_MS - 10 * 60 * 1000)
          ).toISOString(),
        },
        NOW_MS,
        false
      ),
      "cooldown"
    );
  });

  it("sends confirmation -> welcome -> 12h campaign in strict order and blocks welcome if confirmation fails", async () => {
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

    // Next hourly cron catches up in exact order (confirmation -> welcome) and does NOT send a 12h campaign yet
    const cronCatchup = await marketing.runTwelveHourCouponAutomation({
      nowMs: NOW_MS + 30 * 60 * 1000,
    });
    assert.equal(cronCatchup.sentCount, 0);
    assert.deepEqual(
      sentEmails.map((e) => e.kind),
      ["registration_confirmation", "welcome"]
    );

    // Pin welcome_sent_at for deterministic 12-hour progression checks
    const HOUR_MS = 60 * 60 * 1000;
    const welcomeMs = NOW_MS + 60 * 1000;
    prefStore.get("u-1").welcome_sent_at = new Date(welcomeMs).toISOString();

    // 11 hours after welcome: still in 12-hour cooldown -> no recurring coupon campaign yet
    const cronTooEarly = await marketing.runTwelveHourCouponAutomation({
      nowMs: welcomeMs + 11 * HOUR_MS,
    });
    assert.equal(cronTooEarly.sentCount, 0);
    assert.equal(sentEmails.length, 2);

    // 12 hours after welcome: first recurring coupon campaign is sent (next unsent offer: 85 %, never repeating 100 %!)
    const firstCampaignMs = welcomeMs + 12 * HOUR_MS;
    const cronAt12h = await marketing.runTwelveHourCouponAutomation({
      nowMs: firstCampaignMs,
    });
    assert.equal(cronAt12h.sentCount, 1);
    assert.equal(cronAt12h.couponsCreated[0].discountPercent, 85);
    assert.equal(cronAt12h.couponsCreated[0].offerKey, "offer-85");
    assert.deepEqual(
      sentEmails.map((e) => e.kind),
      ["registration_confirmation", "welcome", "coupon_campaign"]
    );

    // 11 hours after first campaign: still in 12-hour cooldown -> no second campaign yet
    const cronAt23h = await marketing.runTwelveHourCouponAutomation({
      nowMs: firstCampaignMs + 11 * HOUR_MS,
    });
    assert.equal(cronAt23h.sentCount, 0);

    // 12 hours after first campaign: second coupon campaign rotates to 70 % (never repeating 100 % or 85 %)
    const cronAt24h = await marketing.runTwelveHourCouponAutomation({
      nowMs: firstCampaignMs + 12 * HOUR_MS,
    });
    assert.equal(cronAt24h.sentCount, 1);
    assert.equal(cronAt24h.couponsCreated[0].discountPercent, 70);
    assert.equal(cronAt24h.couponsCreated[0].offerKey, "offer-70");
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

    // Advance 12 hours after welcome and run two concurrent invocations -> only 1 sent
    const t12h =
      Date.parse(prefStore.get("u-2").welcome_sent_at) + 12 * 60 * 60 * 1000;
    const [r1, r2] = await Promise.all([
      marketing.runTwelveHourCouponAutomation({ nowMs: t12h }),
      marketing.runTwelveHourCouponAutomation({ nowMs: t12h }),
    ]);
    assert.equal(r1.sentCount + r2.sentCount, 1);
    assert.equal(
      sentEmails.filter((e) => e.kind === "coupon_campaign").length,
      1
    );
  });

  it("sends ONE active coupon (e.g. 100 %) scheduled 1 minute after registration confirmation and never sends all coupons at once", async () => {
    const { marketing, prefStore, dispatchStore, sentEmails } =
      createMockAutomationHarness();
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
    assert.equal(seq.welcome.discountPercent, 100);
    assert.equal(seq.welcome.offerKey, "offer-100");
    assert.match(seq.welcome.couponCode, /^VALKOMMEN100-/);
    const expectedWelcomeScheduledAt = new Date(NOW_MS + 60 * 1000).toISOString();
    assert.equal(seq.welcome.scheduledAt, expectedWelcomeScheduledAt);

    assert.equal(sentEmails.length, 2);
    assert.equal(sentEmails[0].kind, "registration_confirmation");
    assert.equal(sentEmails[0].scheduledAt, null);
    assert.equal(sentEmails[1].kind, "welcome");
    assert.equal(sentEmails[1].scheduledAt, expectedWelcomeScheduledAt);
    assert.match(sentEmails[1].subject, /100 % RABATT/);
    // Verifiera att ENBART EN kupong skickas i mejlet (aldrig flera samtidigt)
    const imageMatches = sentEmails[1].html.match(/\/api\/coupons\/image\//g) ?? [];
    assert.equal(imageMatches.length, 1);
    assert.equal(dispatchStore.length, 1);
    assert.equal(dispatchStore[0].offer_key, "offer-100");
    assert.equal(dispatchStore[0].status, "sent");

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

  it("dispatches each created coupon (all 16 tiers including 100 %) at most once per customer and stops instead of repeating", async () => {
    const { marketing, prefStore, campaignCouponsStore, sentEmails } =
      createMockAutomationHarness();

    prefStore.set("u-all", {
      user_id: "u-all",
      email: "vip.kund@example.com",
      customer_name: "VIP Kund",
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
      unsubscribe_token: "tok-all",
      created_at: new Date(NOW_MS).toISOString(),
      updated_at: new Date(NOW_MS).toISOString(),
    });

    const seq = await marketing.runPostRegistrationEmailSequence({
      userId: "u-all",
      email: "vip.kund@example.com",
      name: "VIP Kund",
      sendWelcome: true,
      nowMs: NOW_MS,
    });
    assert.equal(seq.welcome.sent, true);

    const receivedOfferKeys = [seq.welcome.offerKey];
    const receivedTiers = [seq.welcome.discountPercent];

    // Send the remaining 15 created offers one by one via forced automation runs
    let currentMs = NOW_MS + 20 * 60 * 1000;
    for (let i = 0; i < 15; i++) {
      const res = await marketing.runSixteenMinuteCouponAutomation({
        force: true,
        nowMs: currentMs,
      });
      assert.equal(res.sentCount, 1);
      assert.equal(res.couponsCreated.length, 1);
      receivedOfferKeys.push(res.couponsCreated[0].offerKey);
      receivedTiers.push(res.couponsCreated[0].discountPercent);
      currentMs += 20 * 60 * 1000;
    }

    // All 16 official created offers were sent once each — ZERO duplicates!
    assert.equal(new Set(receivedOfferKeys).size, 16);
    assert.equal(new Set(receivedTiers).size, 16);
    assert.ok(receivedTiers.includes(100));

    // Next run: all created offers already sent -> MUST NOT repeat any coupon!
    const exhaustedRun = await marketing.runSixteenMinuteCouponAutomation({
      force: true,
      nowMs: currentMs,
    });
    assert.equal(exhaustedRun.sentCount, 0);
    assert.equal(exhaustedRun.skippedAllSentCount, 1);

    // Adding a brand-new active DB campaign coupon with explicit conditions -> sent ONCE with exact terms!
    campaignCouponsStore.push({
      id: "cpn-special-100",
      code: "EXKLUSIV100",
      discount_percent: 100,
      max_deduction_sek: 13,
      user_id: null,
      email: null,
      campaign_id: null,
      campaign_label: "EXKLUSIV 100 % KAMPANJ",
      source: "doxa_sync",
      expires_at: new Date(currentMs + 48 * 60 * 60 * 1000).toISOString(),
      valid_from: new Date(currentMs - 60 * 1000).toISOString(),
      max_uses: 500,
      used_count: 0,
      is_active: 1,
      external_source: "doxa",
      external_id: "doxa-vip-100",
      category_slug: "hem-kok",
      category_label: "Hem & Kök",
      restrict_to_category: 1,
      allowed_product_ids_json: null,
      image_url: null,
      offer_url: "/products?category=hem-kok",
      min_order_sek: 250,
      terms_text: "Gäller vid köp över 250 kr i Hem & Kök",
      visual_theme: "amber_aurora",
      synced_at: new Date(currentMs).toISOString(),
      created_at: new Date(currentMs).toISOString(),
      updated_at: new Date(currentMs).toISOString(),
    });

    const newOfferRun = await marketing.runSixteenMinuteCouponAutomation({
      force: true,
      nowMs: currentMs + 20 * 60 * 1000,
    });
    assert.equal(newOfferRun.sentCount, 1);
    assert.equal(newOfferRun.couponsCreated[0].code, "EXKLUSIV100");
    assert.equal(newOfferRun.couponsCreated[0].discountPercent, 100);
    const lastEmail = sentEmails[sentEmails.length - 1];
    assert.match(lastEmail.html, /EXKLUSIV100/);
    assert.match(lastEmail.html, /100 % RABATT/);
    assert.match(lastEmail.html, /Min\. ordervärde 250 kr/);
    assert.match(lastEmail.html, /Gäller kategori: Hem &amp; Kök/);
    assert.match(lastEmail.html, /Gäller vid köp över 250 kr i Hem &amp; Kök/);

    // Running again MUST NOT repeat EXKLUSIV100
    const repeatGuardRun = await marketing.runSixteenMinuteCouponAutomation({
      force: true,
      nowMs: currentMs + 40 * 60 * 1000,
    });
    assert.equal(repeatGuardRun.sentCount, 0);
    assert.equal(repeatGuardRun.skippedAllSentCount, 1);
  });

  it("selectNextOfferForCustomer enforces valid_from, expires_at, is_active, and max_uses conditions", () => {
    const expiredCoupon = {
      id: "cpn-exp",
      code: "OLD100",
      discount_percent: 100,
      max_deduction_sek: 13,
      user_id: null,
      email: null,
      campaign_id: null,
      campaign_label: "UTGÅNGEN",
      source: "doxa_sync",
      expires_at: new Date(NOW_MS - 1000).toISOString(),
      valid_from: null,
      max_uses: 100,
      used_count: 0,
      is_active: 1,
      external_source: "doxa",
      external_id: "exp-1",
      category_slug: null,
      category_label: null,
      restrict_to_category: 0,
      allowed_product_ids_json: null,
      image_url: null,
      offer_url: null,
      min_order_sek: 0,
      terms_text: null,
      visual_theme: null,
      synced_at: null,
      created_at: new Date(NOW_MS).toISOString(),
      updated_at: new Date(NOW_MS).toISOString(),
    };
    const futureCoupon = {
      ...expiredCoupon,
      id: "cpn-fut",
      code: "FUTURE100",
      external_id: "fut-1",
      valid_from: new Date(NOW_MS + 3600_000).toISOString(),
      expires_at: new Date(NOW_MS + 7200_000).toISOString(),
    };

    const chosen = couponOffers.selectNextOfferForCustomer({
      customerEmail: "kund@example.com",
      activeCampaignCoupons: [expiredCoupon, futureCoupon],
      dispatchedOfferKeys: new Set(),
      dispatchedCouponCodes: new Set(),
      nowMs: NOW_MS,
    });
    assert.equal(chosen.kind, "catalog_offer");
    assert.equal(chosen.offerKey, "offer-100");
    assert.equal(chosen.offer.percent, 100);
  });
});

describe("Post-confirmation Temu-style website offers flow", () => {
  it("builds public HTTPS confirmation URLs, shows valid non-repeated coupons with exact terms, and suppresses repeat popups after acknowledgement", async () => {
    const tokenRows = new Map();
    const impressionRows = [];
    const personalCoupons = [
      {
        id: "cpn-welc-100",
        code: "VALKOMMEN100-AB12C",
        discount_percent: 100,
        max_deduction_sek: 13,
        user_id: "u-confirm-1",
        email: "sara@example.com",
        campaign_id: "offer-100",
        campaign_label: "VIP TOPPKUPONG · 100 % RABATT",
        source: "welcome",
        expires_at: new Date(NOW_MS + 7 * 24 * 60 * 60 * 1000).toISOString(),
        valid_from: new Date(NOW_MS - 1000).toISOString(),
        max_uses: 1,
        used_count: 0,
        is_active: 1,
        external_source: null,
        external_id: null,
        category_slug: null,
        category_label: "Utvalda favoriter",
        restrict_to_category: 0,
        allowed_product_ids_json: null,
        image_url: null,
        offer_url: "/products?sale=true",
        min_order_sek: 200,
        terms_text: "Gäller 1 gång i kassan",
        visual_theme: "amber_aurora",
        synced_at: null,
        created_at: new Date(NOW_MS).toISOString(),
        updated_at: new Date(NOW_MS).toISOString(),
      },
      {
        // Utgången kupong får aldrig visas
        id: "cpn-expired-50",
        code: "OLD50-EXPIRED",
        discount_percent: 50,
        max_deduction_sek: 5,
        user_id: "u-confirm-1",
        email: "sara@example.com",
        campaign_id: "offer-50",
        campaign_label: "UTGÅNGEN 50 %",
        source: "welcome",
        expires_at: new Date(NOW_MS - 60_000).toISOString(),
        valid_from: null,
        max_uses: 1,
        used_count: 0,
        is_active: 1,
        external_source: null,
        external_id: null,
        category_slug: null,
        category_label: null,
        restrict_to_category: 0,
        allowed_product_ids_json: null,
        image_url: null,
        offer_url: "/products",
        min_order_sek: 0,
        terms_text: null,
        visual_theme: "coral_flash",
        synced_at: null,
        created_at: new Date(NOW_MS - 120_000).toISOString(),
        updated_at: new Date(NOW_MS - 120_000).toISOString(),
      },
    ];
    const recordedHistory = [];

    const mockDb = {
      execute: async (input) => {
        const sql = typeof input === "string" ? input : input.sql;
        const args = typeof input === "string" ? [] : input.args ?? [];
        const norm = sql.replace(/\s+/g, " ").trim();

        if (/^PRAGMA table_info/i.test(norm)) {
          return {
            rows: [
              { name: "valid_from" },
              { name: "external_source" },
              { name: "external_id" },
              { name: "category_slug" },
              { name: "category_label" },
              { name: "restrict_to_category" },
              { name: "allowed_product_ids_json" },
              { name: "image_url" },
              { name: "offer_url" },
              { name: "min_order_sek" },
              { name: "terms_text" },
              { name: "visual_theme" },
              { name: "synced_at" },
            ],
          };
        }

        if (/^INSERT INTO registration_confirmation_tokens/i.test(norm)) {
          const [token, user_id, email, customer_name, source, expires_at, created_at] =
            args;
          tokenRows.set(token, {
            token,
            user_id,
            email,
            customer_name,
            source,
            confirmed_at: null,
            offers_shown_at: null,
            expires_at,
            created_at,
          });
          return { rows: [], rowsAffected: 1 };
        }

        if (/^SELECT \* FROM registration_confirmation_tokens WHERE token = \?/i.test(norm)) {
          const row = tokenRows.get(args[0]);
          return { rows: row ? [{ ...row }] : [] };
        }

        if (/^UPDATE registration_confirmation_tokens SET confirmed_at = COALESCE/i.test(norm)) {
          const [confirmedAt, token] = args;
          const row = tokenRows.get(token);
          if (row && !row.confirmed_at) row.confirmed_at = confirmedAt;
          return { rows: [], rowsAffected: row ? 1 : 0 };
        }

        if (/^UPDATE registration_confirmation_tokens SET offers_shown_at = COALESCE/i.test(norm)) {
          const [shownAt, confirmedAt, token] = args;
          const row = tokenRows.get(token);
          if (row) {
            if (!row.offers_shown_at) row.offers_shown_at = shownAt;
            if (!row.confirmed_at) row.confirmed_at = confirmedAt;
          }
          return { rows: [], rowsAffected: row ? 1 : 0 };
        }

        if (/^SELECT offer_key, coupon_code FROM customer_offer_impressions/i.test(norm)) {
          const rows = impressionRows.filter(
            (r) => r.user_id === args[0] || r.email === args[1] || r.email === args[0]
          );
          return { rows };
        }

        if (/^INSERT OR IGNORE INTO customer_offer_impressions/i.test(norm)) {
          const [id, user_id, email, offer_key, coupon_code, discount_percent, shown_at] =
            args;
          const dup = impressionRows.some(
            (r) => r.email === email && r.offer_key === offer_key
          );
          if (!dup) {
            impressionRows.push({
              id,
              user_id,
              email,
              offer_key,
              coupon_code,
              discount_percent,
              shown_at,
            });
            return { rows: [], rowsAffected: 1 };
          }
          return { rows: [], rowsAffected: 0 };
        }

        if (/^SELECT \* FROM discount_coupons WHERE is_active = 1 AND \(user_id = \? OR lower\(email\) = \?\)/i.test(norm)) {
          const nowTs = Date.parse(String(args[2]));
          const rows = personalCoupons.filter(
            (c) =>
              c.is_active === 1 &&
              Date.parse(c.expires_at) > nowTs &&
              (!c.valid_from || Date.parse(c.valid_from) <= nowTs)
          );
          return { rows };
        }

        if (/^INSERT INTO email_product_history/i.test(norm)) {
          recordedHistory.push(args);
          return { rows: [], rowsAffected: 1 };
        }

        return { rows: [], rowsAffected: 0 };
      },
    };

    const sampleCatalog = [
      "Klänningar",
      "Skor",
      "Hem & Kök",
      "Elektronik",
      "Sport",
      "Smycken",
    ].map((catName, idx) => ({
      id: `prod-${idx + 1}`,
      name: `${catName} Favorit ${idx + 1}`,
      slug: `fav-${idx + 1}`,
      description: null,
      price: 299 + idx * 50,
      compare_price: null,
      stock: 10,
      is_active: 1,
      is_featured: 1,
      category_id: `cat-${idx + 1}`,
      parent_product_id: null,
      color: null,
      size: null,
      created_at: "2026-12-25T10:00:00.000Z",
      updated_at: "2026-12-25T10:00:00.000Z",
      images: [
        {
          id: `img-${idx + 1}`,
          product_id: `prod-${idx + 1}`,
          url: `https://cdn.example.com/prod-${idx + 1}.jpg`,
          alt: catName,
          sort_order: 0,
        },
      ],
      category: {
        id: `cat-${idx + 1}`,
        name: catName,
        slug: catName.toLowerCase().replace(/[^a-z]+/g, "-"),
        description: null,
        image: null,
        icon: null,
        is_active: 1,
        sort_order: 0,
        created_at: "",
      },
    }));

    const regConfirm = loadTsModule("lib/registrationConfirmation.ts", {
      "@/lib/db": { db: mockDb },
      "@/lib/catalog": { getProductsServer: async () => sampleCatalog },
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
    });

    const tokenRec = await regConfirm.createRegistrationConfirmationToken({
      userId: "u-confirm-1",
      email: "sara@example.com",
      name: "Sara Lind",
      source: "register",
      nowMs: NOW_MS,
    });
    const confirmUrl = regConfirm.buildRegistrationConfirmationUrl(
      "http://localhost:3000",
      tokenRec.token
    );
    assert.doesNotMatch(confirmUrl, /localhost|127\.0\.0\.1/);
    assert.match(
      confirmUrl,
      new RegExp(`/api/auth/confirm-registration\\?token=${tokenRec.token}`)
    );

    // 1. Första besöket efter klick på bekräftelselänken -> ska visa aktuella giltiga kuponger & produkter
    const firstBundle = await regConfirm.getPostConfirmationOffersBundle({
      token: tokenRec.token,
      nowMs: NOW_MS + 1000,
    });
    assert.equal(firstBundle.shouldShow, true);
    assert.equal(firstBundle.coupons.length, 3);
    assert.equal(firstBundle.coupons[0].code, "VALKOMMEN100-AB12C");
    assert.equal(firstBundle.coupons[0].discountPercent, 100);
    assert.equal(firstBundle.coupons[0].mode, "ready");
    assert.match(firstBundle.coupons[0].termsText, /Min\. ordervärde 200 kr/);
    // Utgången kupong får aldrig inkluderas
    assert.equal(
      firstBundle.coupons.some((c) => c.code === "OLD50-EXPIRED"),
      false
    );
    // Samtliga visade kuponger har unika offerKeys & unika rabattprocent
    assert.equal(new Set(firstBundle.coupons.map((c) => c.offerKey)).size, 3);
    assert.equal(firstBundle.products.length, 4);

    // 2. Bekräfta att modalen har visats -> sparar impressions och produkt-historik
    const ack = await regConfirm.acknowledgePostConfirmationOffersShown({
      token: tokenRec.token,
      shownOffers: firstBundle.coupons.map((c) => ({
        offerKey: c.offerKey,
        couponCode: c.code || null,
        discountPercent: c.discountPercent,
      })),
      shownProducts: firstBundle.products,
      nowMs: NOW_MS + 2000,
    });
    assert.equal(ack.acknowledged, true);
    assert.equal(impressionRows.length, 3);
    assert.equal(recordedHistory.length, 4);

    // 3. Omladdning eller nytt klick på samma bekräftelselänk -> ska INTE visa samma rabattkuponger igen
    const secondBundle = await regConfirm.getPostConfirmationOffersBundle({
      token: tokenRec.token,
      nowMs: NOW_MS + 5000,
    });
    assert.equal(secondBundle.shouldShow, false);
    assert.equal(secondBundle.reason, "already_shown");
    assert.equal(secondBundle.coupons.length, 0);

    // 4. Utgången token avvisas säkert
    const expiredCheck = await regConfirm.completeRegistrationConfirmation(
      tokenRec.token,
      NOW_MS + 30 * 24 * 60 * 60 * 1000
    );
    assert.equal(expiredCheck.valid, false);
    assert.equal(expiredCheck.expired, true);
  });

  it("still returns valid confirmation offers even if coupon creation or history lookup encounters a transient DB error", async () => {
    const tokenRows = new Map();
    const mockDb = {
      execute: async (input) => {
        const sql = typeof input === "string" ? input : input.sql;
        const args = typeof input === "string" ? [] : input.args ?? [];
        const norm = sql.replace(/\s+/g, " ").trim();

        if (/^PRAGMA table_info/i.test(norm)) {
          return {
            rows: [
              { name: "valid_from" },
              { name: "external_source" },
              { name: "external_id" },
              { name: "category_slug" },
              { name: "category_label" },
              { name: "restrict_to_category" },
              { name: "allowed_product_ids_json" },
              { name: "image_url" },
              { name: "offer_url" },
              { name: "min_order_sek" },
              { name: "terms_text" },
              { name: "visual_theme" },
              { name: "synced_at" },
            ],
          };
        }

        if (/^INSERT INTO registration_confirmation_tokens/i.test(norm)) {
          const [token, user_id, email, customer_name, source, expires_at, created_at] =
            args;
          tokenRows.set(token, {
            token,
            user_id,
            email,
            customer_name,
            source,
            confirmed_at: null,
            offers_shown_at: null,
            expires_at,
            created_at,
          });
          return { rows: [], rowsAffected: 1 };
        }

        if (/^SELECT \* FROM registration_confirmation_tokens WHERE token = \?/i.test(norm)) {
          const row = tokenRows.get(args[0]);
          return { rows: row ? [{ ...row }] : [] };
        }

        if (/^UPDATE registration_confirmation_tokens SET confirmed_at = COALESCE/i.test(norm)) {
          const [confirmedAt, token] = args;
          const row = tokenRows.get(token);
          if (row && !row.confirmed_at) row.confirmed_at = confirmedAt;
          return { rows: [], rowsAffected: row ? 1 : 0 };
        }

        if (/^INSERT INTO discount_coupons/i.test(norm)) {
          throw new Error("Simulated transient insert error");
        }

        if (/^SELECT .* FROM email_product_history/i.test(norm)) {
          throw new Error("Simulated transient history error");
        }

        return { rows: [], rowsAffected: 0 };
      },
    };

    const regConfirm = loadTsModule("lib/registrationConfirmation.ts", {
      "@/lib/db": { db: mockDb },
      "@/lib/catalog": { getProductsServer: async () => [] },
    });

    const tokenRec = await regConfirm.createRegistrationConfirmationToken({
      userId: "u-resilient-1",
      email: "resilient@example.com",
      name: "Erik Holm",
      source: "register",
      nowMs: NOW_MS,
    });

    const bundle = await regConfirm.getPostConfirmationOffersBundle({
      token: tokenRec.token,
      nowMs: NOW_MS + 1000,
    });

    assert.equal(bundle.shouldShow, true);
    assert.equal(bundle.coupons.length, 3);
    assert.equal(bundle.coupons[0].discountPercent, 100);
    assert.equal(bundle.coupons[0].mode, "unlockable");
  });

  it("verifies StrictMode-safe confirmation handoff, authentic SHEIN coupon popup design (no AI clutter), and 12h cron config", () => {
    const confirmRoute = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/api/auth/confirm-registration/route.ts"),
      "utf8"
    );
    assert.match(confirmRoute, /CONFIRMATION_HANDOFF_COOKIE/);
    assert.match(confirmRoute, /CONFIRMATION_READY_COOKIE/);
    assert.match(confirmRoute, /x-forwarded-host/);
    assert.match(confirmRoute, /x-forwarded-proto/);

    const offersApi = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/api/coupons/confirmation-offers/route.ts"),
      "utf8"
    );
    assert.match(offersApi, /CONFIRMATION_HANDOFF_COOKIE/);
    assert.match(offersApi, /CONFIRMATION_READY_COOKIE/);

    const modalSrc = fs.readFileSync(
      path.resolve(
        SRC_ROOT,
        "components/marketing/PostConfirmationOffersExperience.tsx"
      ),
      "utf8"
    );
    // StrictMode / Suspense-säker delad hämtning + cookie-signal + fördröjd visningsbekräftelse
    assert.match(modalSrc, /inFlightBundleRequests/);
    assert.match(modalSrc, /fetchConfirmationBundleOnce/);
    assert.match(modalSrc, /noweste_confirm_ready/);
    assert.match(modalSrc, /visibilityState/);

    // Autentisk SHEIN-design utan AI-glitterstjärnor, aurora-orbs eller konfetti
    assert.match(modalSrc, /SheinCouponTicket/);
    assert.match(modalSrc, /shein-coupon-modal-enter/);
    assert.match(modalSrc, /#FFEFE5/);
    assert.match(modalSrc, /#A63E00/);
    assert.doesNotMatch(modalSrc, /SparkleStarField|nw-aurora-orb|ActivationConfettiBurst|nw-flash-ribbon|nw-glow-coral|nw-glow-gold/);

    // Storefront automatisk SHEIN kupongpop-up & biljettkomponent
    const popupSrc = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/marketing/SheinCouponPopupSystem.tsx"),
      "utf8"
    );
    assert.match(popupSrc, /\/api\/coupons\/storefront-offers/);
    assert.match(popupSrc, /SheinCouponTicket/);
    assert.match(popupSrc, /max-w-\[375px\]/);
    assert.match(popupSrc, /#FFEFE5/);
    assert.match(popupSrc, /#A63E00/);
    assert.match(popupSrc, /#FF3351/);
    assert.doesNotMatch(popupSrc, /SparkleStarField|nw-aurora-orb|SpinToWinWheel|ScratchAndWinCard|Sparkles/);

    const ticketSrc = fs.readFileSync(
      path.resolve(SRC_ROOT, "components/marketing/SheinCouponTicket.tsx"),
      "utf8"
    );
    assert.match(ticketSrc, /#FFF5F2/);
    assert.match(ticketSrc, /#FED0C2/);
    assert.match(ticketSrc, /#F93A00/);
    assert.match(ticketSrc, /#FA4D61/);
    assert.match(ticketSrc, /#F5F5F5/);
    assert.doesNotMatch(ticketSrc, /maxDeductionSek\s*\}\s*kr/i);

    // Kupongbild i e-post utan AI-glitterstjärnor
    const imageRouteSrc = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/api/coupons/image/[code]/route.tsx"),
      "utf8"
    );
    assert.match(imageRouteSrc, /#FFF5F2/);
    assert.match(imageRouteSrc, /#FED0C2/);
    assert.match(imageRouteSrc, /#F93A00/);
    assert.doesNotMatch(imageRouteSrc, /M12 0L14\.6 9\.4/);

    // Mobil + dator responsivitet & aldrig exponera kr-avdrag eller kortlogotyper i UI
    assert.match(modalSrc, /max-h-\[92dvh\]/);
    assert.match(modalSrc, /grid-cols-2 sm:grid-cols-4/);
    assert.doesNotMatch(modalSrc, /maxDeductionSek\s*\}\s*kr/i);
    assert.doesNotMatch(modalSrc, /\b(?:Mastercard|Swish|Visa\s+kort|Visa\s+card)\b/i);

    // Cron-konfiguration kör 12-timmars kupongautomatisering
    const vercelCfg = fs.readFileSync(
      path.resolve(SRC_ROOT, "..", "vercel.json"),
      "utf8"
    );
    assert.match(vercelCfg, /coupon_12h/);

    const cssSrc = fs.readFileSync(
      path.resolve(SRC_ROOT, "app/globals.css"),
      "utf8"
    );
    assert.match(cssSrc, /@keyframes shein-coupon-modal-in/);
    const reducedSection = cssSrc.slice(
      cssSrc.indexOf("prefers-reduced-motion: reduce")
    );
    assert.match(reducedSection, /\.shein-coupon-modal-enter/);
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
