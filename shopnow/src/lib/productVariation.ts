import type { Product } from "@/types";
import { matchesCircleCategory, slugifyCategory } from "@/lib/circleCategories";

export type VariationGranularity = "broad" | "fine";

export interface DiversifyOptions {
  /**
   * "broad" blandar breda huvudgrupper (t.ex. klänningar, skor, väskor, elektronik)
   * så startsidan aldrig visar t.ex. "Bags, Bags, Bags".
   * "fine" blandar även undergrupper (t.ex. klackskor, stövlar, sandaler, sneakers)
   * inne på en enskild kategorisida.
   */
  granularity?: VariationGranularity;
  /** Minsta antal steg innan samma produktgrupp får återkomma (när andra grupper finns kvar). */
  windowSize?: number;
  /** Produkt-ID:n som inte ska ingå i resultatet (t.ex. för att undvika upprepning mellan sektioner). */
  excludeIds?: ReadonlySet<string>;
}

const BROAD_GROUPS = [
  "klanningar",
  "skor",
  "vaskor-bagage",
  "ytterklader-kostymer",
  "elektronik",
  "mobiltelefoner-tillbehor",
  "smycken-klockor",
  "skonhet-halsa",
  "jumpsuits-bodysuits",
  "matchande-set",
  "underklader-sovklader",
  "sport-friluftsliv",
  "barn",
  "denim",
  "stickat",
  "hoodies-trojor",
  "toppar",
  "underdelar",
] as const;

const FINE_GROUPS = [
  "klackskor",
  "stovlar",
  "sandaler",
  "sneakers",
  "skor",
  "klanningar",
  "jumpsuits-bodysuits",
  "matchande-set",
  "vaskor-bagage",
  "skonhet-halsa",
  "mobiltelefoner-tillbehor",
  "elektronik",
  "smycken-klockor",
  "ytterklader-kostymer",
  "denim",
  "stickat",
  "hoodies-trojor",
  "toppar",
  "underdelar",
  "underklader-sovklader",
  "sport-friluftsliv",
  "barn",
] as const;

/** Icke-muterande Fisher-Yates-blandning. */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Returnerar produktens primära gruppnyckel för varierad/interfolierad visning. */
export function getProductGroupKey(
  product: Product,
  granularity: VariationGranularity = "broad"
): string {
  const groups = granularity === "fine" ? FINE_GROUPS : BROAD_GROUPS;
  const rawCategory = product.category?.name ?? "";

  for (const slug of groups) {
    if (matchesCircleCategory(slug, product.name, rawCategory)) {
      return slug;
    }
  }

  const fallback = slugifyCategory(rawCategory || product.category?.slug || "ovrigt");
  return fallback || "ovrigt";
}

/** Tar bort dubbletter (på `id` och `slug`) med bibehållen ordning. */
export function dedupeProducts(products: readonly Product[]): Product[] {
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const unique: Product[] = [];

  for (const p of products) {
    if (seenIds.has(p.id) || (p.slug && seenSlugs.has(p.slug))) continue;
    seenIds.add(p.id);
    if (p.slug) seenSlugs.add(p.slug);
    unique.push(p);
  }

  return unique;
}

/**
 * Skapar en dynamisk, varierad och dubblettfri produktordning i Shein-stil:
 * 1. Filtrerar bort ev. `excludeIds` och dubbletter.
 * 2. Grupperar produkterna efter produktgrupp och blandar varje grupp slumpmässigt.
 * 3. Interfolierar (round-robin med slumpad gruppordning per varv och fönsterkontroll)
 *    så att samma kategori/produkttyp inte hamnar intill varandra (t.ex. "Bags, Bags, Bags").
 */
export function diversifyProducts(
  products: readonly Product[],
  options: DiversifyOptions = {}
): Product[] {
  const { granularity = "broad", windowSize = 4, excludeIds } = options;

  const filtered = excludeIds
    ? products.filter((p) => !excludeIds.has(p.id))
    : products;
  const unique = dedupeProducts(filtered);
  if (unique.length <= 1) return unique;

  const buckets = new Map<string, Product[]>();
  for (const p of unique) {
    const key = getProductGroupKey(p, granularity);
    const list = buckets.get(key);
    if (list) list.push(p);
    else buckets.set(key, [p]);
  }

  // Om alla produkter tillhör samma grupp räcker en ren slumpblandning
  if (buckets.size <= 1) {
    return shuffleArray(unique);
  }

  // Blanda varje grupp internt
  for (const [key, list] of buckets.entries()) {
    buckets.set(key, shuffleArray(list));
  }

  const result: Product[] = [];
  const recentKeys: string[] = [];

  while (buckets.size > 0) {
    // Slumpa ordningen på aktiva grupper i varje varv så startordningen skiftar vid varje laddning
    const activeKeys = shuffleArray(Array.from(buckets.keys()));
    let pickedAnyInRound = false;

    for (const key of activeKeys) {
      const list = buckets.get(key);
      if (!list || list.length === 0) {
        buckets.delete(key);
        continue;
      }

      const effectiveWindow = Math.min(windowSize, Math.max(0, buckets.size - 1));
      const inRecentWindow =
        effectiveWindow > 0 && recentKeys.slice(-effectiveWindow).includes(key);

      if (inRecentWindow) continue;

      const item = list.pop()!;
      result.push(item);
      recentKeys.push(key);
      if (recentKeys.length > windowSize + 2) recentKeys.shift();
      pickedAnyInRound = true;

      if (list.length === 0) buckets.delete(key);
    }

    // Säkerhetsventil om alla kvarvarande grupper låg i det senaste fönstret
    if (!pickedAnyInRound) {
      const remainingKey = activeKeys.find((k) => (buckets.get(k)?.length ?? 0) > 0);
      if (!remainingKey) break;
      const list = buckets.get(remainingKey)!;
      result.push(list.pop()!);
      recentKeys.push(remainingKey);
      if (list.length === 0) buckets.delete(remainingKey);
    }
  }

  return result;
}
