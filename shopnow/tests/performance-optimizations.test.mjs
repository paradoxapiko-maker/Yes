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

describe("CDN image loader optimization", () => {
  const { optimizeCdnImageUrl, default: cdnImageLoader } =
    loadTsModule("lib/imageLoader");

  it("rewrites Aliyun OSS URLs with responsive WebP resize parameters", () => {
    const src =
      "https://shopifyfile.oss-us-west-1.aliyuncs.com/attached/pingtai/202608/ABC.jpg";
    const result = optimizeCdnImageUrl(src, 384, 78);
    assert.equal(
      result,
      `${src}?x-oss-process=image/resize,w_384,m_lfit/format,webp/quality,q_78`
    );
  });

  it("does not double-append x-oss-process and skips SVG/GIF", () => {
    const already =
      "https://shopifyfile.oss-us-west-1.aliyuncs.com/img.jpg?x-oss-process=image/resize,w_200";
    assert.equal(optimizeCdnImageUrl(already, 640, 80), already);

    const svg = "https://shopifyfile.oss-us-west-1.aliyuncs.com/logo.svg";
    assert.equal(optimizeCdnImageUrl(svg, 200, 80), svg);
  });

  it("rewrites Amazon CDN URLs to responsive WebP format", () => {
    const src = "https://m.media-amazon.com/images/I/71TX0TdrBdL.jpg";
    const result = cdnImageLoader({ src, width: 480, quality: 75 });
    assert.equal(
      result,
      "https://m.media-amazon.com/images/I/71TX0TdrBdL._AC_UL480_FMwebp_QL75_.jpg"
    );
  });

  it("upgrades http:// AliCDN URLs to https:// and preserves local assets", () => {
    assert.equal(
      optimizeCdnImageUrl("http://ae01.alicdn.com/kf/test.jpg", 300),
      "https://ae01.alicdn.com/kf/test.jpg"
    );
    assert.equal(optimizeCdnImageUrl("/noweste-logo.png", 200), "/noweste-logo.png");
    assert.equal(
      optimizeCdnImageUrl("https://picsum.photos/seed/a/400/400", 300),
      "https://picsum.photos/seed/a/400/400"
    );
  });
});

describe("Catalog single-batch Turso loading and search filtering", () => {
  it("fetches categories, products, and images in a single db.batch call and filters searchQuery", async () => {
    delete globalThis.__tursoSnapshotCache;
    delete globalThis.__tursoSnapshotInFlight;
    delete globalThis.__productsApiCache;
    delete globalThis.__productsApiInFlight;

    let batchCalls = 0;
    const mockDb = {
      batch: async (queries, mode) => {
        batchCalls += 1;
        assert.equal(mode, "read");
        assert.equal(queries.length, 3);
        return [
          {
            rows: [
              {
                id: "cat-1",
                name: "Kläder",
                slug: "klader",
                description: null,
                image: null,
                icon: null,
                is_active: 1,
                sort_order: 1,
                created_at: "2026-01-01T00:00:00Z",
              },
            ],
          },
          {
            rows: [
              {
                id: "p-1",
                sku: "SKU-1",
                name: "Sommarklänning Blå",
                slug: "sommarklanning-bla",
                description: "Luftig klänning",
                price: 299,
                compare_price: 399,
                stock: 10,
                is_active: 1,
                is_featured: 1,
                category_id: "cat-1",
                parent_product_id: null,
                color: "Blå",
                size: "M",
                created_at: "2026-01-02T00:00:00Z",
                updated_at: "2026-01-02T00:00:00Z",
                cat_id: "cat-1",
                cat_name: "Kläder",
                cat_slug: "klader",
              },
              {
                id: "p-2",
                sku: "SKU-2",
                name: "Löparskor Pro",
                slug: "loparskor-pro",
                description: "Lätta skor",
                price: 799,
                compare_price: null,
                stock: 5,
                is_active: 1,
                is_featured: 0,
                category_id: "cat-1",
                parent_product_id: null,
                color: "Svart",
                size: "42",
                created_at: "2026-01-03T00:00:00Z",
                updated_at: "2026-01-03T00:00:00Z",
                cat_id: "cat-1",
                cat_name: "Kläder",
                cat_slug: "klader",
              },
            ],
          },
          {
            rows: [
              {
                id: "img-1",
                product_id: "p-1",
                url: "https://example.com/dress.jpg",
                alt: "Klänning",
                sort_order: 0,
              },
            ],
          },
        ];
      },
    };

    const catalog = loadTsModule("lib/catalog", {
      "next/cache": { unstable_cache: (fn) => fn },
      "@/lib/db": { db: mockDb },
      "@/lib/doxa": {
        getDoxaProducts: async () => [],
        getDoxaProductBySlug: async () => null,
      },
    });

    const [categories, matches, detail] = await Promise.all([
      catalog.getCategoriesServer(),
      catalog.getProductsServer({ searchQuery: "klänning" }),
      catalog.getProductBySlugServer("sommarklanning-bla"),
    ]);

    assert.equal(batchCalls, 1, "Turso should only be queried once in a single batch");
    assert.equal(categories.length, 1);
    assert.equal(matches.length, 1);
    assert.equal(matches[0].slug, "sommarklanning-bla");
    assert.equal(detail?.id, "p-1");
  });
});

describe("Storefront performance regressions", () => {
  it("keeps mega-menu thumbnail loading gated on megaOpen", () => {
    const headerSrc = fs.readFileSync(
      path.join(SRC_ROOT, "components", "layout", "DesktopSheinHeader.tsx"),
      "utf8"
    );
    assert.match(headerSrc, /if\s*\(\s*!megaOpen\s*\)\s*return;/);
  });

  it("uses ISR revalidate instead of force-dynamic on primary storefront pages", () => {
    for (const rel of [
      "app/page.tsx",
      "app/(shop)/products/page.tsx",
      "app/(shop)/products/[slug]/page.tsx",
      "app/(shop)/category/[slug]/page.tsx",
      "app/(shop)/kategorier/page.tsx",
      "app/categories/page.tsx",
      "app/menu/page.tsx",
    ]) {
      const src = fs.readFileSync(path.join(SRC_ROOT, rel), "utf8");
      assert.doesNotMatch(src, /dynamic\s*=\s*["']force-dynamic["']/, `${rel} should not force-dynamic`);
      assert.match(src, /export\s+const\s+revalidate\s*=\s*\d+/, `${rel} should export revalidate`);
    }
  });

  it("batches review and review_images queries in GET /api/reviews without N+1 loops", () => {
    const reviewsApiSrc = fs.readFileSync(
      path.join(SRC_ROOT, "app", "api", "reviews", "route.ts"),
      "utf8"
    );
    const getHandlerSrc = reviewsApiSrc.split("export async function POST")[0];
    assert.match(getHandlerSrc, /db\.batch\(/);
    assert.doesNotMatch(getHandlerSrc, /db\.execute\(/);
    assert.match(getHandlerSrc, /Cache-Control/);
  });

  it("avoids blocking writes and caches anonymous responses in /api/coupons/storefront-offers", () => {
    const offersApiSrc = fs.readFileSync(
      path.join(SRC_ROOT, "app", "api", "coupons", "storefront-offers", "route.ts"),
      "utf8"
    );
    assert.match(offersApiSrc, /__nowesteAnonStorefrontOffers/);
    assert.match(offersApiSrc, /after\(async\s*\(\)\s*=>[\s\S]*?deactivateExpiredCoupons/);
    assert.match(offersApiSrc, /public,\s*max-age=30,\s*s-maxage=60/);
  });

  it("caches Doxa product detail queries via unstable_cache and indexes catalog search with WeakMap", () => {
    const doxaSrc = fs.readFileSync(path.join(SRC_ROOT, "lib", "doxa.ts"), "utf8");
    assert.match(doxaSrc, /getCachedDoxaProductBySlug\s*=\s*unstable_cache/);

    const catalogSrc = fs.readFileSync(path.join(SRC_ROOT, "lib", "catalog.ts"), "utf8");
    assert.match(catalogSrc, /productSearchTextCache\s*=\s*new\s+WeakMap/);
    assert.match(catalogSrc, /MAX_PRODUCTS_CACHE_ENTRIES/);
  });

  it("prevents product grid RSC prefetch storms with prefetch={false} and intent-based prefetchRouteOnce", () => {
    for (const rel of [
      "components/product/ProductCard.tsx",
      "components/product/FeaturedProductCard.tsx",
      "components/category/CategoryPageClient.tsx",
    ]) {
      const src = fs.readFileSync(path.join(SRC_ROOT, rel), "utf8");
      assert.match(src, /prefetch=\{false\}/, `${rel} should set prefetch={false} on product links`);
      assert.match(src, /prefetchRouteOnce\(/, `${rel} should prefetch on hover/touch intent`);
    }
  });

  it("lazy-loads MobileCategoryDrawer and gates anonymous activity tracking on shared client auth cache", () => {
    const navbarSrc = fs.readFileSync(
      path.join(SRC_ROOT, "components", "layout", "Navbar.tsx"),
      "utf8"
    );
    assert.match(navbarSrc, /dynamic\(\s*\(\)\s*=>\s*import\(["']\.\/MobileCategoryDrawer["']\)/);
    assert.match(navbarSrc, /getClientAuthStatus/);

    const trackerSrc = fs.readFileSync(
      path.join(SRC_ROOT, "components", "marketing", "CustomerActivityTracker.tsx"),
      "utf8"
    );
    assert.match(trackerSrc, /getClientAuthStatus/);
    assert.match(trackerSrc, /!isAuthenticated/);
  });

  it("gates Hero carousel timers on active viewport and caches stable locale formatter closures", () => {
    const heroSrc = fs.readFileSync(
      path.join(SRC_ROOT, "components", "home", "Hero.tsx"),
      "utf8"
    );
    assert.match(heroSrc, /matchMedia\(["']\(min-width:\s*768px\)["']\)/);
    assert.match(heroSrc, /isActiveViewport/);

    const localeSrc = fs.readFileSync(
      path.join(SRC_ROOT, "store", "localeStore.ts"),
      "utf8"
    );
    assert.match(localeSrc, /localeHelpersCache\s*=\s*new\s+Map/);
  });

  it("optimizes Radix package imports and static asset caching in next.config.ts", () => {
    const nextConfigSrc = fs.readFileSync(
      path.resolve(SRC_ROOT, "..", "next.config.ts"),
      "utf8"
    );
    assert.match(nextConfigSrc, /@radix-ui\/react-dialog/);
    assert.match(nextConfigSrc, /async\s+headers\s*\(/);
  });
});
