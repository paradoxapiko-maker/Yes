"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import SheinAuthShell from "@/components/auth/SheinAuthShell";
import { useLocale } from "@/store/localeStore";

const schema = z.object({
  email: z.string().email("Ange en giltig e-postadress"),
  password: z.string().min(6, "Lösenordet måste vara minst 6 tecken"),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLocale();
  const [contactMode, setContactMode] = useState<"email" | "phone">("email");
  const [phoneInput, setPhoneInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email, password: data.password }),
      });
      const result = await res.json();
      if (!res.ok) {
        setError(
          result.error || "Inloggning misslyckades. Kontrollera dina uppgifter."
        );
        return;
      }

      router.push("/orders");
      router.refresh();
    } catch (err) {
      console.error("Login error:", err);
      setError("Inloggning misslyckades. Kontrollera dina uppgifter.");
    }
  }

  return (
    <SheinAuthShell mode="login">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Växling mellan E-postadress och Telefonnummer (SHEIN-stil) */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="login-identifier"
              className="text-[12px] font-medium text-[#222222]"
            >
              {contactMode === "email" ? t.emailAddress : t.phoneNumber}
            </label>
            <button
              type="button"
              onClick={() =>
                setContactMode((m) => (m === "email" ? "phone" : "email"))
              }
              className="text-[11px] font-medium text-[#2d68a8] hover:underline cursor-pointer"
            >
              {contactMode === "email"
                ? t.usePhoneNumber
                : t.useEmailAddress}
            </button>
          </div>

          {contactMode === "email" ? (
            <input
              id="login-identifier"
              type="email"
              autoComplete="email"
              placeholder="Ange din e-postadress"
              className={`h-[46px] w-full rounded-none border bg-white px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none transition-colors ${
                errors.email
                  ? "border-[#fa6338] focus:border-[#fa6338]"
                  : "border-[#e5e5e5] hover:border-[#000000] focus:border-[#000000]"
              }`}
              {...register("email")}
            />
          ) : (
            <div className="space-y-1.5">
              <div className="flex h-[46px] w-full rounded-none border border-[#e5e5e5] bg-white transition-colors hover:border-[#000000] focus-within:border-[#000000]">
                <span className="flex shrink-0 items-center border-r border-[#e5e5e5] px-3 text-[13px] text-[#666666] select-none">
                  SE +46
                </span>
                <input
                  id="login-identifier"
                  type="tel"
                  inputMode="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="70-123 45 67"
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none"
                />
              </div>
              <p className="text-[11px] text-[#767676]">
                Inloggning med lösenord sker med din registrerade e-postadress.{" "}
                <button
                  type="button"
                  onClick={() => setContactMode("email")}
                  className="text-[#2d68a8] underline cursor-pointer"
                >
                  Byt till e-post
                </button>
              </p>
            </div>
          )}

          {contactMode === "email" && errors.email && (
            <p className="mt-1 text-[11px] font-medium text-[#fa6338]">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Lösenordsfält med visa/dölj-ikon */}
        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-[12px] font-medium text-[#222222]"
          >
            {t.password}
          </label>
          <div
            className={`flex h-[46px] w-full items-center rounded-none border bg-white transition-colors ${
              errors.password
                ? "border-[#fa6338] focus-within:border-[#fa6338]"
                : "border-[#e5e5e5] hover:border-[#000000] focus-within:border-[#000000]"
            }`}
          >
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Ange ditt lösenord"
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] text-[#222222] placeholder-[#959595] outline-none"
              {...register("password")}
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

        {/* Glömt lösenordet-länk */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setForgotOpen((v) => !v)}
            className="text-[12px] text-[#666666] underline-offset-2 hover:text-[#000000] hover:underline cursor-pointer"
          >
            {t.forgotPassword}
          </button>
        </div>

        {forgotOpen && (
          <div className="border border-[#e5e5e5] bg-[#f6f6f6] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#555555]">
            Har du glömt ditt lösenord?{" "}
            <Link
              href="/contact"
              className="font-semibold text-[#2d68a8] underline"
            >
              Kontakta vår kundservice
            </Link>{" "}
            eller logga in direkt med Google nedan.
          </div>
        )}

        {error && (
          <div className="border border-[#fa6338]/40 bg-[#fff5f5] px-3 py-2.5">
            <p className="text-[12px] font-medium text-[#fa6338]">{error}</p>
          </div>
        )}

        {/* SHEIN primär svart knapp */}
        <button
          type="submit"
          disabled={isSubmitting || contactMode === "phone"}
          className="flex h-[48px] w-full items-center justify-center gap-2 rounded-none bg-[#000000] text-[14px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#333333] disabled:bg-[#999999] cursor-pointer disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.signingIn}</span>
            </>
          ) : (
            <span>{t.signIn}</span>
          )}
        </button>
      </form>
    </SheinAuthShell>
  );
}
