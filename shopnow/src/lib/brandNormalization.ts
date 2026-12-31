const TARGET_BRAND = "Noweste";

/**
 * Matches Amazon / Eprolo brand tokens (including optional domain suffix such as
 * `.com`/`.se`, optional possessive `'s`/`’s`, and optional `®`/`™`), using word
 * boundaries so unrelated words (e.g. "Amazonas") are never altered.
 */
const EXTERNAL_BRAND_REGEX =
  /\b(?:amazon(?:\.(?:com|se|de|co\.uk|eu|fr|es|it|nl|pl))?|eprolo(?:\.com)?)(?:['’]s)?\b[®™]?/gi;

const URL_SEGMENT_REGEX = /(https?:\/\/[^\s]+)/gi;
const DUPLICATE_TARGET_BRAND_REGEX = /\bNoweste(?:\s+Noweste)+\b/gi;

/**
 * Returns true if the given product text contains an Amazon or Eprolo brand reference.
 */
export function hasExternalBrandName(
  text: string | null | undefined
): boolean {
  if (!text) return false;
  EXTERNAL_BRAND_REGEX.lastIndex = 0;
  return EXTERNAL_BRAND_REGEX.test(text);
}

/**
 * Automatically detects Amazon and Eprolo brand names in a product title
 * and replaces them with "Noweste".
 *
 * Example:
 * "Amazon Essentials herr Skinny-Fit Casual Stretch Chino-byxa"
 * -> "Noweste Essentials herr Skinny-Fit Casual Stretch Chino-byxa"
 */
export function normalizeProductBrandName(name: string): string {
  if (!name) return name;

  const replaced = name
    .replace(EXTERNAL_BRAND_REGEX, TARGET_BRAND)
    .replace(DUPLICATE_TARGET_BRAND_REGEX, TARGET_BRAND)
    .replace(/\s{2,}/g, " ")
    .trim();

  return replaced;
}

/**
 * Safely replaces Amazon and Eprolo brand references in product descriptions
 * while leaving any embedded URLs intact.
 */
export function normalizeProductDescription(
  description: string | null | undefined
): string | null {
  if (description === null || description === undefined) return null;
  if (!description.trim()) return description;

  return description
    .split(URL_SEGMENT_REGEX)
    .map((segment) => {
      if (/^https?:\/\//i.test(segment)) {
        return segment;
      }
      return segment
        .replace(EXTERNAL_BRAND_REGEX, TARGET_BRAND)
        .replace(DUPLICATE_TARGET_BRAND_REGEX, TARGET_BRAND);
    })
    .join("");
}
