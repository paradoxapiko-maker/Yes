"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  Package,
  Truck,
  Link2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Hash,
} from "lucide-react";
import type { DeliveryLookupResult } from "@/lib/deliveries";

type LinkMode = "tracking" | "order";

const CARRIER_OPTIONS = [
  "PostNord",
  "DHL",
  "DB Schenker",
  "Bring",
  "Instabox",
  "Early Bird",
  "Budbee",
];

export default function AdminOrderLinkClient() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [result, setResult] = useState<DeliveryLookupResult | null>(null);

  const [mode, setMode] = useState<LinkMode>("tracking");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("PostNord");
  const [orderNumber, setOrderNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setLookupError("Ange ett artikel-/leveransnummer (t.ex. DLV-MXF5G9XE-W7CA).");
      return;
    }

    setLoading(true);
    setLookupError(null);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const res = await fetch(
        `/api/admin/orders/lookup?code=${encodeURIComponent(trimmed)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) {
        setResult(null);
        setLookupError(json?.error || "Kunde inte hitta leveransen.");
        return;
      }

      const data = json as DeliveryLookupResult;
      setResult(data);
      setTrackingNumber(data.delivery.tracking_number ?? "");
      setCarrier(data.delivery.carrier || "PostNord");
      setOrderNumber(data.order?.order_number ?? "");
    } catch {
      setResult(null);
      setLookupError("Nätverksfel vid uppslag. Försök igen.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLink(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;

    const payload =
      mode === "tracking"
        ? {
            deliveryNumber: result.delivery.delivery_number,
            trackingNumber: trackingNumber.trim(),
            carrier: carrier.trim(),
          }
        : {
            deliveryNumber: result.delivery.delivery_number,
            orderNumber: orderNumber.trim(),
          };

    if (mode === "tracking" && !payload.trackingNumber) {
      setSaveError("Ange ett spårningsnummer.");
      return;
    }
    if (mode === "order" && !payload.orderNumber) {
      setSaveError("Ange ett ordernummer (t.ex. SN-MXF5G7TO-27R1).");
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const res = await fetch("/api/admin/orders/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setSaveError(json?.error || "Kunde inte spara kopplingen.");
        return;
      }

      const updated = json.data as DeliveryLookupResult;
      setResult(updated);
      setTrackingNumber(updated.delivery.tracking_number ?? "");
      setCarrier(updated.delivery.carrier || "PostNord");
      setOrderNumber(updated.order?.order_number ?? "");
      setSaveSuccess(json.message || "Kopplingen har sparats.");
    } catch {
      setSaveError("Nätverksfel vid sparning. Försök igen.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
      {/* Header */}
      <div className="border-b border-[#e5e5e5] pb-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#767676]">
          Admin · Order &amp; Leverans
        </p>
        <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#222222]">
          Koppla artikelnummer till spårning eller order
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#666666]">
          Ange artikel-/leveransnumret (t.ex. <code className="font-mono text-[#222222]">DLV-MXF5G9XE-W7CA</code>) för att identifiera den beställda produkten, och koppla sedan ett spårningsnummer eller ett befintligt ordernummer.
        </p>
      </div>

      {/* Steg 1: Slå upp DLV-nummer */}
      <section className="bg-white border border-[#e5e5e5] p-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#222222] mb-3 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-[#222222] text-white text-[11px] flex items-center justify-center">
            1
          </span>
          Identifiera beställd produkt
        </h2>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#767676] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="t.ex. DLV-MXF5G9XE-W7CA"
              className="w-full h-10 pl-9 pr-3 border border-[#cccccc] text-sm font-mono text-[#222222] placeholder:font-sans placeholder:text-[#959595] focus:border-[#222222] focus:outline-none"
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-10 px-6 bg-[#222222] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#000000] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            {loading ? "Söker..." : "Sök"}
          </button>
        </form>

        {lookupError && (
          <div className="mt-3 flex items-start gap-2 bg-[#fff5f5] border border-[#f5c2c7] text-[#842029] px-3 py-2.5 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{lookupError}</span>
          </div>
        )}
      </section>

      {/* Resultat + Steg 2 */}
      {result && (
        <>
          <section className="bg-white border border-[#e5e5e5] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f0f0f0] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#767676]">
                  Artikel-/leveransnummer
                </p>
                <p className="text-base font-bold font-mono text-[#222222]">
                  {result.delivery.delivery_number}
                </p>
              </div>
              <span className="inline-block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide bg-[#f4f4f4] text-[#222222] border border-[#e5e5e5]">
                {result.status_label}
              </span>
            </div>

            {/* Nuvarande koppling */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#fafafa] border border-[#efefef] p-3">
                <p className="text-[#767676] mb-1">Kopplad order</p>
                <p className="font-bold font-mono text-[#222222] text-sm">
                  {result.order?.order_number ?? "Ingen order kopplad"}
                </p>
                {result.order && (
                  <p className="text-[#666666] mt-1">
                    {result.order.customer_email || result.order.customer_name || "Okänd kund"} ·{" "}
                    {result.order.total} kr · {result.order.payment_status}
                  </p>
                )}
              </div>

              <div className="bg-[#fafafa] border border-[#efefef] p-3">
                <p className="text-[#767676] mb-1">Nuvarande spårning</p>
                {result.delivery.tracking_number ? (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold font-mono text-[#222222] text-sm">
                      {result.delivery.tracking_number}
                    </span>
                    {result.delivery.carrier && (
                      <span className="text-[#666666]">({result.delivery.carrier})</span>
                    )}
                    {result.delivery.tracking_url && (
                      <a
                        href={result.delivery.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#2d68a8] hover:underline"
                      >
                        Spåra <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="text-[#767676] italic">Inget spårningsnummer angivet</p>
                )}
              </div>
            </div>

            {/* Beställda produkter */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#767676] mb-2">
                Beställda produkter ({result.items.length})
              </h3>
              {result.items.length === 0 ? (
                <p className="text-xs text-[#767676] italic">
                  Inga produktrader registrerade på denna leverans.
                </p>
              ) : (
                <ul className="divide-y divide-[#f0f0f0] border border-[#efefef]">
                  {result.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 p-3">
                      <div className="relative w-12 h-14 bg-[#f4f4f4] shrink-0 overflow-hidden flex items-center justify-center">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        ) : (
                          <Package className="w-5 h-5 text-[#999999]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {item.product_slug ? (
                          <Link
                            href={`/products/${item.product_slug}`}
                            className="text-sm font-medium text-[#222222] hover:underline block truncate"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <p className="text-sm font-medium text-[#222222] truncate">
                            {item.name}
                          </p>
                        )}
                        <p className="text-xs text-[#666666] mt-0.5">
                          Antal: {item.quantity} st · {item.price} kr/st
                          {item.color ? ` · ${item.color}` : ""}
                          {item.size ? ` · ${item.size}` : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Steg 2: Koppla spårningsnummer eller ordernummer */}
          <section className="bg-white border border-[#e5e5e5] p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#222222] mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#222222] text-white text-[11px] flex items-center justify-center">
                2
              </span>
              Koppla spårningsnummer eller ordernummer
            </h2>

            {/* Val av typ */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => {
                  setMode("tracking");
                  setSaveError(null);
                  setSaveSuccess(null);
                }}
                className={`h-10 px-3 border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  mode === "tracking"
                    ? "bg-[#222222] text-white border-[#222222]"
                    : "bg-white text-[#222222] border-[#cccccc] hover:border-[#222222]"
                }`}
              >
                <Truck className="w-4 h-4" />
                Spårningsnummer
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("order");
                  setSaveError(null);
                  setSaveSuccess(null);
                }}
                className={`h-10 px-3 border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  mode === "order"
                    ? "bg-[#222222] text-white border-[#222222]"
                    : "bg-white text-[#222222] border-[#cccccc] hover:border-[#222222]"
                }`}
              >
                <Hash className="w-4 h-4" />
                Ordernummer
              </button>
            </div>

            <form onSubmit={handleLink} className="space-y-3">
              {mode === "tracking" ? (
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#444444] mb-1">
                      Spårningsnummer
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="t.ex. 1234567890SE"
                      className="w-full h-10 px-3 border border-[#cccccc] text-sm font-mono text-[#222222] focus:border-[#222222] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#444444] mb-1">
                      Transportör
                    </label>
                    <select
                      value={carrier}
                      onChange={(e) => setCarrier(e.target.value)}
                      className="w-full h-10 px-2.5 border border-[#cccccc] bg-white text-sm text-[#222222] focus:border-[#222222] focus:outline-none"
                    >
                      {CARRIER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#444444] mb-1">
                    Befintligt ordernummer
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="t.ex. SN-MXF5G7TO-27R1"
                    className="w-full h-10 px-3 border border-[#cccccc] text-sm font-mono text-[#222222] focus:border-[#222222] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#767676]">
                    Kopplar {result.delivery.delivery_number} till angiven order och uppdaterar leveransens produktrader från ordern.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 h-10 px-6 bg-[#222222] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#000000] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                {saving ? "Sparar..." : "Koppla & spara"}
              </button>

              {saveError && (
                <div className="flex items-start gap-2 bg-[#fff5f5] border border-[#f5c2c7] text-[#842029] px-3 py-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {saveSuccess && (
                <div className="flex items-start gap-2 bg-[#eff8ed] border border-[#badbcc] text-[#007d49] px-3 py-2.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{saveSuccess}</span>
                </div>
              )}
            </form>
          </section>
        </>
      )}
    </div>
  );
}
