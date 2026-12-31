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
  return (
    <div className="hidden lg:block">
      <Footer />
    </div>
  );
}