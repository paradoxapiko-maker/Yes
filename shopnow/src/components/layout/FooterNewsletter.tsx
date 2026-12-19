"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

/*
 * Nyhetsbrevsblock i SHEIN-stil (e-post, SMS, WhatsApp).
 * OBS: Blocket är enbart frontend – det skickar ingenting till någon
 * backend eller databas. Koppla `onSubscribe` till en riktig tjänst
 * när en sådan finns.
 */

type Channel = "email" | "sms" | "whatsapp";

const ROWS: Array<{
  channel: Channel;
  placeholder: string;
  type: "email" | "tel";
  withCountry: boolean;
}> = [
  { channel: "email", placeholder: "Din e-postadress", type: "email", withCountry: false },
  { channel: "sms", placeholder: "Ditt telefonnummer för SMS", type: "tel", withCountry: true },
  { channel: "whatsapp", placeholder: "WhatsApp-konto", type: "tel", withCountry: true },
];

function isValid(channel: Channel, value: string) {
  const v = value.trim();
  if (channel === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  return /^[0-9\s-]{6,15}$/.test(v);
}

function SubscribeRow({
  channel,
  placeholder,
  type,
  withCountry,
}: (typeof ROWS)[number]) {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "done">("idle");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isValid(channel, value)) {
      setStatus("error");
      return;
    }
    setStatus("done");
    setValue("");
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mt-5 first:mt-0">
      <div className="flex h-9 w-full max-w-[600px]">
        {withCountry && (
          <span className="flex items-center justify-center gap-1 w-16 sm:w-20 shrink-0 border border-r-0 border-[#ccc] bg-white text-xs text-[#222] select-none">
            SE + 46
            <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true">
              <path d="M0 0h8L4 5z" fill="#222" />
            </svg>
          </span>
        )}
        <input
          type={type}
          inputMode={type === "tel" ? "tel" : "email"}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (status !== "idle") setStatus("idle");
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-invalid={status === "error"}
          className="min-w-0 flex-1 h-full border border-[#ccc] bg-white px-2 sm:px-3 text-xs text-[#222] placeholder:text-[#bbb] outline-none focus:border-[#222] rounded-none"
        />
        <button
          type="submit"
          className="w-24 sm:w-[144px] shrink-0 h-full bg-black hover:bg-[#666] text-white text-sm font-bold transition-colors cursor-pointer"
        >
          Prenumerera
        </button>
      </div>
      {status === "error" && (
        <p className="mt-1 text-xs text-[#d53333]">
          {channel === "email"
            ? "Ange en giltig e-postadress."
            : "Ange ett giltigt telefonnummer."}
        </p>
      )}
      {status === "done" && (
        <p className="mt-1 text-xs text-[#198055]">Tack! Din anmälan är mottagen.</p>
      )}
    </form>
  );
}

export default function FooterNewsletter() {
  return (
    <div>
      <h3 className="py-2.5 text-xs font-bold uppercase text-[#222]">
        Anmäl dig till NU75:s nyhetsbrev
      </h3>
      {ROWS.map((row) => (
        <SubscribeRow key={row.channel} {...row} />
      ))}
      <p className="mt-6 max-w-[600px] text-xs leading-[1.35] text-[#666]">
        Genom att klicka på PRENUMERERA godkänner du vår{" "}
        <Link href="/privacy" className="text-[#2d68a8] hover:underline">
          Integritets- &amp; cookiepolicy
        </Link>
        . Om du vill avsluta prenumerationen på marknadsföringsmejl kan du göra
        det via vårt{" "}
        <Link href="/cookies" className="text-[#2d68a8] underline">
          integritetscenter
        </Link>
        .
      </p>
    </div>
  );
}
