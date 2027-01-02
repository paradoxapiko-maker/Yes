"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import SheinAuthShell from "@/components/auth/SheinAuthShell";
import { useLocale } from "@/store/localeStore";

const schema = z
  .object({
    name: z.string().min(2, "Namn måste vara minst 2 tecken"),
    email: z.string().email("Ange en giltig e-postadress"),
    phone: z.string().optional(),
    password: z.string().min(6, "Lösenordet måste vara minst 6 tecken"),
    confirmPassword: z.string(),
    marketingConsent: z.boolean().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Lösenorden stämmer inte överens",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [couponEmailSent, setCouponEmailSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");
  const [confirmValue, setConfirmValue] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      marketingConsent: false,
    },
  });

  const hasMinLength = passwordValue.length >= 6;
  const passwordsMatch =
    confirmValue.length > 0 && passwordValue === confirmValue;

  async function onSubmit(data: FormData) {
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          marketingConsent: Boolean(data.marketingConsent),
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error || "Registrering misslyckades");
        return;
      }
      setCouponEmailSent(Boolean(result.emailSequence?.welcomeSent));
      setSuccess(true);
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch {
      setError("Något gick fel. Försök igen.");
    }
  }

  if (success) {
    return (
      <main className="min-h-screen bg-[#f4f4f4] flex items-center justify-center px-4">
        <div className="w-full max-w-[420px] rounded-none border border-[#e5e5e5] bg-white p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#007d49] text-white">
            <Check className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <h2 className="text-[18px] font-bold text-[#222222]">
            {t.accountCreated}
          </h2>
          <p className="mt-1.5 text-[13px] text-[#666666]">
            {t.redirectingToLogin}
          </p>
          <p className="mt-3 border border-[#e5e5e5] bg-[#fafafa] px-3 py-2.5 text-[12px] leading-relaxed text-[#222222]">
            {couponEmailSent
              ? "Vi har skickat ett bekräftelsemejl och din aktuella rabattkupong. Klicka på länken i bekräftelsemejlet för att slutföra registreringen och direkt se dina rabattkuponger och erbjudanden."
              : "Vi har skickat ett bekräftelsemejl till din e-postadress. Klicka på länken i bekräftelsemejlet för att slutföra registreringen och direkt se dina aktuella rabattkuponger och erbjudanden."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <SheinAuthShell mode="register">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        {/* Fullt namn */}
        <div>
          <label
            htmlFor="reg-name"
            className="mb-1.5 block text-[12px] font-medium text-[#222222]"
          >
            {t.fullName}*
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="Anna Andersson"
            className={`h-[46px] w-full rounded-none border bg-white px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none transition-colors ${
              errors.name
                ? "border-[#fa6338] focus:border-[#fa6338]"
                : "border-[#e5e5e5] hover:border-[#000000] focus:border-[#000000]"
            }`}
            {...register("name")}
          />
          {errors.name && (
            <p className="mt-1 text-[11px] font-medium text-[#fa6338]">
              {errors.name.message}
            </p>
          )}
        </div>

        {/* E-postadress */}
        <div>
          <label
            htmlFor="reg-email"
            className="mb-1.5 block text-[12px] font-medium text-[#222222]"
          >
            {t.emailAddress}*
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="namn@exempel.se"
            className={`h-[46px] w-full rounded-none border bg-white px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none transition-colors ${
              errors.email
                ? "border-[#fa6338] focus:border-[#fa6338]"
                : "border-[#e5e5e5] hover:border-[#000000] focus:border-[#000000]"
            }`}
            {...register("email")}
          />
          {errors.email && (
            <p className="mt-1 text-[11px] font-medium text-[#fa6338]">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Telefonnummer (valfritt, SHEIN SE +46 stil) */}
        <div>
          <label
            htmlFor="reg-phone"
            className="mb-1.5 block text-[12px] font-medium text-[#222222]"
          >
            {t.phoneNumber}{" "}
            <span className="font-normal text-[#959595]">({t.optional})</span>
          </label>
          <div className="flex h-[46px] w-full rounded-none border border-[#e5e5e5] bg-white transition-colors hover:border-[#000000] focus-within:border-[#000000]">
            <span className="flex shrink-0 items-center border-r border-[#e5e5e5] px-3 text-[13px] text-[#666666] select-none">
              SE +46
            </span>
            <input
              id="reg-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="70-123 45 67"
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none"
              {...register("phone")}
            />
          </div>
        </div>

        {/* Lösenord med visa/dölj + kravindikator */}
        <div>
          <label
            htmlFor="reg-password"
            className="mb-1.5 block text-[12px] font-medium text-[#222222]"
          >
            {t.password}*
          </label>
          <div
            className={`flex h-[46px] w-full items-center rounded-none border bg-white transition-colors ${
              errors.password
                ? "border-[#fa6338] focus-within:border-[#fa6338]"
                : "border-[#e5e5e5] hover:border-[#000000] focus-within:border-[#000000]"
            }`}
          >
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minst 6 tecken"
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none"
              {...register("password", {
                onChange: (e) => setPasswordValue(e.target.value),
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Dölj lösenord" : "Visa lösenord"}
              className="flex h-full w-10 shrink-0 items-center justify-center text-[#767676] hover:text-[#222222] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-[11px] font-medium text-[#fa6338]">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Bekräfta lösenord */}
        <div>
          <label
            htmlFor="reg-confirm"
            className="mb-1.5 block text-[12px] font-medium text-[#222222]"
          >
            {t.confirmPassword}*
          </label>
          <div
            className={`flex h-[46px] w-full items-center rounded-none border bg-white transition-colors ${
              errors.confirmPassword
                ? "border-[#fa6338] focus-within:border-[#fa6338]"
                : "border-[#e5e5e5] hover:border-[#000000] focus-within:border-[#000000]"
            }`}
          >
            <input
              id="reg-confirm"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Upprepa lösenordet"
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none"
              {...register("confirmPassword", {
                onChange: (e) => setConfirmValue(e.target.value),
              })}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? "Dölj lösenord" : "Visa lösenord"}
              className="flex h-full w-10 shrink-0 items-center justify-center text-[#767676] hover:text-[#222222] cursor-pointer"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-[11px] font-medium text-[#fa6338]">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Lösenordshantering: diskret statusrad */}
        {passwordValue.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 ${
                hasMinLength ? "text-[#007d49]" : "text-[#767676]"
              }`}
            >
              <Check className="h-3 w-3" strokeWidth={2.5} />
              Minst 6 tecken
            </span>
            {confirmValue.length > 0 && (
              <span
                className={`inline-flex items-center gap-1 ${
                  passwordsMatch ? "text-[#007d49]" : "text-[#fa6338]"
                }`}
              >
                <Check className="h-3 w-3" strokeWidth={2.5} />
                {passwordsMatch
                  ? "Lösenorden matchar"
                  : "Lösenorden matchar inte"}
              </span>
            )}
          </div>
        )}

        {/* GDPR-samtycke till marknadsföring via e-post (aktivt val, aldrig förkryssat) */}
        <label className="flex items-start gap-2.5 border border-[#ececec] bg-[#fafafa] px-3 py-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#000000] cursor-pointer"
            {...register("marketingConsent")}
          />
          <span className="text-[11.5px] leading-[1.45] text-[#555555]">
            Ja, jag samtycker till att ta emot ett separat mejl med aktuella
            erbjudanden och rabattkuponger direkt efter registreringen samt
            återkommande kampanjer och kuponger var 12:e timme från{" "}
            <strong className="font-semibold text-[#222222]">Noweste</strong>{" "}
            (noreply@noweste.com). Samtycket är frivilligt och kan återkallas
            när som helst via avregistreringslänken eller ditt konto.
          </span>
        </label>

        {error && (
          <div className="border border-[#fa6338]/40 bg-[#fff5f5] px-3 py-2.5">
            <p className="text-[12px] font-medium text-[#fa6338]">{error}</p>
          </div>
        )}

        {/* SHEIN primär svart knapp */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 flex h-[48px] w-full items-center justify-center gap-2 rounded-none bg-[#000000] text-[14px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#333333] disabled:bg-[#999999] cursor-pointer disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.creatingAccount}</span>
            </>
          ) : (
            <span>{t.createAccount}</span>
          )}
        </button>
      </form>
    </SheinAuthShell>
  );
}
