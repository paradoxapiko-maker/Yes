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

const recs = loadTsModule("lib/emailRecommendations.ts", commonMocks);
const templates = loadTsModule("lib/emailTemplates.ts", commonMocks);

const NOW_MS = Date.parse("2026-12-28T12:00:00.000Z");

function makeProduct(overrides = {}) {
  const id = overrides.id ?? "p-1";
  return {
    id,
    name: overrides.name ?? `Produkt ${id}`,
    slug: overrides.slug ?? `produkt-${id}`,
    description: null,
    price: overrides.price ?? 499,
    compare_price: overrides.compare_price ?? null,
    stock: overrides.stock ?? 10,
    is_active: overrides.is_active ?? 1,
    is_featured: overrides.is_featured ?? 0,
    category_id: overrides.category_id ?? "cat-1",
    parent_product_id: null,
    color: null,
    size: null,
    created_at: overrides.created_at ?? "2026-12-20T10:00:00.000Z",
    updated_at: overrides.updated_at ?? "2026-12-20T10:00:00.000Z",
    images: overrides.images ?? [
      {
        id: `${id}-img`,
        product_id: id,
        url: `https://cdn.example.com/${id}.jpg`,
        alt: id,
        sort_order: 0,
      },
    ],
    category: overrides.category ?? {
      id: "cat-1",
      name: overrides.categoryName ?? "Klänningar",
      slug: "klanningar",
      description: null,
      image: null,
      icon: null,
      is_active: 1,
      sort_order: 0,
      created_at: "",
    },
  };
}

function makeMixedCatalog({ withDiscounts = false } = {}) {
  const categories = [
    "Klänningar",
    "Skor",
    "Väskor & bagage",
    "Elektronik",
    "Smycken & klockor",
    "Skönhet & hälsa",
    "Ytterkläder",
    "Stickat",
  ];
  return categories.map((catName, idx) =>
    makeProduct({
      id: `item-${idx + 1}`,
      slug: `item-${idx + 1}`,
      name: `${catName} Modell ${idx + 1}`,
      categoryName: catName,
      price: 300 + idx * 50,
      compare_price: withDiscounts && idx < 4 ? 500 + idx * 100 : null,
      is_featured: idx % 2 === 0 ? 1 : 0,
      created_at: `2026-12-${String(27 - idx).padStart(2, "0")}T10:00:00.000Z`,
    })
  );
}

describe("getVerifiedDiscountInfo", () => {
  it("accepts real active discounted products", () => {
    const info = recs.getVerifiedDiscountInfo(
      makeProduct({ price: 399, compare_price: 599, stock: 5, is_active: 1 })
    );
    assert.deepEqual(info, { isDiscounted: true, discountPercent: 33 });
  });

  it("rejects compare_price <= price, null, zero price, out-of-stock, inactive, hidden slugs, and <1% rounding", () => {
    assert.equal(
      recs.getVerifiedDiscountInfo(makeProduct({ price: 499, compare_price: 499 }))
        .isDiscounted,
      false
    );
    assert.equal(
      recs.getVerifiedDiscountInfo(makeProduct({ price: 599, compare_price: 499 }))
        .isDiscounted,
      false
    );
    assert.equal(
      recs.getVerifiedDiscountInfo(makeProduct({ price: 499, compare_price: null }))
        .isDiscounted,
      false
    );
    assert.equal(
      recs.getVerifiedDiscountInfo(makeProduct({ price: 0, compare_price: 499 }))
        .isDiscounted,
      false
    );
    assert.equal(
      recs.getVerifiedDiscountInfo(
        makeProduct({ price: 300, compare_price: 500, stock: 0 })
      ).isDiscounted,
      false
    );
    assert.equal(
      recs.getVerifiedDiscountInfo(
        makeProduct({ price: 300, compare_price: 500, is_active: 0 })
      ).isDiscounted,
      false
    );
    assert.equal(
      recs.getVerifiedDiscountInfo(
        makeProduct({
          slug: "smart-watch-elite",
          price: 2499,
          compare_price: 3299,
        })
      ).isDiscounted,
      false
    );
    // 399 vs 400 -> 0.25% -> rounds to 0%, must not display "-0%"
    assert.equal(
      recs.getVerifiedDiscountInfo(makeProduct({ price: 399, compare_price: 400 }))
        .isDiscounted,
      false
    );
  });
});

describe("isEligibleEmailProduct", () => {
  it("filters out hidden test products, inactive, zero stock, and zero price", () => {
    assert.equal(recs.isEligibleEmailProduct(makeProduct()), true);
    assert.equal(
      recs.isEligibleEmailProduct(makeProduct({ slug: "testprodukt-1kr" })),
      false
    );
    assert.equal(recs.isEligibleEmailProduct(makeProduct({ stock: 0 })), false);
    assert.equal(recs.isEligibleEmailProduct(makeProduct({ price: 0 })), false);
    assert.equal(
      recs.isEligibleEmailProduct(makeProduct({ is_active: 0 })),
      false
    );
  });
});

describe("selectEmailRecommendations", () => {
  it("falls back to regular recommendations when promotions is requested with zero real discounts", () => {
    const result = recs.selectEmailRecommendations({
      requestedType: "promotions",
      catalog: makeMixedCatalog({ withDiscounts: false }),
      desiredCount: 4,
      nowMs: NOW_MS,
    });

    assert.equal(result.resolvedTheme, "recommendations");
    assert.equal(result.showDiscounts, false);
    assert.equal(result.discountFallback, true);
    assert.equal(result.fallbackReason, "no_active_discounts");
    assert.equal(result.verifiedDiscountCount, 0);
    assert.equal(result.products.length, 4);
    assert.ok(result.products.every((p) => !p.isDiscounted && p.compare_price === null));
  });

  it("shows only verified discounted products when promotions is requested and real discounts exist", () => {
    const result = recs.selectEmailRecommendations({
      requestedType: "promotions",
      catalog: makeMixedCatalog({ withDiscounts: true }),
      desiredCount: 6,
      nowMs: NOW_MS,
    });

    assert.equal(result.resolvedTheme, "discounts");
    assert.equal(result.showDiscounts, true);
    assert.equal(result.discountFallback, false);
    assert.equal(result.verifiedDiscountCount, 4);
    assert.equal(result.products.length, 4);
    assert.ok(result.products.every((p) => p.isDiscounted && p.discountPercent >= 1));
    assert.ok(result.maxDiscountPercent >= 40);
  });

  it("skips discounts in auto rotation when cooldown is active", () => {
    const catalog = makeMixedCatalog({ withDiscounts: true });
    const recentDiscountHistory = {
      recentThemes: ["popular"],
      recentLayoutVariants: ["grid_2col"],
      recentCopyVariants: ["pop_bestsellers"],
      recentProductIds: new Set(),
      recentProductSlugs: new Set(),
      recentPromoCodes: new Set(["SPRING20"]),
      lastDiscountSentAt: new Date(NOW_MS - 2 * 24 * 60 * 60 * 1000).toISOString(),
      sendsSinceLastDiscount: 1,
    };

    const result = recs.selectEmailRecommendations({
      requestedType: "auto",
      catalog,
      history: recentDiscountHistory,
      promoCode: "SPRING20",
      desiredCount: 4,
      nowMs: NOW_MS,
    });

    assert.notEqual(result.resolvedTheme, "discounts");
    assert.equal(result.showDiscounts, false);
    assert.equal(result.promoCodeToShow, null);
    assert.notEqual(result.layoutVariant, "grid_2col");
  });

  it("rotates to discounts in auto mode only after gap and cooldown have passed and real discounts exist", () => {
    const catalog = makeMixedCatalog({ withDiscounts: true });
    const readyHistory = {
      recentThemes: ["popular", "new_arrivals", "recommendations"],
      recentLayoutVariants: ["lookbook_split"],
      recentCopyVariants: ["pop_bestsellers"],
      recentProductIds: new Set(),
      recentProductSlugs: new Set(),
      recentPromoCodes: new Set(),
      lastDiscountSentAt: new Date(NOW_MS - 10 * 24 * 60 * 60 * 1000).toISOString(),
      sendsSinceLastDiscount: 3,
    };

    const result = recs.selectEmailRecommendations({
      requestedType: "auto",
      catalog,
      history: readyHistory,
      desiredCount: 4,
      nowMs: NOW_MS,
    });

    assert.equal(result.resolvedTheme, "discounts");
    assert.equal(result.showDiscounts, true);
    assert.equal(result.discountFallback, false);
    assert.notEqual(result.layoutVariant, "lookbook_split");
  });

  it("avoids repeating recently sent products when fresh candidates exist", () => {
    const catalog = makeMixedCatalog({ withDiscounts: false });
    const history = {
      recentThemes: ["recommendations"],
      recentLayoutVariants: [],
      recentCopyVariants: [],
      recentProductIds: new Set(["item-1", "item-2", "item-3", "item-4"]),
      recentProductSlugs: new Set(["item-1", "item-2", "item-3", "item-4"]),
      recentPromoCodes: new Set(),
      lastDiscountSentAt: null,
      sendsSinceLastDiscount: Number.POSITIVE_INFINITY,
    };

    const result = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      history,
      desiredCount: 4,
      nowMs: NOW_MS,
    });

    const returnedIds = result.products.map((p) => p.id);
    assert.equal(returnedIds.length, 4);
    for (const oldId of ["item-1", "item-2", "item-3", "item-4"]) {
      assert.equal(returnedIds.includes(oldId), false);
    }
  });

  it("ranks popular products using real order_items counts", () => {
    const catalog = makeMixedCatalog({ withDiscounts: false });
    const popularCounts = new Map([["item-8", 42]]);

    const result = recs.selectEmailRecommendations({
      requestedType: "popular",
      catalog,
      popularCounts,
      desiredCount: 4,
      nowMs: NOW_MS,
    });

    assert.equal(result.resolvedTheme, "popular");
    assert.ok(result.products.some((p) => p.id === "item-8"));
  });

  it("keeps product categories diversified within a single email", () => {
    const catalog = [
      makeProduct({ id: "bag-1", categoryName: "Väskor & bagage" }),
      makeProduct({ id: "bag-2", categoryName: "Väskor & bagage" }),
      makeProduct({ id: "bag-3", categoryName: "Väskor & bagage" }),
      makeProduct({ id: "shoe-1", categoryName: "Skor" }),
      makeProduct({ id: "dress-1", categoryName: "Klänningar" }),
      makeProduct({ id: "elec-1", categoryName: "Elektronik" }),
    ];

    const result = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      desiredCount: 4,
      nowMs: NOW_MS,
    });

    const distinctCategories = new Set(
      result.products.map((p) => p.categoryName)
    );
    assert.equal(distinctCategories.size, 4);
  });
  it("excludes purchased product IDs in post_purchase recommendations", () => {
    const catalog = makeMixedCatalog({ withDiscounts: false });
    const result = recs.selectEmailRecommendations({
      requestedType: "post_purchase",
      catalog,
      excludeProductIds: new Set(["item-1", "item-2"]),
      desiredCount: 4,
      nowMs: NOW_MS,
    });

    assert.equal(result.resolvedTheme, "recommendations");
    assert.equal(result.showDiscounts, false);
    assert.equal(result.products.length, 4);
    assert.equal(
      result.products.some((p) => p.id === "item-1" || p.id === "item-2"),
      false
    );
  });

  it("varies product recommendations across consecutive dispatches and avoids repeating the previous batch even when all products were seen", () => {
    const catalog = makeMixedCatalog({ withDiscounts: false }); // 8 distinct products
    const popularCounts = new Map([
      ["item-1", 100],
      ["item-2", 90],
      ["item-3", 80],
      ["item-4", 70],
      ["item-5", 60],
      ["item-6", 50],
      ["item-7", 40],
      ["item-8", 30],
    ]);

    // Dispatch 1 (empty history)
    const send1 = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      popularCounts,
      desiredCount: 4,
      preferVariationIndex: 0,
      nowMs: NOW_MS,
    });
    const ids1 = send1.products.map((p) => p.id);
    assert.equal(ids1.length, 4);

    // Dispatch 2 with Dispatch 1 recorded in history -> picks completely fresh products
    const t1 = NOW_MS - 60_000;
    const historyAfter1 = {
      recentThemes: ["recommendations"],
      recentLayoutVariants: [send1.layoutVariant],
      recentCopyVariants: [send1.copyVariant.key],
      recentProductIds: new Set(ids1),
      recentProductSlugs: new Set(send1.products.map((p) => p.slug)),
      recentPromoCodes: new Set(),
      lastDiscountSentAt: null,
      sendsSinceLastDiscount: Number.POSITIVE_INFINITY,
      productLastSentAt: new Map(ids1.map((id) => [id, t1])),
      lastDispatchProductIds: new Set(ids1),
    };

    const send2 = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      popularCounts,
      history: historyAfter1,
      desiredCount: 4,
      preferVariationIndex: 1,
      nowMs: NOW_MS,
    });
    const ids2 = send2.products.map((p) => p.id);
    assert.equal(ids2.length, 4);
    for (const id of ids1) {
      assert.equal(ids2.includes(id), false, `Expected send2 to vary away from ${id}`);
    }

    // Dispatch 3 when ALL 8 products have been seen -> must NOT repeat send2's batch!
    const t2 = NOW_MS - 10_000;
    const allLastSent = new Map([
      ...ids1.map((id) => [id, t1]),
      ...ids2.map((id) => [id, t2]),
    ]);
    const historyAfter2 = {
      recentThemes: ["recommendations", "recommendations"],
      recentLayoutVariants: [send2.layoutVariant],
      recentCopyVariants: [send2.copyVariant.key],
      recentProductIds: new Set([...ids1, ...ids2]),
      recentProductSlugs: new Set([
        ...send1.products.map((p) => p.slug),
        ...send2.products.map((p) => p.slug),
      ]),
      recentPromoCodes: new Set(),
      lastDiscountSentAt: null,
      sendsSinceLastDiscount: Number.POSITIVE_INFINITY,
      productLastSentAt: allLastSent,
      lastDispatchProductIds: new Set(ids2),
    };

    const send3 = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      popularCounts,
      history: historyAfter2,
      desiredCount: 4,
      preferVariationIndex: 2,
      nowMs: NOW_MS,
    });
    const ids3 = send3.products.map((p) => p.id);
    assert.equal(ids3.length, 4);
    for (const id of ids2) {
      assert.equal(
        ids3.includes(id),
        false,
        `Expected send3 to prioritize least-recently-sent products instead of repeating send2 (${id})`
      );
    }

    // Varying preferVariationIndex without history also rotates selected products
    const varA = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      popularCounts,
      desiredCount: 4,
      preferVariationIndex: 0,
      nowMs: NOW_MS,
    });
    const varB = recs.selectEmailRecommendations({
      requestedType: "recommendations",
      catalog,
      popularCounts,
      desiredCount: 4,
      preferVariationIndex: 1,
      nowMs: NOW_MS,
    });
    assert.notDeepEqual(
      varA.products.map((p) => p.id),
      varB.products.map((p) => p.id)
    );
  });
});

describe("renderAutomatedEmail", () => {
  const sampleCards = [
    {
      name: "Test <Klänning>",
      slug: "test-klanning",
      price: 399,
      compare_price: 599,
      imageUrl: "https://cdn.example.com/dress.jpg",
      categoryName: "Klänningar",
      isDiscounted: true,
      discountPercent: 33,
      badgeLabel: "-33%",
    },
    {
      name: "Skor Classic",
      slug: "skor-classic",
      price: 699,
      compare_price: null,
      imageUrl: "https://cdn.example.com/shoe.jpg",
      categoryName: "Skor",
      isDiscounted: false,
      discountPercent: null,
      badgeLabel: null,
    },
  ];

  it("renders discount pricing only when showDiscounts is true and escapes HTML", () => {
    const withDiscount = templates.renderAutomatedEmail({
      type: "promotions",
      contentTheme: "discounts",
      layoutVariant: "featured_hero",
      showDiscounts: true,
      customerName: "Anna",
      customerEmail: "anna@example.com",
      unsubscribeUrl: "https://noweste.com/unsub",
      appUrl: "https://noweste.com",
      products: sampleCards,
    });

    assert.match(withDiscount.html, /399 kr/);
    assert.match(withDiscount.html, /599 kr/);
    assert.match(withDiscount.html, /-33%/);
    assert.match(withDiscount.html, /Test &lt;Klänning&gt;/);
    assert.match(withDiscount.html, /Se produkten/);
    assert.match(withDiscount.text, /ord\. 599 kr, -33%/);

    const withoutDiscount = templates.renderAutomatedEmail({
      type: "recommendations",
      contentTheme: "recommendations",
      layoutVariant: "lookbook_split",
      showDiscounts: false,
      customerName: "Anna",
      customerEmail: "anna@example.com",
      unsubscribeUrl: "https://noweste.com/unsub",
      appUrl: "https://noweste.com",
      products: sampleCards,
    });

    assert.match(withoutDiscount.html, /399 kr/);
    assert.doesNotMatch(withoutDiscount.html, /599 kr/);
    assert.doesNotMatch(withoutDiscount.html, /-33%/);
    assert.match(withoutDiscount.html, /Upptäck/);
    assert.doesNotMatch(withoutDiscount.text, /ord\./);
  });

  it("never exposes discount badges in productsToEmailCards when showDiscounts is false", () => {
    const prod = makeProduct({ price: 300, compare_price: 500 });
    const hidden = templates.productsToEmailCards([prod], 4, false);
    assert.equal(hidden[0].isDiscounted, false);
    assert.equal(hidden[0].compare_price, null);
    assert.equal(hidden[0].discountPercent, null);

    const shown = templates.productsToEmailCards([prod], 4, true);
    assert.equal(shown[0].isDiscounted, true);
    assert.equal(shown[0].compare_price, 500);
    assert.equal(shown[0].discountPercent, 40);
  });

  it("renders post_purchase recommendation email with order reference and unsubscribe link", () => {
    const email = templates.renderAutomatedEmail({
      type: "post_purchase",
      contentTheme: "recommendations",
      layoutVariant: "grid_2col",
      showDiscounts: false,
      orderNumber: "SN-TEST-1234",
      customerName: "Erik",
      customerEmail: "erik@example.com",
      unsubscribeUrl: "https://noweste.com/api/email/unsubscribe?token=abc",
      appUrl: "https://noweste.com",
      products: sampleCards,
    });

    assert.match(email.subject, /SN-TEST-1234/);
    assert.match(email.html, /UTVALT EFTER DITT KÖP/);
    assert.match(email.html, /SN-TEST-1234/);
    assert.match(email.html, /Avregistrera dig här/);
    assert.doesNotMatch(email.html, /-33%/);
  });
});
