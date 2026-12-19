"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cartStore";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);
  const [hoveredVariant, setHoveredVariant] = useState<string | null>(null);

  const currentProduct = hoveredVariant
    ? product.variants?.find((v) => v.id === hoveredVariant) || product
    : product;

  const image =
    currentProduct.images && currentProduct.images.length > 0
      ? currentProduct.images[0].url
      : `https://picsum.photos/seed/${currentProduct.slug}/400/533`;

  const hasDiscount =
    product.compare_price !== null && product.compare_price > product.price;
  const discount = hasDiscount
    ? Math.round(
        ((product.compare_price! - product.price) / product.compare_price!) *
          100
      )
    : null;

  function handleCart(e: React.MouseEvent) {
    e.preventDefault();
    if (product.stock > 0) {
      addItem(product, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    }
  }

  const hasVariants = product.variants && product.variants.length > 1;

  return (
    <article className="group flex flex-col">
      {/* 3:4 portrait image container (SHEIN flat style) */}
      <Link
        href={`/products/${product.slug}`}
        className="block relative overflow-hidden bg-[#f6f6f6] aspect-[3/4]"
      >
        <Image
          src={image}
          alt={currentProduct.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
          className="object-cover"
          unoptimized
          key={currentProduct.id}
        />

        {/* Vertical color-swatch pill (bottom-right, SHEIN style) */}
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
                  : `https://picsum.photos/seed/${variant.slug}/50/50`;

              return (
                <span
                  key={variant.id}
                  onMouseEnter={() => setHoveredVariant(variant.id)}
                  onMouseLeave={() => setHoveredVariant(null)}
                  className={`relative block w-3.5 h-3.5 rounded-full overflow-hidden border transition-transform ${
                    hoveredVariant === variant.id
                      ? "border-white scale-110"
                      : "border-white/70"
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

      {/* Product Info - SHEIN compact flat layout */}
      <div className="pt-2">
        {/* Title + inline discount pill */}
        <Link
          href={`/products/${product.slug}`}
          className="flex items-center gap-1 text-[12px] sm:text-[13px] leading-[18px] text-[#222222] hover:underline truncate"
        >
          {discount && (
            <span className="shrink-0 bg-[#ffece9] text-[#fa6338] text-[10px] font-bold leading-4 px-1 rounded-[2px]">
              -{discount}%
            </span>
          )}
          <span className="truncate">{product.name}</span>
        </Link>

        {/* Price & Pill Outline Cart+ Button */}
        <div className="flex items-center justify-between gap-1.5 mt-1.5">
          <Link
            href={`/products/${product.slug}`}
            className="flex items-baseline flex-wrap gap-x-1 min-w-0"
          >
            <span
              className={`inline-flex items-baseline font-bold leading-none ${
                hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
              }`}
            >
              <span className="text-[15px] sm:text-[17px] tracking-tight">
                {product.price.toLocaleString("sv-SE")}
              </span>
              <span className="text-[11px] sm:text-[12px] ml-[1px]">kr</span>
            </span>
            {hasDiscount && (
              <span className="text-[11px] text-[#959595] line-through leading-none">
                {product.compare_price!.toLocaleString("sv-SE")}kr
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleCart}
            disabled={product.stock === 0}
            style={{ minWidth: "40px", height: "25px" }}
            className={`shrink-0 px-2.5 inline-flex items-center justify-center rounded-full border transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              added
                ? "bg-[#222222] border-[#222222] text-white"
                : "bg-white border-[#222222] text-[#222222] hover:scale-105"
            }`}
            aria-label="Lägg till i varukorg"
          >
            {added ? (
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
