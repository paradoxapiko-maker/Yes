"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useLocale } from "@/store/localeStore";
import type { UIStrings } from "@/lib/i18n";

type Channel = "email" | "sms" | "whatsapp";

type RowStatus = "idle" | "submitting" | "done" | "error" | "duplicate";

const COUNTRY_CODES: Array<{ code: string; dialCode: string; label: string }> = [
  { code: "SE", dialCode: "+46", label: "SE + 46" },
  { code: "NO", dialCode: "+47", label: "NO + 47" },
  { code: "DK", dialCode: "+45", label: "DK + 45" },
  { code: "FI", dialCode: "+358", label: "FI + 358" },
  { code: "DE", dialCode: "+49", label: "DE + 49" },
  { code: "GB", dialCode: "+44", label: "GB + 44" },
  { code: "US", dialCode: "+1", label: "US + 1" },
  { code: "FR", dialCode: "+33", label: "FR + 33" },
  { code: "ES", dialCode: "+34", label: "ES + 34" },
  { code: "NL", dialCode: "+31", label: "NL + 31" },
  { code: "PL", dialCode: "+48", label: "PL + 48" },
];

const ROWS: Array<{
  channel: Channel;
  placeholderKey: keyof UIStrings;
  type: "email" | "tel";
  withCountry: boolean;
}> = [
  {
    channel: "email",
    placeholderKey: "newsletterEmailPlaceholder",
    type: "email",
    withCountry: false,
  },
  {
    channel: "sms",
    placeholderKey: "newsletterSmsPlaceholder",
    type: "tel",
    withCountry: true,
  },
  {
    channel: "whatsapp",
    placeholderKey: "newsletterWhatsappPlaceholder",
    type: "tel",
    withCountry: true,
  },
];

function isValidClient(channel: Channel, value: string): boolean {
  const v = value.trim();
  if (channel === "email") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  }
  if (!/^[+]?[0-9\s\-().]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 15;
}

function SubscribeRow({
  channel,
  placeholderKey,
  type,
  withCountry,
}: (typeof ROWS)[number]) {
  const { t, language } = useLocale();
  const [value, setValue] = useState("");
  const [countryDialCode, setCountryDialCode] = useState("+46");
  const [status, setStatus] = useState<RowStatus>("idle");
  const [feedback, setFeedback] = useState<string>("");
  const placeholder = t[placeholderKey];

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "submitting") return;

    if (!isValidClient(channel, value)) {
      setStatus("error");
      setFeedback(
        channel === "email" ? t.newsletterInvalidEmail : t.newsletterInvalidPhone
      );
      return;
    }

    setStatus("submitting");
    setFeedback("");

    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          value: value.trim(),
          countryDialCode: withCountry ? countryDialCode : undefined,
          language,
          source: "footer",
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        code?: string;
        error?: string;
        message?: string;
        confirmationEmailSent?: boolean;
      };

      if (response.ok && data.success) {
        setStatus("done");
        setFeedback(
          channel === "email" && data.confirmationEmailSent
            ? t.newsletterSuccessEmail
            : t.newsletterSuccess
        );
        setValue("");
        return;
      }

      if (response.status === 409 || data.code === "DUPLICATE") {
        setStatus("duplicate");
        setFeedback(
          channel === "email"
            ? t.newsletterDuplicateEmail
            : t.newsletterDuplicatePhone
        );
        return;
      }

      if (data.code === "INVALID_EMAIL") {
        setStatus("error");
        setFeedback(t.newsletterInvalidEmail);
        return;
      }

      if (data.code === "INVALID_PHONE") {
        setStatus("error");
        setFeedback(t.newsletterInvalidPhone);
        return;
      }

      setStatus("error");
      setFeedback(data.error || t.newsletterServerError);
    } catch {
      setStatus("error");
      setFeedback(t.newsletterServerError);
    }
  };

  const isSubmitting = status === "submitting";
  const isErrorState = status === "error" || status === "duplicate";

  return (
    <form onSubmit={onSubmit} noValidate className="mt-3 lg:mt-[16px] first:mt-0">
      <div className="flex h-[38px] lg:h-[40px] w-full max-w-[600px]">
        <div className="flex min-w-0 flex-1 items-center border border-r-0 border-[#cccccc] bg-white rounded-none transition-colors focus-within:border-[#222222]">
          {withCountry && (
            <div className="relative flex items-center w-[82px] sm:w-[90px] h-full shrink-0 border-r border-[#e5e5e5] bg-white text-[12px] text-[#222222] rounded-none">
              <select
                aria-label="Landskod"
                value={countryDialCode}
                disabled={isSubmitting}
                onChange={(e) => {
                  setCountryDialCode(e.target.value);
                  if (status !== "idle") {
                    setStatus("idle");
                    setFeedback("");
                  }
                }}
                className="w-full h-full appearance-none bg-transparent pl-2.5 pr-6 text-[12px] font-normal text-[#222222] outline-none cursor-pointer disabled:opacity-60"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.dialCode}>
                    {c.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#222222]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </div>
          )}
          <input
            type={type}
            inputMode={type === "tel" ? "tel" : "email"}
            autoComplete={channel === "email" ? "email" : "tel-national"}
            value={value}
            disabled={isSubmitting}
            onChange={(e) => {
              setValue(e.target.value);
              if (status !== "idle") {
                setStatus("idle");
                setFeedback("");
              }
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            aria-invalid={isErrorState}
            className="min-w-0 flex-1 h-full bg-transparent px-3 text-[12px] text-[#000000] placeholder:text-[#999999] outline-none rounded-none disabled:bg-[#f7f7f7]"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="shein-tap w-[112px] sm:w-[144px] shrink-0 h-full bg-[#000000] hover:bg-[#222222] disabled:opacity-60 disabled:cursor-not-allowed border border-[#000000] text-white text-[13px] sm:text-[14px] font-bold leading-[1.15] normal-case tracking-normal rounded-none transition-colors cursor-pointer"
        >
          {isSubmitting ? t.newsletterSubmitting : t.subscribe}
        </button>
      </div>
      {isErrorState && feedback && (
        <p role="alert" className="mt-1 text-[12px] text-[#d53333]">
          {feedback}
        </p>
      )}
      {status === "done" && feedback && (
        <p
          role="status"
          aria-live="polite"
          className="mt-1 text-[12px] text-[#007d49]"
        >
          {feedback}
        </p>
      )}
    </form>
  );
}

export default function FooterNewsletter() {
  const { t } = useLocale();
  return (
    <div>
      <h3 className="mb-[12px] text-[12px] font-bold uppercase leading-[1.15] text-[#222222]">
        {t.newsletterHeading}
      </h3>
      <div>
        {ROWS.map((row) => (
          <SubscribeRow key={row.channel} {...row} />
        ))}
      </div>
      <p className="mt-[14px] lg:mt-[16px] max-w-[600px] text-[12px] leading-[1.45] text-[#666666]">
        {t.newsletterDisclaimerPrefix}{" "}
        <Link
          href="/privacy"
          className="text-[#2d68a8] hover:underline transition-colors"
        >
          {t.newsletterDisclaimerLink}
        </Link>
        .
      </p>
    </div>
  );
}
