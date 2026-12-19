import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/types";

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

          const hasDiscount =
            product.compare_price !== null &&
            product.compare_price > product.price;

          return (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className={`group min-w-0 ${
                index >= 2 ? "hidden sm:block" : "block"
              }`}
            >
              {/* Image */}
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-[#f6f6f6]">
                <Image
                  src={image}
                  alt={product.name}
                  fill
                  className="object-cover"
                  unoptimized
                />

                {/* Out of stock */}
                {product.stock === 0 && (
                  <div className="absolute inset-0 bg-white/85 flex items-center justify-center">
                    <span className="text-[9px] sm:text-xs font-bold text-[#959595] tracking-wider">
                      SLUTSÅLD
                    </span>
                  </div>
                )}
              </div>

              {/* Price & Trend Hashtag - SHEIN Trends style */}
              <div className="pt-1 sm:pt-1.5 pb-0.5">
                <div className="flex items-baseline flex-wrap gap-x-1">
                  <span
                    className={`inline-flex items-baseline font-bold leading-none ${
                      hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
                    }`}
                  >
                    <span className="text-[13px] sm:text-[17px] tracking-tight">
                      {product.price}
                    </span>
                    <span className="text-[10px] sm:text-[12px] ml-[1px]">
                      kr
                    </span>
                  </span>
                  {hasDiscount && (
                    <span className="text-[10px] sm:text-[11px] text-[#959595] line-through leading-none">
                      {product.compare_price}kr
                    </span>
                  )}
                </div>
                <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-[13px] text-[#7e60f5] truncate sm:whitespace-normal sm:line-clamp-2 leading-[1.35] font-normal group-hover:underline">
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
