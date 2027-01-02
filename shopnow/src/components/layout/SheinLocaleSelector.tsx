"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe, X } from "lucide-react";
import CountryFlag from "@/components/ui/CountryFlag";
import { CURRENCIES, LANGUAGES } from "@/lib/locales";
import { useLocale } from "@/store/localeStore";

/**
 * Keeps `<html lang="...">` synchronized with the active language.
 */
export function LocaleSync() {
  const { language } = useLocale();

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  return null;
}

/**
 * SHEIN.com Desktop Header Globe + Flag/Currency Popover.
 * Selecting a language automatically switches to that country's currency.
 */
export function DesktopSheinLocalePopover() {
  const {
    language,
    currency,
    languageOption,
    currencyOption,
    t,
    setLanguage,
    setCurrency,
  } = useLocale();
  const [open, setOpen] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setCurrencyDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        setOpen(false);
        setCurrencyDropdownOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`${t.regionAndCurrency}: ${languageOption.label} (${currency})`}
        title={`${languageOption.label} · ${currency}`}
        className="flex h-9 items-center gap-1.5 px-1.5 text-[#222222] hover:text-[#000000] transition-colors cursor-pointer shein-tap"
      >
        <Globe className="h-[19px] w-[19px] shrink-0" strokeWidth={1.65} />
        <CountryFlag
          country={languageOption.countryCode}
          className="w-[18px] h-[12px]"
        />
        <span className="text-[11.5px] font-semibold leading-none tracking-tight text-[#222222]">
          {currency}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-full pt-1.5 z-50">
          <div className="w-[296px] bg-white border border-[#e5e5e5] shadow-[0_10px_30px_rgba(0,0,0,0.14)] p-4 text-[#222222]">
            {/* Section 1: Currency Selector (SHEIN dropdown) */}
            <div className="mb-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] mb-1.5">
                {t.currency}
              </p>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCurrencyDropdownOpen((v) => !v)}
                  className="w-full h-[36px] px-3 border border-[#d6d6d6] hover:border-[#222222] bg-white flex items-center justify-between text-[12.5px] text-[#222222] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <CountryFlag
                      country={currencyOption.countryCode}
                      className="w-[18px] h-[12px]"
                    />
                    <span className="font-semibold">{currencyOption.label}</span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#666666] transition-transform ${
                      currencyDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {currencyDropdownOpen && (
                  <ul className="absolute left-0 right-0 top-full mt-1 z-20 bg-white border border-[#e5e5e5] shadow-[0_6px_18px_rgba(0,0,0,0.12)] py-1 max-h-[200px] overflow-y-auto">
                    {CURRENCIES.map((cur) => {
                      const active = cur.code === currency;
                      return (
                        <li key={cur.code}>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrency(cur.code);
                              setCurrencyDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-2 flex items-center justify-between text-[12.5px] hover:bg-[#f6f6f6] cursor-pointer ${
                              active
                                ? "font-bold text-[#000000] bg-[#fafafa]"
                                : "text-[#444444]"
                            }`}
                          >
                            <span className="inline-flex items-center gap-2">
                              <CountryFlag
                                country={cur.countryCode}
                                className="w-[18px] h-[12px]"
                              />
                              <span>{cur.label}</span>
                            </span>
                            {active && (
                              <Check
                                className="h-3.5 w-3.5 text-[#000000]"
                                strokeWidth={2.4}
                              />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Section 2: Language Selector with Country Flags (auto-switches currency) */}
            <div className="pt-3 border-t border-[#f0f0f0]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] mb-2">
                {t.language}
              </p>
              <ul className="max-h-[248px] overflow-y-auto divide-y divide-[#f6f6f6] -mx-1">
                {LANGUAGES.map((lang) => {
                  const active = lang.code === language;
                  return (
                    <li key={lang.code}>
                      <button
                        type="button"
                        onClick={() => {
                          setLanguage(lang.code);
                          setCurrencyDropdownOpen(false);
                        }}
                        className={`w-full px-2 py-2 flex items-center justify-between gap-2 text-left text-[12.5px] hover:bg-[#f6f6f6] transition-colors cursor-pointer ${
                          active
                            ? "font-bold text-[#000000] bg-[#fafafa]"
                            : "text-[#333333]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <CountryFlag
                            country={lang.countryCode}
                            className="w-[20px] h-[14px]"
                          />
                          <span className="truncate">{lang.label}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-normal text-[#888888]">
                            {lang.defaultCurrency}
                          </span>
                          {active && (
                            <Check
                              className="h-3.5 w-3.5 text-[#000000]"
                              strokeWidth={2.5}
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
      )}
    </div>
  );
}

/**
 * Interactive Footer Region/Flag/Currency trigger with SHEIN modal picker.
 */
export function FooterLocaleBadge({
  variant = "pill",
}: {
  variant?: "pill" | "inline";
} = {}) {
  const {
    language,
    currency,
    languageOption,
    t,
    setLanguage,
    setCurrency,
  } = useLocale();
  const [modalOpen, setModalOpen] = useState(false);

  const triggerClassName =
    variant === "inline"
      ? "shein-tap inline-flex items-center gap-1.5 text-[12px] leading-[1.17] font-normal text-black/80 hover:text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222] focus-visible:ring-offset-2 transition-colors cursor-pointer"
      : "shein-tap inline-flex items-center gap-2 rounded-full border border-[#dcdcdc] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#222222] hover:border-[#111111] hover:text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 transition-colors cursor-pointer";

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className={triggerClassName}
        aria-label={`${t.regionAndCurrency}: ${languageOption.countryName} (${currency})`}
      >
        <CountryFlag
          country={languageOption.countryCode}
          className="w-[18px] h-[12px]"
        />
        <span className={variant === "inline" ? "underline" : undefined}>
          {languageOption.countryName} ({currency})
        </span>
        <ChevronDown
          className="w-3.5 h-3.5 text-[#666666]"
          strokeWidth={1.9}
          aria-hidden="true"
        />
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.regionAndCurrency}
          onClick={() => setModalOpen(false)}
        >
          <div
            className="relative w-full max-w-[420px] bg-white p-5 sm:p-6 text-[#222222] shadow-[0_12px_36px_rgba(0,0,0,0.18)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#efefef]">
              <h3 className="text-[15px] font-bold uppercase tracking-wide text-[#222222]">
                {t.regionAndCurrency}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Stäng"
                className="text-[#666666] hover:text-[#000000] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#666666] mb-2">
                {t.language}
              </p>
              <div className="grid grid-cols-2 gap-2 max-h-[240px] overflow-y-auto pr-0.5">
                {LANGUAGES.map((lang) => {
                  const active = lang.code === language;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguage(lang.code)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 border text-left text-[12px] transition-colors cursor-pointer ${
                        active
                          ? "border-[#222222] bg-[#fafafa] font-bold text-[#000000]"
                          : "border-[#e5e5e5] bg-white text-[#333333] hover:border-[#999999]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <CountryFlag
                          country={lang.countryCode}
                          className="w-[18px] h-[12px]"
                        />
                        <span className="truncate">{lang.label}</span>
                      </span>
                      <span className="text-[10.5px] font-normal text-[#888888] shrink-0">
                        {lang.defaultCurrency}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#f0f0f0]">
              <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#666666] mb-2">
                {t.currency}
              </p>
              <div className="flex flex-wrap gap-2">
                {CURRENCIES.map((cur) => {
                  const active = cur.code === currency;
                  return (
                    <button
                      key={cur.code}
                      type="button"
                      onClick={() => setCurrency(cur.code)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[12px] transition-colors cursor-pointer ${
                        active
                          ? "border-[#222222] bg-[#222222] text-white font-bold"
                          : "border-[#e5e5e5] bg-white text-[#333333] hover:border-[#222222]"
                      }`}
                    >
                      <CountryFlag
                        country={cur.countryCode}
                        className="w-[16px] h-[11px]"
                      />
                      <span>{cur.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
