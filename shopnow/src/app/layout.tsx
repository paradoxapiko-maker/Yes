import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import FooterWrapper from "@/components/layout/FooterWrapper";
import { LocaleSync } from "@/components/layout/SheinLocaleSelector";
import NavigationProgress from "@/components/ui/animations/NavigationProgress";
import SheinAiSupportWidget from "@/components/support/SheinAiSupportWidget";
import CouponUrlSync from "@/components/cart/CouponUrlSync";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Noweste",
    template: "%s | Noweste",
  },
  description: "Din nätbutik för allt",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="sv"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LocaleSync />
        <Suspense fallback={null}>
          <NavigationProgress />
          <CouponUrlSync />
        </Suspense>
        <Navbar />
        <div className="flex-1">{children}</div>
        <FooterWrapper />
        <SheinAiSupportWidget />
      </body>
    </html>
  );
}
