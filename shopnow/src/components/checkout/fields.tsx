"use client";

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Check, ChevronDown } from "lucide-react";

function cn(...inputs: Parameters<typeof clsx>) {
  return twMerge(clsx(inputs));
}

export interface AddressForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  zip: string;
  city: string;
  country: string;
}

interface FieldProps {
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
  optional?: boolean;
}

/**
 * SHEIN-exakt fältwrapper (`.sui-input-titlewarp__preblock` stil):
 * Etikett och inmatningsfält omsluts av en skarp 0px-ram med tydlig felindikering under.
 */
export function Field({
  label,
  error,
  children,
  className,
  optional,
}: FieldProps) {
  return (
    <div className={cn("block", className)}>
      <label className="block">
        <span className="sr-only">
          {label}
          {!optional ? " (obligatoriskt)" : " (valfritt)"}
        </span>
        {children}
      </label>
      {error && (
        <span className="mt-1 block text-[11px] font-medium text-[#fa6338]">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * SHEIN-exakt inmatningsfält med övre etikett inuti 56px hög kantig ram (`border-radius: 0`).
 * Hover/focus skiftar ramfärg till `#000000`, fel visar `#fa6338`.
 */
export function TextInput({
  value,
  onChange,
  placeholder,
  label,
  required,
  optional,
  prefix,
  type = "text",
  error,
  autoComplete,
  inputMode,
  maxLength,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  optional?: boolean;
  prefix?: string;
  type?: string;
  error?: boolean;
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email" | "numeric";
  maxLength?: number;
}) {
  return (
    <div
      className={cn(
        "group flex h-[56px] sm:h-[59px] w-full rounded-none border bg-white transition-colors",
        error
          ? "border-[#fa6338] focus-within:border-[#fa6338]"
          : "border-[#e5e5e5] hover:border-[#000000] focus-within:border-[#000000]"
      )}
    >
      {prefix && (
        <span className="flex shrink-0 items-center justify-center border-r border-[#e5e5e5] px-3.5 text-[13px] font-normal text-[#666666] select-none">
          {prefix}
        </span>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col justify-center px-3">
        {label && (
          <span className="pointer-events-none block text-[11px] leading-tight text-[#767676]">
            {label}
            {required && <span className="text-[#767676]">*</span>}
            {optional && (
              <span className="ml-1 text-[#959595]">(valfritt)</span>
            )}
          </span>
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          className="mt-0.5 w-full bg-transparent text-[13px] sm:text-[14px] text-[#222222] placeholder:text-[#959595] focus:outline-none"
        />
      </div>
    </div>
  );
}

export const COUNTRIES = [
  "Sverige",
  "Norge",
  "Danmark",
  "Finland",
  "Tyskland",
  "Storbritannien",
  "Frankrike",
  "Spanien",
  "Italien",
  "Nederländerna",
  "Polen",
  "Annat land",
];

export function CountrySelect({
  value,
  onChange,
  label = "Land / Region",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <div className="relative flex h-[56px] sm:h-[59px] w-full flex-col justify-center rounded-none border border-[#e5e5e5] bg-[#f6f6f6] px-3 transition-colors hover:border-[#000000] focus-within:border-[#000000] focus-within:bg-white">
      <span className="pointer-events-none block text-[11px] leading-tight text-[#767676]">
        {label}*
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 w-full appearance-none bg-transparent pr-7 text-[13px] sm:text-[14px] font-medium text-[#222222] focus:outline-none cursor-pointer"
      >
        {COUNTRIES.map((country) => (
          <option key={country} value={country}>
            {country}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]"
        strokeWidth={1.75}
      />
    </div>
  );
}

/**
 * SHEIN-exakt vit sektion: plan #ffffff yta, skarpa 0px hörn, 20px fet rubrik
 * med tunn #e5e5e5 skiljelinje under (ingen skugga, inga nummerbrickor).
 */
export function SectionCard({
  title,
  headerRight,
  children,
}: {
  step?: number;
  title: string;
  description?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-none bg-white px-4 py-5 sm:px-6 sm:py-6">
      <header className="mb-4 flex items-center justify-between gap-3 border-b border-[#e5e5e5] pb-3.5">
        <h2 className="text-[18px] sm:text-[20px] font-bold leading-tight text-[#222222]">
          {title}
        </h2>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </header>
      <div>{children}</div>
    </section>
  );
}

/**
 * SHEIN-exakt leveransalternativkort (`.shipping-method-item`):
 * Aktivt val har `1px solid #000000` ram och fylld svart cirkel med vit bock.
 * Inaktivt val har `1px solid #e5e5e5` och ihålig grå cirkel.
 */
export function RadioOption({
  checked,
  onSelect,
  title,
  description,
  price,
  badge,
  icon,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  description?: string;
  price?: string;
  badge?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const isFree =
    price?.toLowerCase() === "gratis" || price?.toLowerCase() === "fri frakt";

  return (
    <div
      className={cn(
        "rounded-none border transition-colors",
        checked
          ? "border-[#000000] bg-white"
          : "border-[#e5e5e5] bg-white hover:border-[#999999]"
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-start gap-3 px-3.5 py-3.5 sm:px-4 text-left cursor-pointer"
      >
        <span
          className={cn(
            "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
            checked
              ? "border-[#000000] bg-[#000000] text-white"
              : "border-[#cccccc] bg-white"
          )}
        >
          {checked && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            {icon && <span className="shrink-0 text-[#222222]">{icon}</span>}
            <span className="text-[13px] sm:text-[14px] font-bold text-[#222222]">
              {title}:
            </span>
            {badge ? (
              <span className="inline-block rounded-[2px] bg-[#0096ad] px-2 py-0.5 text-[11px] font-semibold leading-tight text-white">
                {badge}
              </span>
            ) : (
              price && (
                <span
                  className={cn(
                    "inline-block text-[12px] sm:text-[13px] font-bold",
                    isFree
                      ? "rounded-[2px] bg-[#0096ad] px-2 py-0.5 text-[11px] font-semibold leading-tight text-white"
                      : "text-[#222222]"
                  )}
                >
                  {isFree ? "Fri frakt" : price}
                </span>
              )
            )}
          </span>
          {description && (
            <span className="mt-1 block text-[12px] text-[#666666]">
              {description}
            </span>
          )}
        </span>
      </button>
      {checked && children && (
        <div className="border-t border-[#e5e5e5] px-4 py-3.5">{children}</div>
      )}
    </div>
  );
}

export function formatCardNumber(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function CheckIcon() {
  return <Check className="h-5 w-5 text-white" strokeWidth={2.5} />;
}
