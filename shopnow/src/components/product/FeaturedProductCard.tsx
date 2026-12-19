"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cartStore";

interface FeaturedProductCardProps {
  product: Product;
}

export default function FeaturedProductCard({ product }: FeaturedProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [cartAdded, setCartAdded] = useState(false);
  const [hoveredVariantId, setHoveredVariantId] = useState<string | null>(null);
  const addItem = useCartStore((s) => s.addItem);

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
      : primaryImage;

  const hasVariants = Boolean(product.variants && product.variants.length > 1);

  const hasDiscount =
    product.compare_price !== null && product.compare_price > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.compare_price! - product.price) / product.compare_price!) * 100
      )
    : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (product.stock > 0) {
      addItem(product, 1);
      setCartAdded(true);
      setTimeout(() => setCartAdded(false), 1500);
    }
  };

  return (
    <article
      className="group flex flex-col bg-transparent transition-shadow duration-200 hover:shadow-[0_0_8px_0_rgba(0,0,0,0.12)]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setHoveredVariantId(null);
      }}
    >
      {/* Image Container - SHEIN 3:4 portrait card */}
      <Link
        href={`/products/${product.slug}`}
        className="block relative aspect-[3/4] overflow-hidden rounded-[1px] bg-black/[0.03]"
      >
        {/* Main Image */}
        <Image
          src={primaryImage}
          alt={product.name}
          fill
          className={`object-cover transition-opacity duration-500 ${
            isHovered && hoverImage !== primaryImage ? "opacity-0" : "opacity-100"
          }`}
          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
          unoptimized
          key={primaryImage}
        />

        {/* Secondary Hover Image */}
        {hoverImage !== primaryImage && (
          <Image
            src={hoverImage}
            alt={`${product.name} - alternativ vy`}
            fill
            className={`object-cover transition-opacity duration-500 ${
              isHovered ? "opacity-100" : "opacity-0"
            }`}
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
            unoptimized
          />
        )}

        {/* SHEIN vertical color-swatch pill (bottom-right) */}
        {hasVariants && (
          <div
            className="absolute right-2 bottom-2 flex flex-col items-center gap-1 rounded-full px-1 py-1.5"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.3)",
              border: "0.5px solid rgba(255, 255, 255, 0.3)",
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
                  className={`relative block w-[14px] h-[14px] rounded-full overflow-hidden border transition-transform ${
                    hoveredVariantId === variant.id
                      ? "border-white scale-110"
                      : "border-white/80"
                  }`}
                >
                  <Image
                    src={variantImage}
                    alt={variant.color || variant.name}
                    fill
                    className="object-cover"
                    unoptimized
                    sizes="14px"
                  />
                </span>
              );
            })}
            <span className="text-[10px] leading-none text-white font-medium">
              {product.variants!.length}
            </span>
          </div>
        )}

        {/* Out of Stock Overlay */}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-white/85 flex items-center justify-center">
            <span className="text-xs font-bold text-[#959595] tracking-wider">
              SLUTSÅLD
            </span>
          </div>
        )}
      </Link>

      {/* Product Info - SHEIN bottom wrapper (6px top padding, 2px bottom padding) */}
      <div className="pt-[6px] pb-[2px]">
        {/* Product Name - 14px/16px single-line ellipsis (#000 -> #222 hover underline) */}
        <Link href={`/products/${product.slug}`} className="block pb-[1px]">
          <div className="text-[13px] sm:text-[14px] text-black leading-[16px] truncate hover:text-[#222222] hover:underline text-left">
            {product.name}
          </div>
        </Link>

        {/* Price & Pill Cart+ Button - 4px top margin */}
        <div className="flex items-center justify-between gap-1.5 mt-1">
          <Link
            href={`/products/${product.slug}`}
            className="flex items-baseline flex-wrap gap-x-1 min-w-0"
          >
            <span
              className={`inline-flex items-baseline font-bold leading-[20px] ${
                hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
              }`}
            >
              <span
                className={`${
                  hasDiscount ? "text-[16px]" : "text-[15px]"
                } tracking-tight`}
              >
                {product.price}
              </span>
              <span className="text-[11px] font-bold">kr</span>
            </span>
            {hasDiscount && (
              <>
                <span className="text-[12px] text-[#959595] line-through leading-none ml-[2px]">
                  {product.compare_price}kr
                </span>
                {discountPercent !== null && discountPercent > 0 && (
                  <span className="text-[11px] font-medium text-[#fa6338] border border-[#fa6338] rounded-[2px] px-[3px] leading-[14px]">
                    -{discountPercent}%
                  </span>
                )}
              </>
            )}
          </Link>

          {/* SHEIN Pill Outline Cart+ Button (42x26px) */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className={`shrink-0 w-[42px] h-[26px] px-[10px] inline-flex items-center justify-center rounded-full border transition-transform duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              cartAdded
                ? "bg-[#222222] border-[#222222] text-white"
                : "bg-white border-[#222222] text-black hover:scale-[1.08]"
            }`}
            aria-label="Lägg till i varukorg"
          >
            {cartAdded ? (
              <svg
                width="14"
                height="14"
                className="w-3.5 h-3.5 shrink-0"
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
              <svg
                width="16"
                height="16"
                className="w-4 h-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M12 7.5v3m-1.5-1.5h3"
                />
                <circle cx="8.25" cy="19.5" r="1.15" fill="currentColor" stroke="none" />
                <circle cx="17.25" cy="19.5" r="1.15" fill="currentColor" stroke="none" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
