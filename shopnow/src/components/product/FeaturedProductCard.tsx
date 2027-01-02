"use client";

import { memo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { HeartAddIcon, SheinAddToCartIcon } from "@/components/ui/CustomIcons";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import { prefetchRouteOnce } from "@/lib/productPrefetch";
import MobileSheinTrendsPill from "./MobileSheinTrendsPill";
import {
  getDesktopBadgeClassName,
  getDesktopProductBadge,
  getProductPricing,
  type ProductCardSection,
} from "@/lib/productCardBadge";

interface FeaturedProductCardProps {
  product: Product;
  section?: ProductCardSection;
}

function FeaturedProductCardInner({
  product,
  section = "default",
}: FeaturedProductCardProps) {
  const router = useRouter();
  const [isHovered, setIsHovered] = useState(false);
  const [cartAdded, setCartAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [hoveredVariantId, setHoveredVariantId] = useState<string | null>(null);
  const addItem = useCartStore((s) => s.addItem);
  const { formatPrice, formatPriceParts, t } = useLocale();
  const productHref = `/products/${product.slug}`;

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    const next = !wishlisted;
    setWishlisted(next);
    try {
      if (next) {
        localStorage.setItem(`shopnow-wishlist-${product.id}`, "1");
      } else {
        localStorage.removeItem(`shopnow-wishlist-${product.id}`);
      }
    } catch {
      // ignore storage errors
    }
  };

  const activeVariant = hoveredVariantId
    ? product.variants?.find((v) => v.id === hoveredVariantId) ?? null
    : null;

  const primaryImage =
    activeVariant?.images && activeVariant.images.length > 0
      ? activeVariant.images[0].url
      : product.images && product.images.length > 0
      ? product.images[0].url
      : `https://picsum.photos/seed/${product.slug}/300/400`;

  const hoverImage =
    !activeVariant && product.images && product.images.length > 1
      ? product.images[1].url
      : null;

  const hasVariants = Boolean(product.variants && product.variants.length > 1);
  const trendsMode: "store" | "hashtag" =
    product.id.charCodeAt(product.id.length - 1) % 3 === 0
      ? "hashtag"
      : "store";

  const displayProduct = activeVariant ?? product;
  const { hasDiscount, discountPercent } = getProductPricing(displayProduct);
  const desktopBadge = getDesktopProductBadge(product, section);
  const priceParts = formatPriceParts(displayProduct.price);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (product.stock > 0) {
      addItem(product, 1);
      setCartAdded(true);
      setTimeout(() => setCartAdded(false), 1400);
    }
  };

  return (
    <article
      className="product-card-cv shein-card-hover group flex flex-col bg-white md:bg-transparent md:p-0 rounded-[6px] md:rounded-none overflow-hidden md:overflow-visible"
      onMouseEnter={() => {
        setIsHovered(true);
        prefetchRouteOnce(router, productHref);
      }}
      onTouchStart={() => prefetchRouteOnce(router, productHref)}
      onMouseLeave={() => {
        setIsHovered(false);
        setHoveredVariantId(null);
      }}
    >
      {/* Image Container - SHEIN 3:4 portrait card */}
      <Link
        href={productHref}
        prefetch={false}
        className="block relative aspect-[3/4] overflow-hidden rounded-none bg-[#f6f6f6]"
      >
        {/* Main Image */}
        <Image
          src={primaryImage}
          alt={product.name}
          fill
          loading="lazy"
          decoding="async"
          className={`object-cover shein-img-zoom transition-opacity duration-300 ${
            isHovered && hoverImage && hoverImage !== primaryImage
              ? "opacity-0"
              : "opacity-100"
          }`}
          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
        />

        {/* Secondary Hover Image — only mounted on desktop hover to save mobile bandwidth & DOM */}
        {isHovered && hoverImage && hoverImage !== primaryImage && (
          <Image
            src={hoverImage}
            alt={`${product.name} - alternativ vy`}
            fill
            decoding="async"
            className="object-cover shein-img-zoom opacity-100 transition-opacity duration-300"
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
          />
        )}

        {/* SHEIN vertical color-swatch pill (bottom-right) */}
        {hasVariants && (
          <div
            className="absolute right-1.5 bottom-1.5 md:right-2 md:bottom-2 flex flex-col items-center gap-[3px] md:gap-1 rounded-full px-[3px] py-[4px] md:px-1 md:py-1.5"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.34)",
              border: "0.5px solid rgba(255, 255, 255, 0.35)",
            }}
            onClick={(e) => e.preventDefault()}
          >
            {product.variants!.slice(0, 3).map((variant) => {
              const variantImage =
                variant.images && variant.images.length > 0
                  ? variant.images[0].url
                  : primaryImage;

              return (
                <span
                  key={variant.id}
                  onMouseEnter={() => setHoveredVariantId(variant.id)}
                  onMouseLeave={() => setHoveredVariantId(null)}
                  className={`relative block w-[13px] h-[13px] md:w-[14px] md:h-[14px] rounded-full overflow-hidden border transition-transform ${
                    hoveredVariantId === variant.id
                      ? "border-white scale-110"
                      : "border-white/80"
                  }`}
                >
                  <Image
                    src={variantImage}
                    alt={variant.color || variant.name}
                    fill
                    loading="lazy"
                    decoding="async"
                    className="object-cover"
                    sizes="14px"
                  />
                </span>
              );
            })}
            <span
              className={`${
                product.variants!.length <= 3 ? "hidden md:inline" : ""
              } text-[9px] md:text-[10px] leading-none text-white font-medium`}
            >
              {product.variants!.length}
            </span>
          </div>
        )}

        {/* Desktop-only SHEIN hover Wishlist Heart (top-right, bare icon without circle) */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? t.removeFromWishlist : t.saveToWishlist}
          className={`hidden md:flex absolute top-2 right-2 z-10 w-8 h-8 items-center justify-center bg-transparent transition-opacity cursor-pointer drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)] ${
            wishlisted
              ? "opacity-100 text-[#e21882]"
              : "opacity-0 group-hover:opacity-100 text-[#222222] hover:text-[#e21882]"
          }`}
        >
          {wishlisted ? (
            <Heart
              className="w-4 h-4 fill-[#e21882]"
              strokeWidth={1.75}
            />
          ) : (
            <HeartAddIcon className="w-4 h-4" />
          )}
        </button>

        {/* Out of Stock Overlay */}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-white/85 flex items-center justify-center">
            <span className="text-xs font-bold text-[#959595] tracking-wider">
              {t.soldOut}
            </span>
          </div>
        )}
      </Link>

      {/* Product Info - exact SHEIN layout matching reference */}
      <div className="px-2 pt-2 pb-2 md:px-0 md:pt-2 md:pb-1">
        {/* Mobile-only SHEIN "Trender | Category ›" pill strip — strictly for Trender section */}
        {desktopBadge?.variant === "trends" && (
          <MobileSheinTrendsPill
            categoryName={product.category?.name}
            categorySlug={product.category?.slug}
            productSlug={product.slug}
            mode={trendsMode}
            hideClassName="md:hidden"
          />
        )}

        <Link
          href={productHref}
          prefetch={false}
          className="flex items-center gap-1"
        >
          {desktopBadge && (
            <span
              className={`${
                desktopBadge.variant === "trends"
                  ? "hidden md:inline-flex"
                  : "inline-flex"
              } shrink-0 items-center text-[10px] font-semibold leading-[14px] px-[5px] py-[0.5px] rounded-[2px] ${getDesktopBadgeClassName(
                desktopBadge.variant
              )}`}
            >
              {desktopBadge.variant === "trends"
                ? t.trends
                : desktopBadge.variant === "new-arrivals"
                  ? t.newBadge
                  : t.topPick}
            </span>
          )}
          <div className="text-[12px] md:text-[13px] font-normal tracking-normal text-[#222222] leading-[16px] md:leading-[18px] truncate group-hover:text-[#000000] hover:underline text-left">
            {displayProduct.name}
          </div>
        </Link>

        {/* Price + rounded-full cart+ pill button */}
        <div className="flex items-center justify-between gap-1.5 md:gap-2 mt-1.5">
          <Link
            href={productHref}
            prefetch={false}
            className="flex items-baseline flex-wrap gap-x-1.5 min-w-0"
          >
            <span
              className={`inline-flex items-baseline font-bold tabular-nums leading-none md:leading-[20px] ${
                hasDiscount ? "text-[#fa6338]" : "text-[#000000]"
              }`}
            >
              {priceParts.prefix && (
                <span className="text-[11px] md:text-[12px] font-bold">
                  {priceParts.prefix}
                </span>
              )}
              <span className="text-[15px] md:text-[17px] tracking-[-0.02em]">
                {priceParts.number}
              </span>
              {priceParts.suffix && (
                <span className="text-[11px] md:text-[12px] font-bold">
                  {priceParts.suffix}
                </span>
              )}
            </span>
            {hasDiscount && (
              <>
                <span className="text-[11px] md:text-[12px] font-normal text-[#999999] line-through tabular-nums leading-none">
                  {formatPrice(displayProduct.compare_price!)}
                </span>
                {discountPercent !== null && (
                  <span className="hidden md:inline-flex items-center text-[10px] font-bold text-[#fa6338] border border-[#fa6338] rounded-[2px] px-[4px] leading-[14px]">
                    -{discountPercent}%
                  </span>
                )}
              </>
            )}
          </Link>

          {/* SHEIN original rounded-full cart+ pill */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className={`shein-tap inline-flex shrink-0 w-[42px] h-[26px] md:w-[50px] md:h-[30px] items-center justify-center rounded-full border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
              cartAdded
                ? "shein-micro-pop bg-[#222222] border-[#222222] text-white"
                : "bg-white border-[#222222] text-[#222222] hover:bg-[#222222] hover:text-white"
            }`}
            aria-label={t.addToCart}
          >
            {cartAdded ? (
              <svg
                width="16"
                height="16"
                className="w-4 h-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <SheinAddToCartIcon className="w-[19px] h-[19px] md:w-[22px] md:h-[22px] shrink-0" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

const FeaturedProductCard = memo(FeaturedProductCardInner);
export default FeaturedProductCard;
