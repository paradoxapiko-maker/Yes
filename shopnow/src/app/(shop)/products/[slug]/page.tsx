import Link from "next/link";
import { notFound } from "next/navigation";
import type { Product } from "@/types";
import ProductDetailView from "@/components/product/ProductDetailView";

export const dynamic = "force-dynamic";

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products/${slug}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  return (
    <main className="bg-white min-h-screen pb-20 lg:pb-12">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-5 lg:px-4 pt-2 sm:pt-3">
        {/* Breadcrumb (SHEIN desktop/tablet compact gray trail) */}
        <nav
          aria-label="Brödsmulor"
          className="hidden sm:flex items-center flex-wrap gap-1.5 text-xs text-[#767676] py-3"
        >
          <Link href="/" className="hover:text-[#222222] transition-colors">
            Hem
          </Link>
          <span className="text-[#cccccc]">/</span>
          <Link
            href="/products"
            className="hover:text-[#222222] transition-colors"
          >
            Produkter
          </Link>
          {product.category && (
            <>
              <span className="text-[#cccccc]">/</span>
              <Link
                href={`/category/${product.category.slug}`}
                className="hover:text-[#222222] transition-colors"
              >
                {product.category.name}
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
