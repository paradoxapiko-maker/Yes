"use client";

import Link from "next/link";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import NowesteLogo from "@/components/layout/NowesteLogo";
import { FooterLocaleBadge } from "@/components/layout/SheinLocaleSelector";
import { useLocale } from "@/store/localeStore";

interface SheinAuthShellProps {
  mode: "login" | "register";
  children: React.ReactNode;
}

/**
 * Delad SHEIN-exakt inloggnings- och registreringsram för mobil och dator:
 * - Ren vit/ljusgrå yta, centrerad kortbredd (420px på dator, helbredd på mobil)
 * - Noweste-ordmärke, grön trygghetsrad ("Dina uppgifter är skyddade")
 * - Skarpa 0px-flikar för Logga in / Registrera (svart 2px understrykning)
 * - Google- och Facebook-knappar under "Eller"-avdelare
 * - Regionindikator och villkorslänkar längst ned
 */
export default function SheinAuthShell({
  mode,
  children,
}: SheinAuthShellProps) {
  const { t } = useLocale();
  const [socialNotice, setSocialNotice] = useState<string | null>(null);

  return (
    <main className="min-h-screen bg-white sm:bg-[#f4f4f4] flex flex-col items-center justify-start sm:justify-center px-4 pt-6 pb-24 sm:py-12 text-[#222222]">
      <div className="w-full max-w-[420px]">
        {/* Varumärkeslogotyp + trygghetsrad (SHEIN-stil) */}
        <div className="mb-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center text-[#000000] hover:opacity-85 transition-opacity"
            aria-label="Noweste"
          >
            <NowesteLogo className="h-[24px] sm:h-[26px] w-auto" />
          </Link>

          <div className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-[2px] bg-[#eff8ed] px-3 py-1.5 text-[12px] font-medium text-[#007d49]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.dataProtected}</span>
          </div>
        </div>

        {/* Huvudkort (skarpa 0px hörn på dator, sömlös vit yta på mobil) */}
        <div className="bg-white sm:border sm:border-[#e5e5e5] sm:px-8 sm:py-7">
          {/* Rubrik */}
          <h1 className="text-center text-[18px] sm:text-[20px] font-bold tracking-tight text-[#222222] mb-5">
            {mode === "login" ? t.signInOrRegister : t.createAccount}
          </h1>

          {/* SHEIN-flikar: Logga in | Registrera */}
          <div className="grid grid-cols-2 border-b border-[#e5e5e5] mb-6">
            <Link
              href="/auth/login"
              className={`relative py-2.5 text-center text-[14px] transition-colors ${
                mode === "login"
                  ? "font-bold text-[#000000]"
                  : "font-normal text-[#767676] hover:text-[#000000]"
              }`}
            >
              {t.signIn}
              {mode === "login" && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#000000]" />
              )}
            </Link>
            <Link
              href="/auth/register"
              className={`relative py-2.5 text-center text-[14px] transition-colors ${
                mode === "register"
                  ? "font-bold text-[#000000]"
                  : "font-normal text-[#767676] hover:text-[#000000]"
              }`}
            >
              {t.createAccount}
              {mode === "register" && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#000000]" />
              )}
            </Link>
          </div>

          {/* Formulärinnehåll */}
          {children}

          {/* "Eller"-avdelare (SHEIN-stil) */}
          <div className="my-6 flex items-center gap-3">
            <span className="h-[1px] flex-1 bg-[#e5e5e5]" />
            <span className="text-[12px] text-[#767676]">Eller</span>
            <span className="h-[1px] flex-1 bg-[#e5e5e5]" />
          </div>

          {/* Sociala inloggningsknappar: Google & Facebook */}
          <div className="space-y-2.5">
            <a
              href="/api/auth/google"
              className="relative flex h-[44px] w-full items-center justify-center rounded-none border border-[#cccccc] bg-white px-4 text-[13px] font-semibold text-[#222222] transition-colors hover:border-[#000000] hover:bg-[#fafafa] cursor-pointer"
            >
              <svg
                className="absolute left-4 h-[18px] w-[18px]"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Fortsätt med Google</span>
            </a>

            <button
              type="button"
              onClick={() =>
                setSocialNotice(
                  "Facebook-inloggning är inte aktiverad ännu. Använd e-postadress eller Google för att fortsätta."
                )
              }
              className="relative flex h-[44px] w-full items-center justify-center rounded-none border border-[#cccccc] bg-white px-4 text-[13px] font-semibold text-[#222222] transition-colors hover:border-[#000000] hover:bg-[#fafafa] cursor-pointer"
            >
              <svg
                className="absolute left-4 h-[18px] w-[18px]"
                viewBox="0 0 24 24"
                fill="#1877F2"
                aria-hidden="true"
              >
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>Fortsätt med Facebook</span>
            </button>

            {socialNotice && (
              <p className="border border-[#e5e5e5] bg-[#f6f6f6] px-3 py-2 text-[11px] leading-relaxed text-[#555555]">
                {socialNotice}
              </p>
            )}
          </div>

          {/* Byt läge (Skapa konto / Logga in) */}
          <div className="mt-6 text-center text-[12px] text-[#666666]">
            {mode === "login" ? (
              <>
                Ny hos Noweste?{" "}
                <Link
                  href="/auth/register"
                  className="font-bold text-[#000000] underline underline-offset-2 hover:text-[#fa6338] transition-colors"
                >
                  Skapa konto
                </Link>
              </>
            ) : (
              <>
                Har du redan ett konto?{" "}
                <Link
                  href="/auth/login"
                  className="font-bold text-[#000000] underline underline-offset-2 hover:text-[#fa6338] transition-colors"
                >
                  Logga in
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Region + Villkor (SHEIN-sidfot på auth-sidan) */}
        <div className="mt-5 text-center space-y-2.5">
          <div className="inline-flex items-center justify-center text-[12px]">
            <FooterLocaleBadge />
          </div>
          <p className="text-[11px] leading-relaxed text-[#767676]">
            Genom att fortsätta godkänner du Nowestes{" "}
            <Link
              href="/terms"
              className="text-[#2d68a8] underline underline-offset-2 hover:text-[#000000]"
            >
              Köpvillkor
            </Link>{" "}
            och{" "}
            <Link
              href="/privacy"
              className="text-[#2d68a8] underline underline-offset-2 hover:text-[#000000]"
            >
              Integritetspolicy
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
