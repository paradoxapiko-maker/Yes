"use client";

import type { UIStrings } from "@/lib/i18n";
import { useLocale } from "@/store/localeStore";

/**
 * Tiny client helper allowing Server Components to render reactive translated UI text.
 */
export function T({ k }: { k: keyof UIStrings }) {
  const { t } = useLocale();
  return <>{t[k]}</>;
}

/**
 * Tiny client helper allowing Server Components to render translated category names.
 */
export function TCat({ name }: { name: string }) {
  const { translateCategory } = useLocale();
  return <>{translateCategory(name)}</>;
}
