export type LanguageCode =
  | "sv"
  | "en-US"
  | "en-GB"
  | "nb"
  | "da"
  | "fi"
  | "de"
  | "fr"
  | "es"
  | "nl"
  | "pl";

export type CurrencyCode =
  | "SEK"
  | "USD"
  | "GBP"
  | "NOK"
  | "DKK"
  | "EUR"
  | "PLN";

export type CountryCode =
  | "SE"
  | "US"
  | "GB"
  | "NO"
  | "DK"
  | "FI"
  | "DE"
  | "FR"
  | "ES"
  | "NL"
  | "PL";

export interface LanguageOption {
  code: LanguageCode;
  /** Native display name shown in the language selector */
  label: string;
  /** Country name in that language */
  countryName: string;
  /** ISO country code for the flag */
  countryCode: CountryCode;
  /** Default currency automatically selected when this language is chosen */
  defaultCurrency: CurrencyCode;
  /** BCP 47 locale for number formatting */
  numberLocale: string;
}

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  /** Representative flag for the currency selector */
  countryCode: CountryCode;
  label: string;
  /** Conversion rate from base SEK (1 SEK = rateFromSek units) */
  rateFromSek: number;
  symbolPosition: "prefix" | "suffix";
  decimals: number;
  numberLocale: string;
}

export const LANGUAGES: LanguageOption[] = [
  {
    code: "sv",
    label: "Svenska",
    countryName: "Sverige",
    countryCode: "SE",
    defaultCurrency: "SEK",
    numberLocale: "sv-SE",
  },
  {
    code: "en-US",
    label: "English (US)",
    countryName: "United States",
    countryCode: "US",
    defaultCurrency: "USD",
    numberLocale: "en-US",
  },
  {
    code: "en-GB",
    label: "English (UK)",
    countryName: "United Kingdom",
    countryCode: "GB",
    defaultCurrency: "GBP",
    numberLocale: "en-GB",
  },
  {
    code: "nb",
    label: "Norsk",
    countryName: "Norge",
    countryCode: "NO",
    defaultCurrency: "NOK",
    numberLocale: "nb-NO",
  },
  {
    code: "da",
    label: "Dansk",
    countryName: "Danmark",
    countryCode: "DK",
    defaultCurrency: "DKK",
    numberLocale: "da-DK",
  },
  {
    code: "fi",
    label: "Suomi",
    countryName: "Suomi",
    countryCode: "FI",
    defaultCurrency: "EUR",
    numberLocale: "fi-FI",
  },
  {
    code: "de",
    label: "Deutsch",
    countryName: "Deutschland",
    countryCode: "DE",
    defaultCurrency: "EUR",
    numberLocale: "de-DE",
  },
  {
    code: "fr",
    label: "Français",
    countryName: "France",
    countryCode: "FR",
    defaultCurrency: "EUR",
    numberLocale: "fr-FR",
  },
  {
    code: "es",
    label: "Español",
    countryName: "España",
    countryCode: "ES",
    defaultCurrency: "EUR",
    numberLocale: "es-ES",
  },
  {
    code: "nl",
    label: "Nederlands",
    countryName: "Nederland",
    countryCode: "NL",
    defaultCurrency: "EUR",
    numberLocale: "nl-NL",
  },
  {
    code: "pl",
    label: "Polski",
    countryName: "Polska",
    countryCode: "PL",
    defaultCurrency: "PLN",
    numberLocale: "pl-PL",
  },
];

export const CURRENCIES: CurrencyOption[] = [
  {
    code: "SEK",
    symbol: "kr",
    countryCode: "SE",
    label: "SEK / kr",
    rateFromSek: 1,
    symbolPosition: "suffix",
    decimals: 0,
    numberLocale: "sv-SE",
  },
  {
    code: "USD",
    symbol: "$",
    countryCode: "US",
    label: "USD / $",
    rateFromSek: 0.095,
    symbolPosition: "prefix",
    decimals: 2,
    numberLocale: "en-US",
  },
  {
    code: "GBP",
    symbol: "£",
    countryCode: "GB",
    label: "GBP / £",
    rateFromSek: 0.075,
    symbolPosition: "prefix",
    decimals: 2,
    numberLocale: "en-GB",
  },
  {
    code: "EUR",
    symbol: "€",
    countryCode: "DE",
    label: "EUR / €",
    rateFromSek: 0.088,
    symbolPosition: "suffix",
    decimals: 2,
    numberLocale: "de-DE",
  },
  {
    code: "NOK",
    symbol: "kr",
    countryCode: "NO",
    label: "NOK / kr",
    rateFromSek: 1.02,
    symbolPosition: "suffix",
    decimals: 0,
    numberLocale: "nb-NO",
  },
  {
    code: "DKK",
    symbol: "kr",
    countryCode: "DK",
    label: "DKK / kr",
    rateFromSek: 0.65,
    symbolPosition: "suffix",
    decimals: 0,
    numberLocale: "da-DK",
  },
  {
    code: "PLN",
    symbol: "zł",
    countryCode: "PL",
    label: "PLN / zł",
    rateFromSek: 0.38,
    symbolPosition: "suffix",
    decimals: 2,
    numberLocale: "pl-PL",
  },
];

export const DEFAULT_LANGUAGE: LanguageCode = "sv";
export const DEFAULT_CURRENCY: CurrencyCode = "SEK";

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function getCurrencyOption(code: CurrencyCode): CurrencyOption {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function convertFromSek(amountInSek: number, currency: CurrencyCode): number {
  const opt = getCurrencyOption(currency);
  const converted = amountInSek * opt.rateFromSek;
  if (opt.decimals === 0) {
    return Math.round(converted);
  }
  return Math.round(converted * 100) / 100;
}

export function formatMoneyParts(
  amountInSek: number,
  currency: CurrencyCode,
  numberLocale?: string
): {
  prefix: string;
  number: string;
  suffix: string;
  full: string;
} {
  const opt = getCurrencyOption(currency);
  const converted = convertFromSek(amountInSek, currency);
  const locale = numberLocale ?? opt.numberLocale;
  const formattedNumber = converted.toLocaleString(locale, {
    minimumFractionDigits: opt.decimals,
    maximumFractionDigits: opt.decimals,
  });

  if (opt.symbolPosition === "prefix") {
    return {
      prefix: opt.symbol,
      number: formattedNumber,
      suffix: "",
      full: `${opt.symbol}${formattedNumber}`,
    };
  }

  return {
    prefix: "",
    number: formattedNumber,
    suffix: opt.symbol,
    full: `${formattedNumber} ${opt.symbol}`,
  };
}

export function formatMoney(
  amountInSek: number,
  currency: CurrencyCode,
  numberLocale?: string
): string {
  return formatMoneyParts(amountInSek, currency, numberLocale).full;
}
