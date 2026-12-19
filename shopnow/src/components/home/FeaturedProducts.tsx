import Link from "next/link";
import type { Product } from "@/types";
import FeaturedProductGrid from "@/components/product/FeaturedProductGrid";

interface FeaturedProductsProps {
  products: Product[];
}

export default function FeaturedProducts({ products }: FeaturedProductsProps) {
  return (
    <section className="bg-[#f6f6f6] pt-1 pb-10 sm:pb-16">
      <div className="max-w-[1440px] mx-auto px-2 sm:px-6 lg:px-10">

        {/* Header - SHEIN "For You" divider style */}
        <div className="flex items-center justify-center gap-4 sm:gap-6 py-5 sm:py-9">
          <span className="w-10 sm:w-12 h-[1px] bg-[#bbbbbb]" aria-hidden="true" />
          <h2 className="text-[15px] sm:text-[18px] font-bold text-[#222222] leading-none tracking-normal whitespace-nowrap">
            Populära produkter
          </h2>
          <span className="w-10 sm:w-12 h-[1px] bg-[#bbbbbb]" aria-hidden="true" />
        </div>

        {/* Product grid */}
        <FeaturedProductGrid products={products} />

        {/* Mobile CTA */}
        <div className="mt-6 text-center sm:hidden">
          <Link
            href="/products"
            className="inline-block text-xs font-bold text-[#222222] underline underline-offset-4 hover:text-[#fa6338] transition-colors"
          >
            Visa alla populära produkter →
          </Link>
        </div>

      </div>
    </section>
  );
}
