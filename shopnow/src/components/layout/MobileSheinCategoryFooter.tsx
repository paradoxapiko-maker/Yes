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
                    viewBox={s.viewBox}
                    className="w-[21px] h-[21px]"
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

        <p className="pt-1 text-[11px] text-[#888888]">
          ©2024-{year} Noweste {t.allRightsReserved}
        </p>
      </div>
    </footer>
  );
}
