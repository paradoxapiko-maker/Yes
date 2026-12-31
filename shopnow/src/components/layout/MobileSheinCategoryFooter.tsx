"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronDown, CircleDollarSign, Globe } from "lucide-react";
import FooterNewsletter from "@/components/layout/FooterNewsletter";
import CountryFlag from "@/components/ui/CountryFlag";
import { CURRENCIES, LANGUAGES } from "@/lib/locales";
import type { UIStrings } from "@/lib/i18n";
import { useLocale } from "@/store/localeStore";

interface MobileSheinCategoryFooterProps {
  /** Optional callback (e.g. close drawer) triggered when a footer link is tapped */
  onLinkClick?: () => void;
  /** Extra bottom padding when rendered on full-page /kategorier above the fixed bottom nav */
  withBottomNavPadding?: boolean;
}

const NOWESTE_INFO_LINKS: Array<{ labelKey: keyof UIStrings; href: string }> = [
  { labelKey: "aboutNoweste", href: "/about" },
  { labelKey: "affiliateProgram", href: "/affiliate" },
  { labelKey: "careers", href: "/careers" },
  { labelKey: "press", href: "/press" },
];

const DIRECT_FOOTER_LINKS: Array<{ labelKey: keyof UIStrings; href: string }> = [
  { labelKey: "shippingInfo", href: "/shipping" },
  { labelKey: "returnsAndClaims", href: "/returns" },
  { labelKey: "myOrders", href: "/orders" },
  { labelKey: "faq", href: "/faq" },
  { labelKey: "contactUs", href: "/contact" },
  { labelKey: "privacyPolicy", href: "/privacy" },
  { labelKey: "cookiePolicy", href: "/cookies" },
  { labelKey: "termsOfUse", href: "/terms" },
];

const SOCIAL_LINKS: Array<{ label: string; href: string; icon: ReactNode }> = [
  {
    label: "Facebook",
    href: "https://facebook.com",
    icon: (
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    ),
  },
  {
    label: "Instagram",
    href: "https://instagram.com",
    icon: (
      <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
    ),
  },
  {
    label: "Snapchat",
    href: "https://snapchat.com",
    icon: (
      <path
        d="M12 3.2c-1.9 0-3.8.9-4.8 2.4-.7 1-.9 2.2-.8 3.4v.3c-.4.2-.9.3-1.3.1-.3-.1-.5 0-.6.3-.1.4.1.7.4.9.6.3 1.3.4 1.9.2-.1.4-.2.8-.4 1.1-.6 1-1.6 1.6-2.7 1.9-.3.1-.4.4-.3.7.3.9 1.5 1.1 2.3 1.3.2 0 .3.1.4.3.1.2 0 .5-.1.7-.1.2-.1.3 0 .4.1.1.3.1.5.1h.5c.6 0 1.2.2 1.7.5.8.5 1.7.7 2.5.7s1.7-.2 2.5-.7c.5-.3 1.1-.5 1.7-.5h.5c.2 0 .4 0 .5-.1.1-.1.1-.3 0-.4-.1-.2-.2-.5-.1-.7.1-.2.2-.3.4-.3.8-.2 2-.4 2.3-1.3.1-.3 0-.6-.3-.7-1.1-.3-2.1-.9-2.7-1.9-.2-.3-.3-.7-.4-1.1.6.2 1.3.1 1.9-.2.3-.2.5-.5.4-.9-.1-.3-.3-.4-.6-.3-.4.2-.9.1-1.3-.1v-.3c.1-1.2-.1-2.4-.8-3.4-1-1.5-2.9-2.4-4.8-2.4z"
        transform="translate(-1.8 -1.8) scale(1.15)"
      />
    ),
  },
  {
    label: "TikTok",
    href: "https://tiktok.com",
    icon: (
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    ),
  },
  {
    label: "Google",
    href: "https://google.com",
    icon: (
      <path d="M12.24 10.29v3.98h5.63c-.24 1.4-1.7 4.1-5.63 4.1-3.39 0-6.15-2.8-6.15-6.27s2.76-6.27 6.15-6.27c1.93 0 3.22.82 3.96 1.53l2.7-2.6C17.17 3.17 14.92 2 12.24 2 6.7 2 2.24 6.48 2.24 12s4.46 10 10 10c5.77 0 9.6-4.06 9.6-9.77 0-.66-.07-1.16-.16-1.66l-9.44-.28z" />
    ),
  },
];

/**
 * Mobilfooter i exakt SHEIN.se kategorimenystil (m.shein.se):
 * - 8px ljusgrå avdelare under kategorierna
 * - Valuta (SEK) & Språk (Svenska) med tunna ikoner och högerställda värden
 * - Fällbar "Noweste Info"-sektion + direkt synliga support- & policylänkar
 * - Nyhetsbrev, sociala medier, betalningsmetoder och copyright längst ned
 */
export default function MobileSheinCategoryFooter({
  onLinkClick,
  withBottomNavPadding = false,
}: MobileSheinCategoryFooterProps) {
  const {
    language,
    currency,
    languageOption,
    currencyOption,
    t,
    setLanguage,
    setCurrency,
  } = useLocale();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [newsletterOpen, setNewsletterOpen] = useState(false);
  const year = new Date().getFullYear();

  return (
    <footer
      aria-label="Sidfot i kategorimeny"
      className={`bg-white text-[#222222] ${
        withBottomNavPadding ? "pb-[76px] md:pb-8" : "pb-6"
      }`}
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      {/* 8px SHEIN-sektionsavdelare mellan kategorilista och footer */}
      <div className="h-[8px] bg-[#f5f5f5]" aria-hidden="true" />

      {/* Interaktiv Valuta- & Språkväljare med landsflaggor (exakt SHEIN m.shein.se struktur) */}
      <div className="divide-y divide-[#f2f2f2] border-b border-[#f0f0f0]">
        {/* Rad 1: Valuta */}
        <div>
          <button
            type="button"
            onClick={() => {
              setCurrencyOpen((v) => !v);
              setLanguageOpen(false);
            }}
            aria-expanded={currencyOpen}
            className="w-full min-h-[48px] px-4 flex items-center justify-between gap-3 text-left active:bg-[#f6f6f6] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CircleDollarSign
                className="w-[20px] h-[20px] text-[#222222] shrink-0"
                strokeWidth={1.55}
                aria-hidden="true"
              />
              <span className="text-[14px] font-normal text-[#222222] truncate">
                {t.currency}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <CountryFlag
                country={currencyOption.countryCode}
                className="w-[18px] h-[12px]"
              />
              <span className="text-[13px] font-normal text-[#888888]">
                {currency}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#999999] transition-transform duration-200 ${
                  currencyOpen ? "rotate-180 text-[#222222]" : ""
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>
          </button>

          <div className="shein-accordion-body" data-open={currencyOpen}>
            <div className="shein-accordion-inner">
              <ul className="bg-[#fafafa] px-4 py-1.5 divide-y divide-[#f0f0f0]">
                {CURRENCIES.map((cur) => {
                  const active = cur.code === currency;
                  return (
                    <li key={cur.code}>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrency(cur.code);
                          setCurrencyOpen(false);
                        }}
                        className={`w-full py-2.5 flex items-center justify-between text-[13px] cursor-pointer ${
                          active
                            ? "font-bold text-[#000000]"
                            : "text-[#444444]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <CountryFlag
                            country={cur.countryCode}
                            className="w-[20px] h-[14px]"
                          />
                          <span>{cur.label}</span>
                        </span>
                        {active && (
                          <Check
                            className="w-4 h-4 text-[#000000]"
                            strokeWidth={2.3}
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* Rad 2: Språk (byter automatiskt till respektive lands valuta) */}
        <div>
          <button
            type="button"
            onClick={() => {
              setLanguageOpen((v) => !v);
              setCurrencyOpen(false);
            }}
            aria-expanded={languageOpen}
            className="w-full min-h-[48px] px-4 flex items-center justify-between gap-3 text-left active:bg-[#f6f6f6] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Globe
                className="w-[20px] h-[20px] text-[#222222] shrink-0"
                strokeWidth={1.55}
                aria-hidden="true"
              />
              <span className="text-[14px] font-normal text-[#222222] truncate">
                {t.language}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <CountryFlag
                country={languageOption.countryCode}
                className="w-[18px] h-[12px]"
              />
              <span className="text-[13px] font-normal text-[#888888]">
                {languageOption.label}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#999999] transition-transform duration-200 ${
                  languageOpen ? "rotate-180 text-[#222222]" : ""
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>
          </button>

          <div className="shein-accordion-body" data-open={languageOpen}>
            <div className="shein-accordion-inner">
              <ul className="bg-[#fafafa] px-4 py-1.5 divide-y divide-[#f0f0f0]">
                {LANGUAGES.map((lang) => {
                  const active = lang.code === language;
                  return (
                    <li key={lang.code}>
                      <button
                        type="button"
                        onClick={() => {
                          setLanguage(lang.code);
                          setLanguageOpen(false);
                        }}
                        className={`w-full py-2.5 flex items-center justify-between gap-2 text-[13px] cursor-pointer ${
                          active
                            ? "font-bold text-[#000000]"
                            : "text-[#444444]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <CountryFlag
                            country={lang.countryCode}
                            className="w-[20px] h-[14px]"
                          />
                          <span className="truncate">{lang.label}</span>
                        </span>
                        <span className="inline-flex items-center gap-2 shrink-0">
                          <span className="text-[11.5px] font-normal text-[#888888]">
                            {lang.defaultCurrency}
                          </span>
                          {active && (
                            <Check
                              className="w-4 h-4 text-[#000000]"
                              strokeWidth={2.3}
                            />
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Noweste Info (fällbar) + direkta support-, policy- & kontolänkar (exakt SHEIN-layout) */}
      <nav aria-label="Noweste information och kundservice" className="px-4 py-3">
        {/* Fällbar Noweste Info-rubrik */}
        <div>
          <button
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            aria-expanded={infoOpen}
            className="w-full py-2.5 flex items-center justify-between text-left cursor-pointer active:opacity-70 transition-opacity"
          >
            <span className="text-[14px] font-bold text-[#222222]">
              {t.nowesteInfo}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#767676] transition-transform duration-200 ${
                infoOpen ? "rotate-180 text-[#222222]" : ""
              }`}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>

          <div className="shein-accordion-body" data-open={infoOpen}>
            <div className="shein-accordion-inner">
              <ul className="pl-2 pb-2 space-y-0.5">
                {NOWESTE_INFO_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onLinkClick}
                      className="block py-2 text-[13.5px] text-[#555555] active:text-[#000000]"
                    >
                      {t[link.labelKey]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Direkta länkar i ren vertikal SHEIN-rytm */}
        <ul className="mt-0.5 space-y-0.5">
          {DIRECT_FOOTER_LINKS.map((link) => (
            <li key={link.href + link.labelKey}>
              <Link
                href={link.href}
                onClick={onLinkClick}
                className="block py-2.5 text-[14px] font-normal text-[#222222] active:opacity-70 transition-opacity"
              >
                {t[link.labelKey]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Nyhetsbrev (fällbar för att hålla kategorimenyn lika ren som SHEIN.se) */}
      <div className="border-t border-[#f0f0f0] px-4 py-2">
        <button
          type="button"
          onClick={() => setNewsletterOpen((v) => !v)}
          aria-expanded={newsletterOpen}
          className="w-full py-2.5 flex items-center justify-between text-left cursor-pointer active:opacity-70 transition-opacity"
        >
          <span className="text-[14px] font-bold text-[#222222]">
            {t.newsletter}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#767676] transition-transform duration-200 ${
              newsletterOpen ? "rotate-180 text-[#222222]" : ""
            }`}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </button>
        <div className="shein-accordion-body" data-open={newsletterOpen}>
          <div className="shein-accordion-inner">
            <div className="pt-1 pb-3">
              <FooterNewsletter />
            </div>
          </div>
        </div>
      </div>

      {/* Hitta oss på + Vi accepterar + Copyright (ren vänsterställd SHEIN-stil) */}
      <div className="border-t border-[#f0f0f0] px-4 pt-4 pb-2 space-y-4">
        <div>
          <p className="text-[13px] font-bold text-[#222222] mb-2.5">
            {t.findUsOn}
          </p>
          <ul className="flex flex-wrap items-center gap-4">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  aria-label={s.label}
                  title={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shein-tap flex w-7 h-7 items-center justify-center text-[#222222] active:opacity-60 transition-opacity"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[19px] h-[19px]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    {s.icon}
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <p className="pt-1 text-[11px] text-[#888888]">
          ©2024-{year} Noweste {t.allRightsReserved}
        </p>
      </div>
    </footer>
  );
}
