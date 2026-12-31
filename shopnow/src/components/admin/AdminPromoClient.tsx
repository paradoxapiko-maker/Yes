"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Save,
  Megaphone,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { PromoMessage } from "@/lib/promoDefaults";

const COLOR_PRESETS = [
  { label: "SHEIN Svart", bg: "#111111", text: "#ffffff" },
  { label: "SHEIN Orange", bg: "#fa6338", text: "#ffffff" },
  { label: "Kampanjröd", bg: "#e8485a", text: "#ffffff" },
  { label: "Ljus Kräm", bg: "#fff4f0", text: "#222222" },
  { label: "Lila Trend", bg: "#5b21b6", text: "#ffffff" },
];

export default function AdminPromoClient() {
  const [messages, setMessages] = useState<PromoMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [newText, setNewText] = useState("");
  const [newBadge, setNewBadge] = useState("KAMPANJ");
  const [newHref, setNewHref] = useState("/products?sale=true");
  const [newBg, setNewBg] = useState("#111111");
  const [newColor, setNewColor] = useState("#ffffff");

  useEffect(() => {
    let active = true;
    fetch("/api/promo-messages?all=true", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          if (active) {
            setError(json?.error || "Kunde inte ladda kampanjmeddelanden.");
          }
          return;
        }
        const data = (await res.json()) as PromoMessage[];
        if (active) setMessages(data);
      })
      .catch(() => {
        if (active) setError("Nätverksfel vid hämtning av kampanjmeddelanden.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newText.trim()) {
      setError("Ange en kampanjtext.");
      return;
    }
    setSavingId("new");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/promo-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: newText.trim(),
          badge: newBadge.trim() || null,
          href: newHref.trim() || null,
          bg_color: newBg,
          text_color: newColor,
          sort_order: messages.length + 1,
          is_active: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || "Kunde inte skapa meddelandet.");
        return;
      }
      setMessages((prev) => [...prev, json as PromoMessage]);
      setNewText("");
      setNotice("Kampanjmeddelande skapat och publicerat.");
    } catch {
      setError("Nätverksfel vid skapande.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleUpdate(msg: PromoMessage) {
    setSavingId(msg.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/promo-messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(msg),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || "Kunde inte uppdatera meddelandet.");
        return;
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? (json as PromoMessage) : m))
      );
      setNotice("Ändringarna sparades.");
    } catch {
      setError("Nätverksfel vid sparning.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id: string) {
    setSavingId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/promo-messages?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json?.error || "Kunde inte ta bort meddelandet.");
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== id));
      setNotice("Kampanjmeddelandet togs bort.");
    } catch {
      setError("Nätverksfel vid borttagning.");
    } finally {
      setSavingId(null);
    }
  }

  function updateLocal(id: string, patch: Partial<PromoMessage>) {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs text-[#666666] hover:text-[#222222] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Tillbaka till Orderadmin
          </Link>
          <h1 className="text-xl font-bold text-[#222222] flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-[#fa6338]" />
            Dynamisk Kampanjheader
          </h1>
          <p className="text-xs text-[#666666] mt-1">
            Lägg till, redigera och växla kampanjmeddelanden som roterar automatiskt i sidhuvudet på både mobil och dator.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 bg-[#fff2f0] border border-[#ffccc7] text-[#cf1322] px-4 py-2.5 text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mb-4 flex items-center gap-2 bg-[#eff8ed] border border-[#b7eb8f] text-[#007d49] px-4 py-2.5 text-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Skapa nytt kampanjmeddelande */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-[#e5e5e5] p-5 mb-6 space-y-4"
      >
        <h2 className="text-sm font-bold text-[#222222] uppercase tracking-wider">
          Nytt kampanjmeddelande
        </h2>

        {/* Live förhandsvisning */}
        <div
          className="h-9 px-3 flex items-center justify-center gap-2 text-xs rounded-[2px] transition-colors"
          style={{ backgroundColor: newBg, color: newColor }}
        >
          {newBadge.trim() && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-white/20 rounded-[2px]">
              {newBadge.trim()}
            </span>
          )}
          <span className="truncate font-medium">
            {newText.trim() || "Förhandsvisning av kampanjmeddelande..."}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#222222] mb-1">
              Meddelandetext *
            </label>
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="t.ex. 20% extra rabatt med koden NOWESTE – Gäller idag!"
              className="w-full h-9 px-3 border border-[#d9d9d9] text-xs text-[#222222] outline-none focus:border-[#222222]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#222222] mb-1">
              Etikett / Badge (valfritt)
            </label>
            <input
              type="text"
              value={newBadge}
              onChange={(e) => setNewBadge(e.target.value)}
              placeholder="KAMPANJ"
              className="w-full h-9 px-3 border border-[#d9d9d9] text-xs text-[#222222] outline-none focus:border-[#222222]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#222222] mb-1">
              Länk (valfritt)
            </label>
            <input
              type="text"
              value={newHref}
              onChange={(e) => setNewHref(e.target.value)}
              placeholder="/products?sale=true"
              className="w-full h-9 px-3 border border-[#d9d9d9] text-xs text-[#222222] outline-none focus:border-[#222222]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#666666]">Färgtema:</span>
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setNewBg(preset.bg);
                  setNewColor(preset.text);
                }}
                className="h-7 px-2.5 text-[11px] font-medium border border-[#d9d9d9] cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: preset.bg, color: preset.text }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingId === "new"}
            className="inline-flex items-center gap-1.5 h-9 px-5 bg-[#222222] hover:bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {savingId === "new" ? "Sparar..." : "Lägg till"}
          </button>
        </div>
      </form>

      {/* Lista befintliga kampanjmeddelanden */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#222222] uppercase tracking-wider">
          Aktiva &amp; sparade meddelanden ({messages.length})
        </h2>

        {loading ? (
          <div className="bg-white border border-[#e5e5e5] p-8 text-center text-xs text-[#666666]">
            Laddar kampanjmeddelanden...
          </div>
        ) : messages.length === 0 ? (
          <div className="bg-white border border-[#e5e5e5] p-8 text-center text-xs text-[#666666]">
            Inga kampanjmeddelanden ännu. Lägg till ett ovan.
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="bg-white border border-[#e5e5e5] p-4 space-y-3"
            >
              <div
                className="h-8 px-3 flex items-center justify-center gap-2 text-xs rounded-[2px]"
                style={{
                  backgroundColor: msg.bg_color,
                  color: msg.text_color,
                  opacity: msg.is_active ? 1 : 0.45,
                }}
              >
                {msg.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-white/20 rounded-[2px]">
                    {msg.badge}
                  </span>
                )}
                <span className="truncate font-medium">{msg.text}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={msg.text}
                  onChange={(e) =>
                    updateLocal(msg.id, { text: e.target.value })
                  }
                  aria-label="Meddelandetext"
                  className="sm:col-span-5 h-8 px-2.5 border border-[#d9d9d9] text-xs text-[#222222] outline-none focus:border-[#222222]"
                />
                <input
                  type="text"
                  value={msg.badge ?? ""}
                  onChange={(e) =>
                    updateLocal(msg.id, { badge: e.target.value || null })
                  }
                  placeholder="Badge"
                  aria-label="Badge"
                  className="sm:col-span-2 h-8 px-2.5 border border-[#d9d9d9] text-xs text-[#222222] outline-none focus:border-[#222222]"
                />
                <input
                  type="text"
                  value={msg.href ?? ""}
                  onChange={(e) =>
                    updateLocal(msg.id, { href: e.target.value || null })
                  }
                  placeholder="/products"
                  aria-label="Länk"
                  className="sm:col-span-3 h-8 px-2.5 border border-[#d9d9d9] text-xs text-[#222222] outline-none focus:border-[#222222]"
                />
                <input
                  type="number"
                  value={msg.sort_order}
                  onChange={(e) =>
                    updateLocal(msg.id, { sort_order: Number(e.target.value) })
                  }
                  aria-label="Ordning"
                  title="Sorteringsordning"
                  className="sm:col-span-2 h-8 px-2.5 border border-[#d9d9d9] text-xs text-[#222222] outline-none focus:border-[#222222]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5 text-[#666666]">
                    Bakgrund
                    <input
                      type="color"
                      value={msg.bg_color}
                      onChange={(e) =>
                        updateLocal(msg.id, { bg_color: e.target.value })
                      }
                      className="h-6 w-7 border border-[#d9d9d9] cursor-pointer"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[#666666]">
                    Text
                    <input
                      type="color"
                      value={msg.text_color}
                      onChange={(e) =>
                        updateLocal(msg.id, { text_color: e.target.value })
                      }
                      className="h-6 w-7 border border-[#d9d9d9] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdate({
                        ...msg,
                        is_active: msg.is_active ? 0 : 1,
                      })
                    }
                    className={`inline-flex items-center gap-1 h-8 px-3 text-xs font-medium border cursor-pointer ${
                      msg.is_active
                        ? "border-[#007d49] text-[#007d49] bg-[#eff8ed]"
                        : "border-[#d9d9d9] text-[#666666] bg-[#f6f6f6]"
                    }`}
                  >
                    {msg.is_active ? (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Aktiv
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Dold
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={savingId === msg.id}
                    onClick={() => handleUpdate(msg)}
                    className="inline-flex items-center gap-1 h-8 px-3 bg-[#222222] hover:bg-black text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" /> Spara
                  </button>

                  <button
                    type="button"
                    disabled={savingId === msg.id}
                    onClick={() => handleDelete(msg.id)}
                    aria-label="Ta bort"
                    className="inline-flex items-center justify-center h-8 w-8 border border-[#ffccc7] text-[#cf1322] hover:bg-[#fff2f0] cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
