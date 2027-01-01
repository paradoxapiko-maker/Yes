import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import FooterWrapper from "@/components/layout/FooterWrapper";
import { LocaleSync } from "@/components/layout/SheinLocaleSelector";
import NavigationProgress from "@/components/ui/animations/NavigationProgress";
import SheinAiSupportLauncher from "@/components/support/SheinAiSupportLauncher";
import CouponUrlSync from "@/components/cart/CouponUrlSync";
import CustomerActivityTracker from "@/components/marketing/CustomerActivityTracker";
import PostConfirmationOffersExperience from "@/components/marketing/PostConfirmationOffersExperience";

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
      <head>
        <link
          rel="preconnect"
          href="https://shopifyfile.oss-us-west-1.aliyuncs.com"
          crossOrigin="anonymous"
        />
        <link
          rel="dns-prefetch"
          href="https://shopifyfile.oss-us-west-1.aliyuncs.com"
        />
        <link
          rel="preconnect"
          href="https://m.media-amazon.com"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://m.media-amazon.com" />
      </head>
      <body className="min-h-full flex flex-col">
        <LocaleSync />
        <Suspense fallback={null}>
          <NavigationProgress />
          <CouponUrlSync />
          <CustomerActivityTracker />
        </Suspense>
        <Suspense fallback={null}>
          <PostConfirmationOffersExperience />
        </Suspense>
        <Navbar />
        <div className="flex-1">{children}</div>
        <FooterWrapper />
        <SheinAiSupportLauncher />
      </body>
    </html>
  );
}
