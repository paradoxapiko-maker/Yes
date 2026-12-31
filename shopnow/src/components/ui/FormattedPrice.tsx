"use client";

import { useLocale } from "@/store/localeStore";

export function FormattedPrice({
  amount,
  className,
}: {
  amount: number;
  className?: string;
}) {
  const { formatPrice } = useLocale();
  return <span className={className}>{formatPrice(amount)}</span>;
}

export function FormattedPriceParts({
  amount,
  numberClassName = "",
  symbolClassName = "",
}: {
  amount: number;
  numberClassName?: string;
  symbolClassName?: string;
}) {
  const { formatPriceParts } = useLocale();
  const parts = formatPriceParts(amount);

  return (
    <>
      {parts.prefix && <span className={symbolClassName}>{parts.prefix}</span>}
      <span className={numberClassName}>{parts.number}</span>
      {parts.suffix && (
        <span className={`${symbolClassName} ml-[1px]`}>{parts.suffix}</span>
      )}
    </>
  );
}
