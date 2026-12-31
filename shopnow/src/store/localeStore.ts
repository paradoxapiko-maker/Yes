"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  formatMoney,
  formatMoneyParts,
  getCurrencyOption,
  getLanguageOption,
  type CurrencyCode,
  type LanguageCode,
} from "@/lib/locales";
import { getUIStrings } from "@/lib/i18n";
import { translateCategoryLabel } from "@/lib/categoryI18n";

interface LocaleState {
  language: LanguageCode;
  currency: CurrencyCode;
  /** Changing language automatically switches currency to that country's currency (SHEIN.com behavior) */
  setLanguage: (language: LanguageCode) => void;
  /** Manual currency override */
  setCurrency: (currency: CurrencyCode) => void;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      language: DEFAULT_LANGUAGE,
      currency: DEFAULT_CURRENCY,
      setLanguage: (language) => {
        const langOpt = getLanguageOption(language);
        set({
          language: langOpt.code,
          currency: langOpt.defaultCurrency,
        });
      },
      setCurrency: (currency) => {
        const curOpt = getCurrencyOption(currency);
        set({ currency: curOpt.code });
      },
    }),
    {
      name: "nu75-locale-storage",
    }
  )
);

const subscribeNoop = () => () => {};

/**
 * SSR-safe hook returning active language, currency, UI strings, and price formatters.
 * Prevents hydration mismatches by returning defaults until client mount.
 */
export function useLocale() {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const storedLanguage = useLocaleStore((s) => s.language);
  const storedCurrency = useLocaleStore((s) => s.currency);
  const setLanguage = useLocaleStore((s) => s.setLanguage);
  const setCurrency = useLocaleStore((s) => s.setCurrency);

  const language: LanguageCode = mounted ? storedLanguage : DEFAULT_LANGUAGE;
  const currency: CurrencyCode = mounted ? storedCurrency : DEFAULT_CURRENCY;
  const languageOption = getLanguageOption(language);
  const currencyOption = getCurrencyOption(currency);
  const t = getUIStrings(language);

  const formatPrice = (amountInSek: number) =>
    formatMoney(amountInSek, currency, languageOption.numberLocale);

  const formatPriceParts = (amountInSek: number) =>
    formatMoneyParts(amountInSek, currency, languageOption.numberLocale);

  const translateCategory = (name: string) =>
    translateCategoryLabel(name, language);

  return {
    mounted,
    language,
    currency,
    languageOption,
    currencyOption,
    t,
    setLanguage,
    setCurrency,
    formatPrice,
    formatPriceParts,
    translateCategory,
  };
}
