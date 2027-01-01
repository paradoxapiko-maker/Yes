"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import FooterNewsletter from "@/components/layout/FooterNewsletter";
import FooterMobileAccordions from "@/components/layout/FooterMobileAccordions";
import { FooterLocaleBadge } from "@/components/layout/SheinLocaleSelector";
import { useLocale } from "@/store/localeStore";
import type { UIStrings } from "@/lib/i18n";

/*
 * Sidfot i SHEIN-stil (shein.se desktop + m.shein.se mobil) med full flerspråksstöd.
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

/* Monokroma sociala ikoner (outline) i sidfoten */
const SOCIAL_LINKS: Array<{
  label: string;
  href: string;
  viewBox: string;
  icon: ReactNode;
}> = [
  {
    label: "Facebook",
    href: "https://facebook.com",
    viewBox: "0 0 44 44",
    icon: (
      <path
        d="M11.1273 18.6C9.36731 18.6 9 18.9455 9 20.6V23.6001C9 25.2548 9.36731 25.6001 11.1273 25.6001H15.3818V37.6001C15.3818 39.2547 15.7491 39.6001 17.5091 39.6001H21.7636C23.5237 39.6001 23.8909 39.2547 23.8909 37.6001V25.6001H28.6681C30.0029 25.6001 30.3469 25.3562 30.7136 24.1496L31.6253 21.1496C32.2533 19.0826 31.8663 18.6 29.5798 18.6H23.8909V13.6001C23.8909 12.4955 24.8432 11.6001 26.0181 11.6001H32.0728C33.8326 11.6001 34.2 11.2548 34.2 9.60009V5.6001C34.2 3.94543 33.8326 3.6001 32.0728 3.6001H26.0181C20.1438 3.6001 15.3818 8.07726 15.3818 13.6001V18.6H11.1273Z"
        strokeWidth="2.7"
        strokeLinejoin="round"
        stroke="#161616"
      />
    ),
  },
  {
    label: "Instagram",
    href: "https://instagram.com",
    viewBox: "0 0 24 24",
    icon: (
      <>
        <path
          d="M12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5Z"
          strokeWidth="1.5"
          strokeLinejoin="round"
          stroke="#141B34"
        />
        <path
          d="M16.5 12C16.5 14.4853 14.4853 16.5 12 16.5C9.51472 16.5 7.5 14.4853 7.5 12C7.5 9.51472 9.51472 7.5 12 7.5C14.4853 7.5 16.5 9.51472 16.5 12Z"
          strokeWidth="1.5"
          stroke="#141B34"
        />
        <path
          d="M17.5078 6.5L17.4988 6.5"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="#141B34"
        />
      </>
    ),
  },
  {
    label: "Snapchat",
    href: "https://snapchat.com",
    viewBox: "0 0 24 24",
    icon: (
      <>
        <path
          d="M12 2C9.00416 2 6.57556 4.42861 6.57556 7.42444C6.57556 12.1722 6.33889 14.5456 2 16.4444C4.22222 17 4.77778 17.5556 5.33333 19.7778C9.22222 19.7778 9.77778 22 12 22C14.2222 22 14.7778 19.7778 18.6667 19.7778C19.2222 17.5556 19.7778 17 22 16.4444C17.6611 14.5456 17.4244 12.1722 17.4244 7.42444C17.4244 4.42861 14.9958 2 12 2Z"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="#141B34"
        />
        <path
          d="M2 16C5.82356 13.9171 5.82356 11.9503 2.95589 9"
          strokeWidth="1.5"
          strokeLinecap="round"
          stroke="#141B34"
        />
        <path
          d="M22 16C18.1764 13.9171 18.1764 11.9503 21.0441 9"
          strokeWidth="1.5"
          strokeLinecap="round"
          stroke="#141B34"
        />
      </>
    ),
  },
  {
    label: "TikTok",
    href: "https://tiktok.com",
    viewBox: "0 0 24 24",
    icon: (
      <>
        <path
          d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z"
          strokeWidth="1.5"
          strokeLinejoin="round"
          stroke="#141B34"
        />
        <path
          d="M10.5359 11.0075C9.71585 10.8916 7.84666 11.0834 6.93011 12.7782C6.01355 14.4729 6.9373 16.2368 7.51374 16.9069C8.08298 17.5338 9.89226 18.721 11.8114 17.5619C12.0819 17.3985 12.3902 17.2588 12.7295 16.7558C13.5133 15.5938 13.5457 14.1026 13.5333 12.7009L13.4738 5.98145C13.3441 6.95419 14.4186 9.23575 17.478 9.5057"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="#141B34"
        />
      </>
    ),
  },
  {
    label: "Google",
    href: "https://google.com",
    viewBox: "0 0 24 24",
    icon: (
      <>
        <circle cx="12" cy="12" r="10" strokeWidth="1.5" stroke="#141B34" />
        <path
          d="M12 12H17C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C13.3807 7 14.6307 7.55964 15.5355 8.46447"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="#141B34"
        />
      </>
    ),
  },
];

function PolicyTitle({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3 className={`text-xs font-bold uppercase text-[#222] ${className}`}>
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
      className="mt-auto bg-[#fafafa] text-[#666] border-t border-[#efefef]"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      {/* ═══════════════════════════════════════════════════════════
          MOBILE FOOTER (< lg) — SHEIN.com exact category-menu footer
          Accordions -> Social -> Newsletter -> Payment -> Region & Legal
          ═══════════════════════════════════════════════════════════ */}
      <div className="lg:hidden bg-[#f7f7f7] pb-[76px] md:pb-8">
        {/* Collapsible Accordion Link Sections (SHEIN white rows) */}
        <div className="bg-white">
          <FooterMobileAccordions columns={translatedColumns} />
        </div>

        {/* Social Media Icons (centered, flat monochrome SHEIN style) */}
        <div className="px-4 pt-5 pb-4 bg-white border-b border-[#efefef] text-center">
          <PolicyTitle className="mb-3 tracking-[0.06em] text-[11.5px]">
            {t.findUsOn}
          </PolicyTitle>
          <ul className="flex flex-wrap items-center justify-center gap-4">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  aria-label={s.label}
                  title={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shein-tap flex w-8 h-8 items-center justify-center text-[#222222] active:opacity-60 transition-opacity"
                >
                  <svg
                    viewBox={s.viewBox}
                    className="w-[22px] h-[22px]"
                    fill="none"
                    aria-hidden="true"
                  >
                    {s.icon}
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Compact SHEIN Newsletter block */}
        <div className="px-4 py-5 bg-[#fafafa] border-b border-[#efefef]">
          <FooterNewsletter />
        </div>

        {/* Region, Legal Links & Copyright (centered) */}
        <div className="px-4 pt-4 pb-3 bg-[#f7f7f7] text-center text-[11px] text-[#767676]">
          <div className="flex items-center justify-center mb-3">
            <FooterLocaleBadge />
          </div>

          <ul className="flex flex-wrap items-center justify-center gap-y-2 mb-3">
            {translatedLegal.map((link) => (
              <li
                key={link.href + link.label}
                className="px-2 leading-none border-r border-[#d4d4d4] last:border-r-0"
              >
                <Link href={link.href} className="underline text-[#666666]">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <p className="text-[10.5px] text-[#888888]">
            ©2024-{year} Noweste {t.allRightsReserved}
          </p>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          DESKTOP FOOTER (lg+) — Preserved SHEIN.se 1440px structure
          ═══════════════════════════════════════════════════════════ */}
      <div className="hidden lg:block pt-[60px] pb-5">
        <div className="max-w-[1220px] mx-auto px-[10px]">
          {/* Övre band */}
          <article className="flex flex-row">
            {/* Vänster: länkkolumner */}
            <nav
              aria-label="Sidfotslänkar"
              className="basis-1/2 shrink-0 grid grid-cols-4 gap-y-8"
            >
              {translatedColumns.map((col) => (
                <div key={col.title} className="px-[10px]">
                  <PolicyTitle className="mb-2">{col.title}</PolicyTitle>
                  <ul>
                    {col.links.map((link) => (
                      <li key={link.href + link.label}>
                        <Link
                          href={link.href}
                          className="block min-h-6 text-xs leading-[1.8] text-[#666] hover:text-[#222] transition-colors"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>

            {/* Höger: sociala medier, nyhetsbrev, betalning */}
            <aside className="basis-1/2 ml-[10px] min-w-0">
              <div className="mb-5">
                <PolicyTitle className="mb-4">{t.findUsOn}</PolicyTitle>
                <ul className="flex flex-wrap gap-x-[10px] gap-y-2">
                  {SOCIAL_LINKS.map((s) => (
                    <li key={s.label}>
                      <a
                        href={s.href}
                        aria-label={s.label}
                        title={s.label}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shein-tap flex w-[30px] h-[30px] items-center justify-center text-black hover:opacity-70 transition-opacity"
                      >
                        <svg
                          viewBox={s.viewBox}
                          className="w-[24px] h-[24px]"
                          fill="none"
                          aria-hidden="true"
                        >
                          {s.icon}
                        </svg>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mb-[30px]">
                <FooterNewsletter />
              </div>
            </aside>
          </article>

          {/* Nedre band */}
          <article className="mt-5 flex flex-row">
            <div className="basis-1/2 text-xs">
              <p className="pl-[10px] mb-[6px] text-[#666]">
                ©2024-{year} Noweste {t.allRightsReserved}
              </p>
              <ul className="flex flex-wrap max-w-[520px]">
                {translatedLegal.map((link) => (
                  <li
                    key={link.href + link.label}
                    className="px-[10px] mb-[10px] leading-none border-r border-[#ccc]"
                  >
                    <Link
                      href={link.href}
                      className="text-[#666] underline hover:text-[#222] transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li className="px-[10px] mb-[10px] leading-none flex items-center">
                  <FooterLocaleBadge />
                </li>
              </ul>
            </div>
          </article>
        </div>
      </div>
    </footer>
  );
}
