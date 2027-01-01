"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Headphones, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import FooterNewsletter from "@/components/layout/FooterNewsletter";
import FooterMobileAccordions from "@/components/layout/FooterMobileAccordions";
import FooterSocialIcons from "@/components/layout/FooterSocialIcons";
import NowesteLogo from "@/components/layout/NowesteLogo";
import { FooterLocaleBadge } from "@/components/layout/SheinLocaleSelector";
import { useLocale } from "@/store/localeStore";
import type { UIStrings } from "@/lib/i18n";

/*
 * Modern, genomarbetad sidfot inspirerad av SHEIN med tydlig visuell hierarki,
 * etablerade SVG-ikoner och full responsivitet för mobil, surfplatta och dator.
 */

const POLICY_COLUMNS: Array<{
  titleKey: keyof UIStrings;
  links: Array<{ labelKey: keyof UIStrings; href: string }>;
}> = [
  {
    titleKey: "nowesteInfo",
    links: [
      { labelKey: "aboutNoweste", href: "/about" },
      { labelKey: "affiliateProgram", href: "/affiliate" },
      { labelKey: "careers", href: "/careers" },
      { labelKey: "press", href: "/press" },
    ],
  },
  {
    titleKey: "helpAndSupport",
    links: [
      { labelKey: "shippingInfo", href: "/shipping" },
      { labelKey: "returnsAndClaims", href: "/returns" },
      { labelKey: "myOrders", href: "/orders" },
      { labelKey: "allCategories", href: "/kategorier" },
    ],
  },
  {
    titleKey: "customerService",
    links: [
      { labelKey: "contactUs", href: "/contact" },
      { labelKey: "faq", href: "/faq" },
      { labelKey: "myAccount", href: "/konto" },
      { labelKey: "wishlist", href: "/wishlist" },
    ],
  },
];

const LEGAL_LINKS: Array<{ labelKey: keyof UIStrings; href: string }> = [
  { labelKey: "privacyPolicy", href: "/privacy" },
  { labelKey: "cookiePolicy", href: "/cookies" },
  { labelKey: "termsOfUse", href: "/terms" },
  { labelKey: "returnsAndClaims", href: "/returns" },
];

const SERVICE_HIGHLIGHTS: Array<{
  labelKey: keyof UIStrings;
  href: string;
  Icon: typeof Truck;
}> = [
  { labelKey: "shippingInfo", href: "/shipping", Icon: Truck },
  { labelKey: "returnsAndClaims", href: "/returns", Icon: RotateCcw },
  { labelKey: "dataProtected", href: "/privacy", Icon: ShieldCheck },
  { labelKey: "customerService", href: "/contact", Icon: Headphones },
];

function SectionHeading({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={`text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#111111] ${className}`}
    >
      {children}
    </h3>
  );
}

export default function Footer() {
  const { t } = useLocale();
  const year = new Date().getFullYear();

  const translatedColumns = POLICY_COLUMNS.map((col) => ({
    title: t[col.titleKey],
    links: col.links.map((link) => ({
      label: t[link.labelKey],
      href: link.href,
    })),
  }));

  const translatedLegal = LEGAL_LINKS.map((link) => ({
    label: t[link.labelKey],
    href: link.href,
  }));

  return (
    <footer
      className="mt-auto bg-[#fafafa] text-[#555555] border-t border-[#e8e8e8]"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      {/* ═══════════════════════════════════════════════════════════
          TOP SERVICE & TRUST STRIP — Mobile, Tablet & Desktop
          Etablerade Lucide-ikoner med direkta länkar till verifierade sidor
          ═══════════════════════════════════════════════════════════ */}
      <div className="bg-white border-b border-[#ececec]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
          <ul className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#efefef]">
            {SERVICE_HIGHLIGHTS.map(({ labelKey, href, Icon }) => (
              <li key={href + labelKey}>
                <Link
                  href={href}
                  className="group flex items-center justify-center md:justify-start gap-2.5 px-2 sm:px-4 py-3.5 sm:py-4 text-[#222222] hover:text-[#000000] transition-colors"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5f5f5] text-[#111111] group-hover:bg-[#111111] group-hover:text-white transition-colors duration-200">
                    <Icon
                      className="w-[16px] h-[16px]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-[11.5px] sm:text-[12px] font-semibold leading-tight tracking-[0.01em] truncate">
                    {t[labelKey]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE FOOTER (< md) — Kompakt SHEIN-mobilstruktur
          ═══════════════════════════════════════════════════════════ */}
      <div className="md:hidden bg-[#f7f7f7] pb-[76px]">
        {/* Fällbara länksektioner */}
        <FooterMobileAccordions columns={translatedColumns} />

        {/* Sociala medier */}
        <div className="px-4 py-5 bg-white border-b border-[#ececec] text-center">
          <SectionHeading className="mb-3.5">{t.findUsOn}</SectionHeading>
          <FooterSocialIcons align="center" size="sm" />
        </div>

        {/* Nyhetsbrev */}
        <div className="px-4 py-6 bg-[#fafafa] border-b border-[#ececec]">
          <FooterNewsletter />
        </div>

        {/* Språk/valuta, juridiska länkar & copyright */}
        <div className="px-4 pt-5 pb-4 bg-[#f5f5f5] text-center">
          <div className="flex justify-center mb-4">
            <Link
              href="/"
              aria-label="Noweste"
              className="inline-flex text-[#111111] hover:opacity-75 transition-opacity"
            >
              <NowesteLogo className="h-[18px] w-auto" />
            </Link>
          </div>

          <div className="flex items-center justify-center mb-4">
            <FooterLocaleBadge />
          </div>

          <ul className="flex flex-wrap items-center justify-center gap-y-2 mb-3.5 text-[11.5px]">
            {translatedLegal.map((link) => (
              <li
                key={link.href + link.label}
                className="px-2.5 leading-none border-r border-[#d4d4d4] last:border-r-0"
              >
                <Link
                  href={link.href}
                  className="text-[#555555] hover:text-[#111111] underline underline-offset-2 transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <p className="text-[11px] text-[#767676]">
            © 2024–{year} Noweste. {t.allRightsReserved}.
          </p>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          TABLET & DESKTOP FOOTER (md+) — SHEIN-inspirerad 12-kolumnslayout
          Surfplatta (md..lg): 3 jämna kolumner ovanför sociala medier + nyhetsbrev
          Dator (lg+): 3 balanserade länkkolumner (7/12) + socialt/nyhetsbrev (5/12)
          ═══════════════════════════════════════════════════════════ */}
      <div className="hidden md:block">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-10 pt-10 lg:pt-14 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            {/* Vänster: 3 balanserade navigationskolumner (utan tomt kolumnhål) */}
            <nav
              aria-label="Sidfotslänkar"
              className="lg:col-span-7 grid grid-cols-3 gap-6 lg:gap-8"
            >
              {translatedColumns.map((col) => (
                <div key={col.title} className="min-w-0">
                  <SectionHeading className="mb-3.5">{col.title}</SectionHeading>
                  <ul className="space-y-2.5">
                    {col.links.map((link) => (
                      <li key={link.href + link.label}>
                        <Link
                          href={link.href}
                          className="inline-block text-[12.5px] leading-[1.5] text-[#555555] hover:text-[#111111] hover:underline underline-offset-4 transition-colors"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>

            {/* Höger: Sociala medier + Nyhetsbrev */}
            <aside className="lg:col-span-5 min-w-0 pt-6 border-t border-[#e8e8e8] lg:pt-0 lg:border-t-0 lg:border-l lg:border-[#e8e8e8] lg:pl-10">
              <div className="mb-6">
                <SectionHeading className="mb-3.5">{t.findUsOn}</SectionHeading>
                <FooterSocialIcons align="left" size="md" />
              </div>

              <div>
                <FooterNewsletter />
              </div>
            </aside>
          </div>

          {/* Nedre varumärkes-, juridik- & regionsrad */}
          <div className="mt-10 pt-6 border-t border-[#e6e6e6] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <Link
                href="/"
                aria-label="Noweste"
                className="inline-flex shrink-0 text-[#111111] hover:opacity-75 transition-opacity"
              >
                <NowesteLogo className="h-[18px] w-auto" />
              </Link>
              <div className="text-[12px] text-[#666666] space-y-2">
                <p>
                  © 2024–{year} Noweste. {t.allRightsReserved}.
                </p>
                <ul className="flex flex-wrap items-center gap-y-1.5">
                  {translatedLegal.map((link) => (
                    <li
                      key={link.href + link.label}
                      className="pr-3 mr-3 leading-none border-r border-[#cccccc] last:border-r-0 last:pr-0 last:mr-0"
                    >
                      <Link
                        href={link.href}
                        className="text-[#555555] hover:text-[#111111] underline underline-offset-2 transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center lg:justify-end shrink-0">
              <FooterLocaleBadge />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
