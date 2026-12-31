import type { CSSProperties } from "react";
import type { Category, Product } from "@/types";
import {
  CIRCLE_CATEGORIES,
  matchesCircleCategoryProduct,
} from "@/lib/circleCategories";
import { shuffleArray } from "@/lib/productVariation";

/*
 * Delad bricklogik och SHEIN-cirkelstil för kategoricirklar.
 * Används av sektionen under hero-sektionen på startsidan, /categories,
 * /kategorier och /menu så att utseende, bildvisning och funktion är
 * konsekventa på både mobil och dator.
 */

export const CATEGORY_TILE_COUNT = 24;

/* Exakt SHEIN.se-form (roterad organisk cirkel/squircle med #F0EEEC bakgrund) */
export const SHEIN_CIRCLE_SHAPE_STYLE: CSSProperties = {
  borderRadius: "50% 80% 50% 80% / 80% 50% 80% 50%",
  transform: "rotate(-16deg)",
  backgroundColor: "#F0EEEC",
};

export const SHEIN_CIRCLE_COUNTER_ROTATE: CSSProperties = {
  transform: "rotate(16deg)",
};

/* Underkategoribrickor per huvudkategori — länkar till kategorins produktsida */
export const SUBCATEGORY_LABELS: Record<string, string[]> = {
  elektronik: ["Hörlurar", "Smartklockor", "Gadgets"],
  klader: ["Skor", "Klänningar", "Sneakers"],
  "hem-kok": ["Kök", "Kaffe", "Inredning"],
  sport: ["Löparskor", "Träning", "Sportskor"],
};

/* Universella destinationer som fyller upp raden exakt till 16 cirklar */
export const DESTINATION_TILES: Array<{ name: string; href: string }> = [
  { name: "Nyheter", href: "/products?sort=new" },
  { name: "Toppsäljare", href: "/products?featured=true" },
  { name: "Rea", href: "/products?sale=true" },
  { name: "Visa alla", href: "/categories" },
];

export type CategoryTileKind = "main" | "sub" | "destination";

export interface CategoryTile {
  key: string;
  name: string;
  href: string;
  image: string | null;
  icon: string | null;
  kind: CategoryTileKind;
}

export function getSubcategoryLabels(slug: string): string[] {
  return SUBCATEGORY_LABELS[slug] ?? ["Nyheter", "Toppsäljare", "Rea"];
}

function isRealProductImage(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) && !trimmed.includes("picsum.photos");
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Picks a real product image for a category/subcategory circle tile, preferring
 * products whose category or name matches the given hints and varying images
 * across tiles so no adjacent circles show duplicate placeholder photos.
 */
export function pickProductImageForTile(
  products: Product[],
  hints: string[],
  slotIndex: number,
  fallbackUrl: string | null = null
): string | null {
  const realProducts = products.filter((p) =>
    p.images?.some((img) => isRealProductImage(img.url))
  );

  if (realProducts.length === 0) {
    return fallbackUrl;
  }

  const normalizedHints = hints
    .map(normalizeText)
    .filter((h) => h.length > 1);

  const matching = realProducts.filter((p) => {
    const haystack = normalizeText(
      `${p.category?.name ?? ""} ${p.category?.slug ?? ""} ${p.name}`
    );
    return normalizedHints.some((hint) => haystack.includes(hint));
  });

  const pool = matching.length > 0 ? matching : realProducts;
  const chosenProduct = pool[slotIndex % pool.length];
  const validImages = (chosenProduct.images ?? [])
    .map((img) => img.url)
    .filter(isRealProductImage);

  if (validImages.length === 0) {
    return fallbackUrl;
  }

  // Rotate across product's own images when the same product serves multiple slots
  const imageRotation = Math.floor(slotIndex / pool.length);
  return validImages[imageRotation % validImages.length];
}

/*
 * Bygger exakt 16 cirkelbrickor: först huvudkategorierna med sina
 * rätta namn (Elektronik, Kläder, Hem & Kök, Sport) i egen enhetlig rad,
 * därefter underkategoribrickor per huvudkategori och universella
 * destinationer som kompletterar raden. Alla brickor länkar till sidor
 * med produkter och visar riktiga produktbilder från databasen.
 */
export function buildCategoryTiles(
  categories: Category[],
  products: Product[] = []
): CategoryTile[] {
  const mainTiles: CategoryTile[] = categories.map((category, idx) => ({
    key: category.id,
    name: category.name,
    href: `/category/${category.slug}`,
    image: pickProductImageForTile(
      products,
      [category.name, category.slug],
      idx,
      category.image
    ),
    icon: category.icon,
    kind: "main",
  }));

  return [
    ...mainTiles,
    ...buildSubcategoryTiles(categories, products),
    ...buildDestinationTiles(products),
  ].slice(0, CATEGORY_TILE_COUNT);
}

function buildSubcategoryTiles(
  categories: Category[],
  products: Product[] = []
): CategoryTile[] {
  const subTiles: CategoryTile[] = [];
  let slot = 0;

  categories.forEach((category) => {
    getSubcategoryLabels(category.slug).forEach((label, i) => {
      const fallback = `https://picsum.photos/seed/${category.slug}-${i}/200/200`;
      subTiles.push({
        key: `${category.id}-sub-${i}`,
        name: label,
        href: `/category/${category.slug}`,
        image: pickProductImageForTile(
          products,
          [label, category.name, category.slug],
          slot,
          fallback
        ),
        icon: null,
        kind: "sub",
      });
      slot += 1;
    });
  });

  return subTiles;
}

function buildDestinationTiles(products: Product[] = []): CategoryTile[] {
  return DESTINATION_TILES.map((dest, i) => ({
    key: `dest-${i}`,
    name: dest.name,
    href: dest.href,
    image: pickProductImageForTile(
      products,
      [dest.name],
      i + 4,
      `https://picsum.photos/seed/dest-${i}/200/200`
    ),
    icon: null,
    kind: "destination",
  }));
}

/*
 * Cirklarna under hero-sektionen (SHEIN.se-stil):
 * Bygger kategoricirklar i exakt Shein-inspirerad kolumnvis 2-radsordning
 * (Slide 1: 16 cirklar, Slide 2: resterande cirklar via pilar/svep).
 * Varje cirkel visar en unik, representativ produktbild från samma produkter
 * som faktiskt visas när användaren klickar på cirkeln.
 */
export function buildHomeCircleTiles(
  categories: Category[],
  products: Product[] = []
): CategoryTile[] {
  if (categories.length === 0 && products.length === 0) return [];

  const realProducts = products.filter((p) =>
    p.images?.some((img) => isRealProductImage(img.url))
  );

  const tiles: CategoryTile[] = [];
  const usedImageUrls = new Set<string>();
  const usedProductIds = new Set<string>();

  const getAllRealImages = (p: Product): string[] =>
    (p.images ?? [])
      .map((i) => i.url?.trim())
      .filter((u): u is string => isRealProductImage(u));

  for (const def of CIRCLE_CATEGORIES) {
    const matching = realProducts.filter((p) =>
      matchesCircleCategoryProduct(def.slug, p)
    );
    if (matching.length === 0) continue;

    // Föredra tydliga, slumpade och oanvända representativa bilder så cirklarna
    // varierar vid varje siduppdatering utan samma produkt i flera cirklar
    const preferred = shuffleArray(
      def.preferThumbnail
        ? matching.filter((p) =>
            def.preferThumbnail!(p.name, p.category?.name ?? "")
          )
        : matching
    );
    const shuffledMatching = shuffleArray(matching);

    const pickUnusedProduct = (pool: Product[]): { id: string; url: string } | null => {
      for (const p of pool) {
        if (usedProductIds.has(p.id)) continue;
        for (const url of getAllRealImages(p)) {
          if (!usedImageUrls.has(url)) return { id: p.id, url };
        }
      }
      return null;
    };

    const pickUnusedUrl = (pool: Product[]): { id: string; url: string } | null => {
      for (const p of pool) {
        for (const url of getAllRealImages(p)) {
          if (!usedImageUrls.has(url)) return { id: p.id, url };
        }
      }
      return null;
    };

    const chosen =
      pickUnusedProduct(preferred) ??
      pickUnusedProduct(shuffledMatching) ??
      pickUnusedUrl(preferred) ??
      pickUnusedUrl(shuffledMatching);

    const fallbackProduct = preferred[0] ?? shuffledMatching[0];
    const chosenImage =
      chosen?.url ?? (fallbackProduct ? getAllRealImages(fallbackProduct)[0] : null);
    const chosenId = chosen?.id ?? fallbackProduct?.id;

    if (!chosenImage) continue;

    usedImageUrls.add(chosenImage);
    if (chosenId) usedProductIds.add(chosenId);
    tiles.push({
      key: `circle-${def.slug}`,
      name: def.name,
      href: `/category/${def.slug}`,
      image: chosenImage,
      icon: null,
      kind: "main",
    });
  }

  return tiles.slice(0, CATEGORY_TILE_COUNT);
}
