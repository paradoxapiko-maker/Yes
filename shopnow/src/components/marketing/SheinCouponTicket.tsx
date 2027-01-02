"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Copy, Loader2 } from "lucide-react";

export interface SheinTicketOffer {
  offerKey: string;
  discountPercent: number;
  title: string;
  subtitle?: string;
  categoryLabel: string;
  campaignLabel: string;
  termsText: string;
  minOrderSek?: number;
  expiresAt?: string | null;
  offerUrl: string;
  code?: string | null;
  ribbonLabel?: string;
}

interface SheinCouponTicketProps {
  offer: SheinTicketOffer;
  claimedCode?: string | null;
  isClaiming?: boolean;
  onClaim?: () => void;
  onNavigate?: () => void;
  defaultExpanded?: boolean;
}

function formatExpiryShortSv(iso?: string | null): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toLocaleString("sv-SE", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Autentisk SHEIN.com-kupongbiljett (CouponPackage-specifikation):
 * - 3-kolumns perforerad biljett: 40 % rabattblock | 14 px halvcirkelutskärningar & streckad linje | 60 % detaljblock
 * - Exakta färgtokens: #FFF5F2 yta, #FED0C2 kant/perforering, #F93A00 rabatttext, #FA4D61 hörnflik, #FEE8E2 statusetikett
 * - Utfällbar villkorspanel (#F5F5F5) med utgångstid, kopierbar kod och direktlänk
 * - Visar enbart rabattprocent — exponerar aldrig kr-avdrag
 */
export default function SheinCouponTicket({
  offer,
  claimedCode,
  isClaiming = false,
  onClaim,
  onNavigate,
  defaultExpanded = false,
}: SheinCouponTicketProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const effectiveCode = claimedCode || offer.code || null;
  const isClaimed = Boolean(claimedCode);
  const expiryText = formatExpiryShortSv(offer.expiresAt);
  const ribbonText = offer.ribbonLabel || "Medlem";
  const minBuyText =
    offer.minOrderSek && offer.minOrderSek > 0
      ? `Köp över ${Math.ceil(offer.minOrderSek)} kr`
      : "Inget min. köp";

  const handleCopy = async () => {
    if (!effectiveCode) return;
    try {
      await navigator.clipboard.writeText(effectiveCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignorera urklippsfel
    }
  };

  return (
    <div className="w-full">
      {/* Huvudbiljett */}
      <div
        className={`relative grid grid-cols-[minmax(0,4fr)_14px_minmax(0,6fr)] min-h-[94px] rounded-[6px] border transition-colors ${
          isClaimed
            ? "border-[#b8e6cf] bg-[#f7fdf9]"
            : "border-[#FED0C2] bg-[#FFF5F2]"
        }`}
      >
        {/* Övre vänster hörnflik (SHEIN #FA4D61) */}
        <span
          className={`pointer-events-none absolute top-0 left-0 z-10 rounded-tl-[5px] rounded-br-[6px] px-2 py-[2px] text-[10px] font-bold leading-tight text-white ${
            isClaimed ? "bg-[#007D49]" : "bg-[#FA4D61]"
          }`}
        >
          {ribbonText}
        </span>

        {/* Övre höger mikro-etikett (SHEIN #FEE8E2) */}
        <span
          className={`pointer-events-none absolute top-0 right-0 z-10 rounded-tr-[5px] rounded-bl-[6px] px-2 py-[2px] text-[10px] leading-tight ${
            isClaimed
              ? "bg-[#E6FAF0] font-semibold text-[#007D49]"
              : "bg-[#FEE8E2] font-normal text-[#666666]"
          }`}
        >
          {isClaimed ? "Aktiverad" : "engångsanvändning"}
        </span>

        {/* Vänster 40 %: Rabattprocent + villkor */}
        <div className="flex flex-col items-center justify-center px-2 pt-5 pb-2.5 text-center">
          <div className="flex items-baseline justify-center gap-0.5 leading-none">
            <span
              className={`font-extrabold tracking-[-0.03em] tabular-nums ${
                offer.discountPercent >= 100
                  ? "text-[22px] sm:text-[24px]"
                  : "text-[25px] sm:text-[26px]"
              } ${isClaimed ? "text-[#007D49]" : "text-[#F93A00]"}`}
            >
              {offer.discountPercent}%
            </span>
            <span
              className={`text-[11px] font-bold uppercase ${
                isClaimed ? "text-[#007D49]" : "text-[#F93A00]"
              }`}
            >
              OFF
            </span>
          </div>
          <span className="mt-1.5 text-[11px] font-normal leading-tight text-[#666666] line-clamp-1">
            {minBuyText}
          </span>
        </div>

        {/* Mitten 14 px: Konkava utskärningar + vertikal streckad perforering */}
        <div
          aria-hidden="true"
          className="relative flex flex-col items-center justify-between"
        >
          <span
            className={`-mt-[1px] h-[6px] w-[12px] rounded-b-full border-x border-b bg-white ${
              isClaimed ? "border-[#b8e6cf]" : "border-[#FED0C2]"
            }`}
          />
          <span
            className={`my-1 w-0 flex-1 border-l border-dashed ${
              isClaimed ? "border-[#b8e6cf]" : "border-[#FED0C2]"
            }`}
          />
          <span
            className={`-mb-[1px] h-[6px] w-[12px] rounded-t-full border-x border-t bg-white ${
              isClaimed ? "border-[#b8e6cf]" : "border-[#FED0C2]"
            }`}
          />
        </div>

        {/* Höger 60 %: Kupongtitel, kategori, begränsning & utfällningspil */}
        <div className="flex min-w-0 flex-col justify-between pl-2 pr-2.5 pt-5 pb-2.5 text-left">
          <div className="min-w-0">
            <p
              className={`truncate text-[13.5px] font-bold leading-snug ${
                isClaimed ? "text-[#007D49]" : "text-[#F93A00]"
              }`}
            >
              {offer.title}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-normal leading-snug text-[#666666]">
              {offer.categoryLabel}
            </p>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="truncate text-[10px] font-normal leading-[1.3] text-[#666666]">
              {expiryText ? `T.o.m. ${expiryText}` : "Tidsbegränsad"}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {onClaim && !isClaimed && (
                <button
                  type="button"
                  disabled={isClaiming}
                  onClick={onClaim}
                  className="inline-flex h-[22px] items-center justify-center rounded-full bg-[#000000] px-2.5 text-[10px] font-bold text-white hover:bg-[#222222] disabled:opacity-60 transition-colors cursor-pointer shein-tap"
                >
                  {isClaiming ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    "Hämta"
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
                aria-label={
                  expanded ? "Dölj kupongvillkor" : "Visa kupongvillkor"
                }
                className="flex h-[22px] w-[22px] items-center justify-center text-[#999999] hover:text-[#222222] transition-colors cursor-pointer"
              >
                <ChevronDown
                  className={`h-[13px] w-[13px] transition-transform duration-200 ${
                    expanded ? "rotate-180" : ""
                  }`}
                  strokeWidth={1.8}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Utfällbar villkorspanel (SHEIN #F5F5F5) */}
      <div className="shein-accordion-body" data-open={expanded}>
        <div className="shein-accordion-inner">
          <div className="-mt-[5px] rounded-b-[4px] border-x border-b border-[#EBEBEB] bg-[#F5F5F5] px-3 pt-[11px] pb-[9px] text-[10.5px] leading-[1.45] text-[#666666]">
            <p>{offer.termsText}</p>
            {effectiveCode && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="border border-dashed border-[#222222] bg-white px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-[#111111]">
                    {effectiveCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1 bg-white border border-[#DCDCDC] px-2 py-0.5 text-[10.5px] font-semibold text-[#222222] hover:border-[#000000] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-[#007D49]" />
                        <span>Kopierad</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Kopiera</span>
                      </>
                    )}
                  </button>
                </div>
                <Link
                  href={offer.offerUrl}
                  onClick={onNavigate}
                  className="font-semibold text-[#000000] underline underline-offset-2 hover:text-[#F93A00] transition-colors"
                >
                  Använd nu
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
