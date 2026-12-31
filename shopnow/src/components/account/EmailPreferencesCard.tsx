"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Mail, ShieldCheck } from "lucide-react";

interface PreferencesResponse {
  authenticated: boolean;
  registered: boolean;
  email: string | null;
  optIn: boolean;
  consentedAt: string | null;
  unsubscribedAt: string | null;
  senderAddress: string;
}

export default function EmailPreferencesCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<PreferencesResponse | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/email/preferences", { cache: "no-store" })
      .then((res) => res.json())
      .then((json: PreferencesResponse) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleToggle(nextOptIn: boolean) {
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch("/api/email/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optIn: nextOptIn, source: "account" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Kunde inte spara inställningen.");
        return;
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              optIn: Boolean(json.optIn),
              consentedAt: json.consentedAt ?? prev.consentedAt,
              unsubscribedAt: json.unsubscribedAt ?? null,
            }
          : prev
      );
      setFeedback(
        nextOptIn
          ? "Du är nu anmäld till utskick från noreply@noweste.com."
          : "Du har avregistrerat dig från marknadsföringsutskick."
      );
    } catch {
      setError("Något gick fel. Försök igen.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="bg-white px-5 py-5 sm:px-7">
        <div className="flex items-center gap-2 text-[13px] text-[#767676]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Laddar e-postinställningar…</span>
        </div>
      </section>
    );
  }

  if (!data?.authenticated) {
    return null;
  }

  return (
    <section className="bg-white px-5 py-6 sm:px-7">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#e5e5e5]">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center bg-[#f6f6f6] text-[#222222]">
            <Mail className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#222222]">
              E-post &amp; marknadsföring
            </h2>
            <p className="mt-0.5 text-[12px] text-[#666666]">
              Nyheter, aktuella rabatter, kampanjer och personliga påminnelser
              skickas till{" "}
              <span className="font-medium text-[#222222]">{data.email}</span>{" "}
              från{" "}
              <span className="font-medium text-[#222222]">
                noreply@noweste.com
              </span>
              .
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[11px] font-semibold ${
                data.optIn
                  ? "bg-[#eff8ed] text-[#007d49]"
                  : "bg-[#f4f4f4] text-[#666666]"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {data.optIn ? "Aktivt godkännande" : "Ej anmäld"}
            </span>
          </div>
          <p className="text-[12px] text-[#767676]">
            Vi skickar endast marknadsföring när du aktivt har godkänt det. Du
            kan ändra ditt val eller avregistrera dig med ett klick när som
            helst.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleToggle(!data.optIn)}
          className={`inline-flex h-[40px] shrink-0 items-center justify-center gap-2 px-5 text-[12px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60 ${
            data.optIn
              ? "border border-[#222222] bg-white text-[#222222] hover:bg-[#f6f6f6]"
              : "bg-[#000000] text-white hover:bg-[#333333]"
          }`}
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : data.optIn ? (
            "Avregistrera"
          ) : (
            "Godkänn utskick"
          )}
        </button>
      </div>

      {feedback && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#007d49]">
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
          {feedback}
        </p>
      )}
      {error && (
        <p className="mt-3 text-[12px] font-medium text-[#fa6338]">{error}</p>
      )}
    </section>
  );
}
