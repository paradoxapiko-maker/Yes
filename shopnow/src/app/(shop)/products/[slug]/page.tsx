import Link from "next/link";
import { notFound } from "next/navigation";
import ProductDetailView from "@/components/product/ProductDetailView";
import { getProductBySlugServer } from "@/lib/catalog";
import { T, TCat } from "@/components/ui/T";

export const revalidate = 300;

/** Opt dynamic product pages into on-demand ISR caching without prebuilding all 2,400+ slugs. */
export function generateStaticParams(): Array<{ slug: string }> {
  return [];
}

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getProductBySlugServer(slug).catch(() => null);
  if (!product) notFound();

  return (
    <main className="bg-white min-h-screen pb-24 lg:pb-12">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-5 lg:px-4 pt-0 sm:pt-3">
        {/* Breadcrumb (SHEIN desktop/tablet compact gray trail) */}
        <nav
          aria-label="Breadcrumb"
          className="hidden sm:flex items-center flex-wrap gap-1.5 text-xs text-[#767676] py-3"
        >
          <Link href="/" className="hover:text-[#222222] transition-colors">
            <T k="home" />
          </Link>
          <span className="text-[#cccccc]">/</span>
          <Link
            href="/products"
            className="hover:text-[#222222] transition-colors"
          >
            <T k="allProducts" />
          </Link>
          {product.category && (
            <>
              <span className="text-[#cccccc]">/</span>
              <Link
                href={`/category/${product.category.slug}`}
                className="hover:text-[#222222] transition-colors"
              >
                <TCat name={product.category.name} />
              </Link>
            </>
          )}
          <span className="text-[#cccccc]">/</span>
          <span className="text-[#222222] truncate max-w-[260px] md:max-w-md">
            {product.name}
          </span>
        </nav>

        <ProductDetailView product={product} />
      </div>
    </main>
  );
}
