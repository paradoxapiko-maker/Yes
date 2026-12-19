/**
 * Test- och seed-/demoprodukter som ligger kvar i huvuddatabasen (bl.a. p.g.a.
 * koppling till befintliga testordrar) men som inte ska visas på webbplatsen.
 */
export const HIDDEN_TEST_PRODUCT_SLUGS = [
  "testprodukt-1kr",
  "smart-watch-elite",
  "tradlosa-horlurar-pro",
  "klassisk-bomullst-shirt",
  "klassisk-bomullst-shirt-svart",
  "klassisk-bomullst-shirt-gra",
  "klassisk-bomullst-shirt-marinbla",
  "klassisk-bomullst-shirt-rosa",
  "slim-fit-jeans",
  "slim-fit-jeans-ljusbla",
  "slim-fit-jeans-svart",
  "slim-fit-jeans-gra",
  "automatisk-kaffemaskin",
  "premium-knivset-6-delar",
  "yoga-matta-premium",
  "yoga-matta-premium-bla",
  "yoga-matta-premium-rosa",
  "yoga-matta-premium-svart",
  "loparskor-ultra-light",
] as const;

const HIDDEN_SLUG_SET = new Set<string>(HIDDEN_TEST_PRODUCT_SLUGS);

export function isHiddenTestProductSlug(slug: string): boolean {
  return HIDDEN_SLUG_SET.has(slug);
}

export function hiddenSlugsSqlPlaceholders(): string {
  return HIDDEN_TEST_PRODUCT_SLUGS.map(() => "?").join(", ");
}
