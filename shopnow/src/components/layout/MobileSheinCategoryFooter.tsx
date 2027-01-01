"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  CircleDollarSign,
  Globe,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import FooterNewsletter from "@/components/layout/FooterNewsletter";
import FooterSocialIcons from "@/components/layout/FooterSocialIcons";
import NowesteLogo from "@/components/layout/NowesteLogo";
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
  { labelKey: "myAccount", href: "/konto" },
  { labelKey: "wishlist", href: "/wishlist" },
  { labelKey: "faq", href: "/faq" },
  { labelKey: "contactUs", href: "/contact" },
  { labelKey: "privacyPolicy", href: "/privacy" },
  { labelKey: "cookiePolicy", href: "/cookies" },
  { labelKey: "termsOfUse", href: "/terms" },
];

const MOBILE_TRUST_ITEMS: Array<{
  labelKey: keyof UIStrings;
  href: string;
  Icon: typeof Truck;
}> = [
  { labelKey: "shippingInfo", href: "/shipping", Icon: Truck },
  { labelKey: "returnsAndClaims", href: "/returns", Icon: RotateCcw },
  { labelKey: "dataProtected", href: "/privacy", Icon: ShieldCheck },
  { labelKey: "customerService", href: "/contact", Icon: Headphones },
];

/**
 * Mobilfooter i SHEIN-inspirerad kategorimenystil:
 * - Service- och trygghetsikoner med direkta länkar
 * - Valuta & Språk med skarpa SVG-flaggor och interaktiva listor
 * - Fällbar "Noweste Info"-sektion + fullständiga support-, konto- & policylänkar
 * - Nyhetsbrev, etablerade sociala SVG-ikoner och varumärkesrad längst ned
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
      {/* 8px sektionsavdelare mellan kategorilista och footer */}
      <div className="h-[8px] bg-[#f4f4f4]" aria-hidden="true" />

      {/* Snabblänkar med enhetliga Lucide-ikoner */}
      <ul className="grid grid-cols-2 border-b border-[#efefef] bg-[#fcfcfc]">
        {MOBILE_TRUST_ITEMS.map(({ labelKey, href, Icon }, idx) => (
          <li
            key={href + labelKey}
            className={`${idx % 2 === 0 ? "border-r border-[#efefef]" : ""} ${
              idx < 2 ? "border-b border-[#efefef]" : ""
            }`}
          >
            <Link
              href={href}
              onClick={onLinkClick}
              className="flex items-center gap-2.5 px-3.5 py-3 text-[#222222] active:bg-[#f2f2f2] transition-colors"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f2f2f2] text-[#111111]">
                <Icon
                  className="w-[14px] h-[14px]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
              <span className="text-[11.5px] font-semibold leading-tight truncate">
                {t[labelKey]}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* Interaktiv Valuta- & Språkväljare med landsflaggor */}
      <div className="divide-y divide-[#f0f0f0] border-b border-[#ececec]">
        {/* Rad 1: Valuta */}
        <div>
          <button
            type="button"
            onClick={() => {
              setCurrencyOpen((v) => !v);
              setLanguageOpen(false);
            }}
            aria-expanded={currencyOpen}
            className="w-full min-h-[50px] px-4 flex items-center justify-between gap-3 text-left active:bg-[#f6f6f6] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CircleDollarSign
                className="w-[19px] h-[19px] text-[#111111] shrink-0"
                strokeWidth={1.65}
                aria-hidden="true"
              />
              <span className="text-[13.5px] font-medium text-[#111111] truncate">
                {t.currency}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <CountryFlag
                country={currencyOption.countryCode}
                className="w-[18px] h-[12px]"
              />
              <span className="text-[12.5px] font-medium text-[#666666]">
                {currency}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#888888] transition-transform duration-200 ${
                  currencyOpen ? "rotate-180 text-[#111111]" : ""
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>
          </button>

          <div className="shein-accordion-body" data-open={currencyOpen}>
            <div className="shein-accordion-inner">
              <ul className="bg-[#fafafa] px-4 py-1.5 divide-y divide-[#efefef]">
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
                        className={`w-full min-h-[42px] flex items-center justify-between text-[13px] cursor-pointer ${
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
                            className="w-4 h-4 text-[#111111]"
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
            className="w-full min-h-[50px] px-4 flex items-center justify-between gap-3 text-left active:bg-[#f6f6f6] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Globe
                className="w-[19px] h-[19px] text-[#111111] shrink-0"
                strokeWidth={1.65}
                aria-hidden="true"
              />
              <span className="text-[13.5px] font-medium text-[#111111] truncate">
                {t.language}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <CountryFlag
                country={languageOption.countryCode}
                className="w-[18px] h-[12px]"
              />
              <span className="text-[12.5px] font-medium text-[#666666]">
                {languageOption.label}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#888888] transition-transform duration-200 ${
                  languageOpen ? "rotate-180 text-[#111111]" : ""
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>
          </button>

          <div className="shein-accordion-body" data-open={languageOpen}>
            <div className="shein-accordion-inner">
              <ul className="bg-[#fafafa] px-4 py-1.5 divide-y divide-[#efefef]">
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
                        className={`w-full min-h-[42px] flex items-center justify-between gap-2 text-[13px] cursor-pointer ${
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
                          <span className="text-[11.5px] font-normal text-[#767676]">
                            {lang.defaultCurrency}
                          </span>
                          {active && (
                            <Check
                              className="w-4 h-4 text-[#111111]"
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

      {/* Noweste Info (fällbar) + direkta support-, konto- & policylänkar */}
      <nav aria-label="Noweste information och kundservice" className="px-4 py-2">
        <div>
          <button
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            aria-expanded={infoOpen}
            className="w-full min-h-[46px] flex items-center justify-between text-left cursor-pointer active:opacity-70 transition-opacity"
          >
            <span className="text-[12.5px] font-bold uppercase tracking-[0.07em] text-[#111111]">
              {t.nowesteInfo}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#767676] transition-transform duration-200 ${
                infoOpen ? "rotate-180 text-[#111111]" : ""
              }`}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>

          <div className="shein-accordion-body" data-open={infoOpen}>
            <div className="shein-accordion-inner">
              <ul className="pl-2.5 pb-2 space-y-0.5 border-l-2 border-[#efefef]">
                {NOWESTE_INFO_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onLinkClick}
                      className="flex min-h-[40px] items-center text-[13.5px] text-[#555555] hover:text-[#111111] active:text-[#000000] transition-colors"
                    >
                      {t[link.labelKey]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <ul className="divide-y divide-[#f5f5f5]">
          {DIRECT_FOOTER_LINKS.map((link) => (
            <li key={link.href + link.labelKey}>
              <Link
                href={link.href}
                onClick={onLinkClick}
                className="flex min-h-[44px] items-center text-[13.5px] font-normal text-[#222222] hover:text-[#000000] active:opacity-70 transition-opacity"
              >
                {t[link.labelKey]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Nyhetsbrev (fällbar) */}
      <div className="border-t border-[#ececec] px-4 py-2">
        <button
          type="button"
          onClick={() => setNewsletterOpen((v) => !v)}
          aria-expanded={newsletterOpen}
          className="w-full min-h-[46px] flex items-center justify-between text-left cursor-pointer active:opacity-70 transition-opacity"
        >
          <span className="text-[12.5px] font-bold uppercase tracking-[0.07em] text-[#111111]">
            {t.newsletter}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#767676] transition-transform duration-200 ${
              newsletterOpen ? "rotate-180 text-[#111111]" : ""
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

      {/* Hitta oss på + Noweste-logotyp & Copyright */}
      <div className="border-t border-[#ececec] bg-[#fafafa] px-4 pt-5 pb-4 space-y-4">
        <div>
          <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#111111] mb-3">
            {t.findUsOn}
          </p>
          <FooterSocialIcons align="left" size="sm" />
        </div>

        <div className="pt-2 border-t border-[#ececec] flex flex-col gap-2">
          <Link
            href="/"
            onClick={onLinkClick}
            aria-label="Noweste"
            className="inline-flex w-fit text-[#111111] hover:opacity-75 transition-opacity"
          >
            <NowesteLogo className="h-[16px] w-auto" />
          </Link>
          <p className="text-[11px] text-[#767676]">
            © 2024–{year} Noweste. {t.allRightsReserved}.
          </p>
        </div>
      </div>
    </footer>
  );
}
