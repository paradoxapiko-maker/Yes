"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import FooterNewsletter from "@/components/layout/FooterNewsletter";
import FooterMobileAccordions from "@/components/layout/FooterMobileAccordions";
import FooterSocialIcons from "@/components/layout/FooterSocialIcons";
import { FooterLocaleBadge } from "@/components/layout/SheinLocaleSelector";
import { useLocale } from "@/store/localeStore";
import type { UIStrings } from "@/lib/i18n";

/*
 * Sidfot anpassad efter SHEIN.com:s layout (tvårads 50/50-struktur i 1220px-container,
 * 3 länkkolumner med luftspalt, sociala medier + nyhetsbrev till höger,
 * samt copyright/juridik/region i nedre raden) med alla befintliga ikoner bevarade.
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

function SectionHeading({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={`text-[12px] font-bold uppercase leading-[1.15] text-[#222222] ${className}`}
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
      className="mt-auto bg-[#fafafa] text-[#666666]"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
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
          <div className="flex items-center justify-center mb-4">
            <FooterLocaleBadge />
          </div>

          <ul className="flex flex-wrap items-center justify-center gap-y-2 mb-3.5 text-[12px]">
            {translatedLegal.map((link) => (
              <li
                key={link.href + link.label}
                className="px-[10px] leading-[1.17] border-r border-[#cccccc] last:border-r-0"
              >
                <Link
                  href={link.href}
                  className="text-[#666666] hover:text-[#222222] underline transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <p className="text-[12px] text-[#666666]">
            ©2024–{year} Noweste {t.allRightsReserved}
          </p>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          TABLET & DESKTOP FOOTER (md+) — SHEIN.com 2-rads 50/50-layout
          1220px centrerad container (1200px innehåll), utan skiljelinjer:
          - Rad 1 vänster: 3 länkkolumner (3×25% + 25% luftspalt på dator)
          - Rad 1 höger: Hitta oss på -> Nyhetsbrev
          - Rad 2 vänster: Copyright + juridiska länkar med |-avdelare + landsväljare
          ═══════════════════════════════════════════════════════════ */}
      <div className="hidden md:block px-[10px] pt-10 lg:pt-[60px] pb-[20px]">
        <div className="max-w-[1220px] mx-auto px-[10px]">
          {/* Rad 1: Navigationskolumner (vänster 50%) + Socialt & nyhetsbrev (höger 50%) */}
          <article className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-[10px] gap-y-8">
            {/* Vänster: 3 kolumner à 25% på dator (fjärde kolumnen lämnas öppen som SHEIN:s luftspalt) */}
            <nav
              aria-label="Sidfotslänkar"
              className="grid grid-cols-3 lg:grid-cols-4 gap-y-6"
            >
              {translatedColumns.map((col) => (
                <div key={col.title} className="px-[10px] min-w-0">
                  <SectionHeading className="mb-[8px]">
                    {col.title}
                  </SectionHeading>
                  <ul>
                    {col.links.map((link) => (
                      <li key={link.href + link.label} className="leading-[2]">
                        <Link
                          href={link.href}
                          className="inline-block min-h-[24px] text-[12px] font-normal leading-[1.8] text-[#666666] hover:text-[#222222] transition-colors"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>

            {/* Höger: Sociala medier -> Nyhetsbrev */}
            <aside className="min-w-0 px-[10px] lg:px-0">
              <div className="flex flex-row flex-wrap items-start gap-x-[10px] mb-[20px]">
                <div>
                  <SectionHeading className="mb-[16px]">
                    {t.findUsOn}
                  </SectionHeading>
                  <FooterSocialIcons align="left" size="md" />
                </div>
              </div>

              <div className="mb-[20px]">
                <FooterNewsletter />
              </div>
            </aside>
          </article>

          {/* Rad 2: Copyright, juridik & land (vänster 50%) */}
          <article className="mt-[20px] grid grid-cols-1 lg:grid-cols-2 lg:gap-x-[10px] gap-y-5 items-start">
            <div className="lg:pr-[10px] text-[12px] text-[#666666]">
              <p className="pl-[10px] leading-[1.35]">
                ©2024–{year} Noweste {t.allRightsReserved}
              </p>
              <ul className="max-w-[520px] mt-[5px] flex flex-wrap items-center">
                {translatedLegal.map((link) => (
                  <li
                    key={link.href + link.label}
                    className="px-[10px] mb-[10px] leading-[1.17] border-r border-[#cccccc]"
                  >
                    <Link
                      href={link.href}
                      className="text-[12px] text-[#666666] underline hover:text-[#222222] transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li className="px-[10px] mb-[10px] leading-[1.17] inline-flex items-center">
                  <FooterLocaleBadge variant="inline" />
                </li>
              </ul>
            </div>
          </article>
        </div>
      </div>
    </footer>
  );
}
