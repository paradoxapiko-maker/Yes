import type { Product } from "@/types";

export type ProductCardSection =
  | "default"
  | "top-picks"
  | "trends"
  | "new-arrivals"
  | "sale";

export interface DesktopProductBadge {
  label: "Toppval" | "Trender" | "Nyhet";
  variant: "top-picks" | "trends" | "new-arrivals";
}

const NEW_ARRIVAL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30 dagar

export function isNewArrivalProduct(product: Product, nowMs = Date.now()): boolean {
  if (!product.created_at) return false;
  const createdMs = Date.parse(product.created_at);
  if (!Number.isFinite(createdMs)) return false;
  const ageMs = nowMs - createdMs;
  return ageMs >= 0 && ageMs <= NEW_ARRIVAL_WINDOW_MS;
}

export function getProductPricing(product: Product): {
  hasDiscount: boolean;
  discountPercent: number | null;
} {
  const hasDiscount =
    typeof product.compare_price === "number" &&
    Number.isFinite(product.compare_price) &&
    product.compare_price > product.price &&
    product.price > 0;

  if (!hasDiscount) {
    return { hasDiscount: false, discountPercent: null };
  }

  const pct = Math.round(
    ((product.compare_price! - product.price) / product.compare_price!) * 100
  );

  return {
    hasDiscount: true,
    discountPercent: pct > 0 ? pct : null,
  };
}

/**
 * Resolves the desktop-only inline product badge strictly from section context
 * and verified product data. Never shows badges randomly or outside their
 * matching section.
 */
export function getDesktopProductBadge(
  product: Product,
  section: ProductCardSection = "default"
): DesktopProductBadge | null {
  if (product.is_active === 0 || product.stock <= 0) {
    return null;
  }

  switch (section) {
    case "top-picks":
      if (product.is_featured === 1) {
        return { label: "Toppval", variant: "top-picks" };
      }
      return null;

    case "trends":
      if (product.is_featured === 1) {
        return { label: "Trender", variant: "trends" };
      }
      return null;

    case "new-arrivals":
      if (isNewArrivalProduct(product)) {
        return { label: "Nyhet", variant: "new-arrivals" };
      }
      return null;

    case "sale":
    case "default":
    default:
      return null;
  }
}

export function getDesktopBadgeClassName(
  variant: DesktopProductBadge["variant"]
): string {
  switch (variant) {
    case "top-picks":
      return "bg-[#0096AD] text-white font-semibold";
    case "trends":
      return "bg-gradient-to-r from-[#7b5cf6] to-[#936ffa] text-white font-bold italic";
    case "new-arrivals":
      return "bg-[#222222] text-white font-semibold";
  }
}
