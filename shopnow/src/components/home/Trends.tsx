import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/types";
import { getProductPricing } from "@/lib/productCardBadge";
import {
  FormattedPrice,
  FormattedPriceParts,
} from "@/components/ui/FormattedPrice";
import { T } from "@/components/ui/T";

interface TrendsProps {
  products: Product[];
}

export default function Trends({ products }: TrendsProps) {
  if (products.length === 0) return null;

  return (
    <div className="flex flex-col bg-white rounded-[6px] p-2 sm:p-4 min-w-0">
      {/* Header - SHEIN Trends style */}
      <Link
        href="/products?sort=new"
        className="flex items-center justify-between mb-2 sm:mb-3 group/header"
      >
        <h2 className="inline-flex items-center text-[14px] sm:text-[20px] lg:text-[22px] font-extrabold italic tracking-tight leading-none truncate">
          <span className="text-[#7e60f5]">T</span>
          <span className="text-[#222222]">rending Now</span>
        </h2>
        <svg
          className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#222222] shrink-0 transition-transform duration-150 group-hover/header:translate-x-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </Link>

      {/* Grid - SHEIN 2-col on mobile side-by-side panel, 3-col on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-1.5 sm:gap-3">
        {products.slice(0, 6).map((product, index) => {
          const image =
            product.images && product.images.length > 0
              ? product.images[0].url
              : `https://picsum.photos/seed/${product.slug}/300/400`;

          const { hasDiscount, discountPercent } = getProductPricing(product);

          return (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              prefetch={false}
              className={`group min-w-0 ${
                index >= 2 ? "hidden sm:block" : "block"
              }`}
            >
              {/* Image */}
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] md:rounded-none bg-[#f6f6f6]">
                <Image
                  src={image}
                  alt={product.name}
                  fill
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 640px) 25vw, (max-width: 1024px) 18vw, 15vw"
                  className="object-cover shein-img-zoom"
                />

                {/* Out of stock */}
                {product.stock === 0 && (
                  <div className="absolute inset-0 bg-white/85 flex items-center justify-center">
                    <span className="text-[9px] sm:text-xs font-bold text-[#959595] tracking-wider">
                      <T k="soldOut" />
                    </span>
                  </div>
                )}
              </div>

              {/* Price & Trend Hashtag - SHEIN Trends style */}
              <div className="pt-1 sm:pt-1.5 pb-0.5">
                <div className="flex items-baseline flex-wrap gap-x-1.5">
                  <span
                    className={`inline-flex items-baseline font-bold leading-none ${
                      hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
                    }`}
                  >
                    <FormattedPriceParts
                      amount={product.price}
                      numberClassName="text-[13px] sm:text-[16px] tracking-tight"
                      symbolClassName="text-[10px] sm:text-[12px]"
                    />
                  </span>
                  {hasDiscount && (
                    <>
                      <FormattedPrice
                        amount={product.compare_price!}
                        className="text-[10px] sm:text-[11.5px] text-[#999999] line-through leading-none"
                      />
                      {discountPercent !== null && (
                        <span className="hidden md:inline-flex items-center text-[10px] font-semibold text-[#fa6338] border border-[#fa6338] rounded-[2px] px-[3px] leading-[14px]">
                          -{discountPercent}%
                        </span>
                      )}
                    </>
                  )}
                </div>
                <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-[12.5px] text-[#7e60f5] truncate leading-[1.35] font-normal group-hover:underline">
                  #{product.name}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
