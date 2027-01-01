"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/layout/Footer";

export default function FooterWrapper() {
  const pathname = usePathname();
  if (
    pathname?.startsWith("/auth/login") ||
    pathname?.startsWith("/auth/register") ||
    pathname?.startsWith("/cart") ||
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/orders") ||
    pathname?.startsWith("/wishlist") ||
    pathname?.startsWith("/konto")
  ) {
    return null;
  }

  // Kategorisidorna renderar redan MobileSheinCategoryFooter under lg, så på
  // dessa sidor visas globala Footer enbart på desktop (lg+) för att undvika dubblett.
  const usesCategoryMobileFooter =
    pathname === "/kategorier" || pathname === "/categories";

  if (usesCategoryMobileFooter) {
    return (
      <div className="hidden lg:block">
        <Footer />
      </div>
    );
  }

  return <Footer />;
}
