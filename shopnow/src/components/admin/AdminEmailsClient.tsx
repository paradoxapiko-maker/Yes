"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  Loader2,
  Mail,
  Monitor,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  AlertCircle,
} from "lucide-react";
import type { AutomatedEmailType } from "@/lib/emailTemplates";

interface CampaignSummary {
  id: string;
  type: string;
  content_theme: string | null;
  layout_variant: string | null;
  has_real_discounts: boolean;
  discount_fallback: boolean;
  subject: string;
  promo_code: string | null;
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
}

interface PreviewMeta {
  requestedType: string;
  resolvedTheme: string;
  layoutVariant: string;
  copyVariantKey: string;
  showDiscounts: boolean;
  discountFallback: boolean;
  fallbackReason: string | null;
  verifiedDiscountCount: number;
  maxDiscountPercent: number | null;
  productCount: number;
}

interface LogEntry {
  id: string;
  email: string;
  type: string;
  subject: string;
  status: string;
  error_message: string | null;
  created_at: string;
}

interface SegmentCounts {
  new_customers: number;
  returning_customers: number;
  purchased_customers: number;
  abandoned_cart: number;
  unsubscribed_excluded: number;
}

interface DashboardStats {
  senderAddress: string;
  providerConfigured: boolean;
  brevoTransport: string;
  providerLabel: string;
  totalRegisteredUsers: number;
  consentedSubscribers: number;
  segments?: SegmentCounts;
  totalCatalogProductsCount: number;
  activeDiscountProductsCount: number;
  recommendedNextTheme: string;
  recommendedNextLayout: string;
  nextAutoFallbackReason: string | null;
  sendsSinceLastDiscount: number | null;
  lastDiscountSentAt: string | null;
  campaigns: CampaignSummary[];
  recentLogs: LogEntry[];
}

const EMAIL_TYPES: Array<{
  value: AutomatedEmailType;
  label: string;
  description: string;
}> = [
  {
    value: "coupon_campaign",
    label: "Automatisk rabattkupong-kampanj (15–100 %, en åt gången)",
    description:
      "Skickar en aktuell, ej tidigare skickad rabattkupong åt gången (15 %–100 % RABATT) enligt angivna villkor med varierande produktrekommendationer",
  },
  {
    value: "abandoned_cart",
    label: "Övergiven varukorg (påminnelse)",
    description:
      "Automatisk påminnelse med produkterna i kundens varukorg och personlig rabattkupong för samtyckta kunder",
  },
  {
    value: "auto",
    label: "Automatisk variation (rekommenderas)",
    description:
      "Roterar mellan rekommendationer, nyheter, populära produkter och utvalda rabatter",
  },
  {
    value: "recommendations",
    label: "Vanliga rekommendationer",
    description:
      "Varierat produkturval utan rabattfokus — undviker nyligen skickade produkter",
  },
  {
    value: "popular",
    label: "Populära produkter",
    description:
      "Efterfrågade och omtyckta produkter mixade över flera kategorier",
  },
  {
    value: "new_arrivals",
    label: "Nya produkter",
    description:
      "Reklam & nyhetsutskick med de senaste produkterna i butiken",
  },
  {
    value: "promotions",
    label: "Aktuella rabatter",
    description:
      "Visar endast verkliga prissänkningar — faller automatiskt tillbaka till rekommendationer om inga finns",
  },
  {
    value: "personal_reminder",
    label: "Personlig påminnelse",
    description:
      "Personligt utvalda favoriter och påminnelser till medlemmar",
  },
  {
    value: "registration_confirmation",
    label: "Registreringsbekräftelse",
    description:
      "Skickas automatiskt direkt när ett nytt konto registreras",
  },
  {
    value: "welcome",
    label: "Aktuell rabattkupong direkt efter registrering",
    description:
      "Skickas automatiskt direkt efter bekräftad registrering med en aktuell rabattkupong (t.ex. 100 % RABATT) och varierande produktrekommendationer",
  },
  {
    value: "login_member",
    label: "Inloggad medlem",
    description:
      "Skickas automatiskt till registrerade inloggade kunder (max 1 gång / 7 dagar)",
  },
  {
    value: "post_purchase",
    label: "Efter beställning",
    description:
      "Skickas automatiskt efter betald order — exkluderar köpta produkter och respekterar avregistrering",
  },
];

const THEME_LABELS: Record<string, string> = {
  recommendations: "Vanliga rekommendationer",
  popular: "Populära produkter",
  new_arrivals: "Nyheter",
  discounts: "Aktuella rabatter",
};

const LAYOUT_LABELS: Record<string, string> = {
  grid_2col: "2-kolumnsrutnät",
  featured_hero: "Stor huvudprodukt",
  lookbook_split: "Lookbook-rader",
};

const TYPE_LABELS: Record<string, string> = {
  ...Object.fromEntries(EMAIL_TYPES.map((item) => [item.value, item.label])),
  ...THEME_LABELS,
};

function formatDateSv(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("sv-SE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminEmailsClient() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] =
    useState<AutomatedEmailType>("auto");
  const [variationIndex, setVariationIndex] = useState(0);
  const [customSubject, setCustomSubject] = useState("");
  const [customHeadline, setCustomHeadline] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [discountBadge, setDiscountBadge] = useState("");

  const [previewSubject, setPreviewSubject] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewMeta, setPreviewMeta] = useState<PreviewMeta | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop"
  );

  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [syncingCoupons, setSyncingCoupons] = useState(false);
  const [confirmBroadcast, setConfirmBroadcast] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/emails", { cache: "no-store" });
      if (res.ok) {
        const data: DashboardStats = await res.json();
        setStats(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPreview = useCallback(
    async (opts?: {
      type?: AutomatedEmailType;
      subject?: string;
      headline?: string;
      message?: string;
      code?: string;
      badge?: string;
      variation?: number;
    }) => {
      setPreviewLoading(true);
      try {
        const res = await fetch("/api/admin/emails", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "preview",
            type: opts?.type ?? selectedType,
            customSubject: opts?.subject ?? customSubject,
            customHeadline: opts?.headline ?? customHeadline,
            customMessage: opts?.message ?? customMessage,
            promoCode: opts?.code ?? promoCode,
            discountBadge: opts?.badge ?? discountBadge,
            variationIndex: opts?.variation ?? variationIndex,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          setPreviewSubject(json.preview?.subject ?? "");
          setPreviewHtml(json.preview?.html ?? "");
          setPreviewMeta(json.preview?.meta ?? null);
        }
      } finally {
        setPreviewLoading(false);
      }
    },
    [
      selectedType,
      customSubject,
      customHeadline,
      customMessage,
      promoCode,
      discountBadge,
      variationIndex,
    ]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [statsRes, previewRes] = await Promise.all([
          fetch("/api/admin/emails", { cache: "no-store" }),
          fetch("/api/admin/emails", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "preview",
              type: "auto",
            }),
          }),
        ]);
        if (!active) return;
        if (statsRes.ok) {
          const data: DashboardStats = await statsRes.json();
          setStats(data);
        }
        if (previewRes.ok) {
          const json = await previewRes.json();
          setPreviewSubject(json.preview?.subject ?? "");
          setPreviewHtml(json.preview?.html ?? "");
          setPreviewMeta(json.preview?.meta ?? null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function handleTypeChange(nextType: AutomatedEmailType) {
    setSelectedType(nextType);
    setConfirmBroadcast(false);
    setNotice(null);
    await loadPreview({ type: nextType });
  }

  async function handleCycleVariation() {
    const nextIdx = variationIndex + 1;
    setVariationIndex(nextIdx);
    await loadPreview({ variation: nextIdx });
  }

  async function handleSendTest() {
    setNotice(null);
    if (!testEmail.trim()) {
      setNotice({
        kind: "error",
        text: "Ange en e-postadress för testutskicket.",
      });
      return;
    }
    setSendingTest(true);
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          type: selectedType,
          customSubject,
          customHeadline,
          customMessage,
          promoCode,
          discountBadge,
          variationIndex,
          testRecipientEmail: testEmail.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        const firstErr = json.result?.errors?.[0] || json.error;
        setNotice({
          kind: "error",
          text: firstErr || "Testutskicket misslyckades.",
        });
      } else {
        setNotice({
          kind: "success",
          text: `Testmejl skickat från noreply@noweste.com till ${testEmail.trim()}.`,
        });
        await loadStats();
      }
    } catch {
      setNotice({ kind: "error", text: "Nätverksfel vid testutskick." });
    } finally {
      setSendingTest(false);
    }
  }

  async function handleSyncCoupons() {
    setNotice(null);
    setSyncingCoupons(true);
    try {
      const res = await fetch("/api/coupons/sync?force=1", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setNotice({
          kind: "error",
          text: json.error || "Kunde inte synka kuponger från Doxa/API/XML.",
        });
      } else {
        const s = json.sync;
        setNotice({
          kind: "success",
          text: `Kupongsynk klar: ${s.totalCreated} skapade, ${s.totalUpdated} uppdaterade, ${s.totalDeactivated} inaktiverade (${json.activeSyncedCount} aktiva synkade kuponger).`,
        });
        await loadStats();
      }
    } catch {
      setNotice({ kind: "error", text: "Nätverksfel vid kupongsynk." });
    } finally {
      setSyncingCoupons(false);
    }
  }

  async function handleBroadcastCampaign() {
    setNotice(null);
    setSendingCampaign(true);
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          type: selectedType,
          customSubject,
          customHeadline,
          customMessage,
          promoCode,
          discountBadge,
          variationIndex,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({
          kind: "error",
          text: json.error || "Kampanjutskicket misslyckades.",
        });
      } else {
        const r = json.result;
        setNotice({
          kind: r.failedCount > 0 && r.sentCount === 0 ? "error" : "success",
          text: `Kampanj klar: ${r.sentCount} skickade, ${r.failedCount} misslyckade av ${r.recipientCount} godkända registrerade kunder.`,
        });
        setConfirmBroadcast(false);
        await loadStats();
      }
    } catch {
      setNotice({ kind: "error", text: "Nätverksfel vid kampanjutskick." });
    } finally {
      setSendingCampaign(false);
    }
  }

  return (
    <div className="max-w-[1320px] mx-auto px-3 sm:px-6 pt-6 space-y-6 text-[#222222]">
      {/* Topprad */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#e5e5e5] px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#767676]">
            <Link href="/" className="hover:text-[#222222]">
              Noweste
            </Link>
            <span>/</span>
            <Link href="/admin/promo" className="hover:text-[#222222]">
              Admin
            </Link>
            <span>/</span>
            <span className="text-[#222222] font-semibold">
              E-postautomation
            </span>
          </div>
          <h1 className="mt-1 text-[20px] font-bold text-[#222222]">
            Automatisk E-postmarknadsföring
          </h1>
          <p className="text-[12px] text-[#666666]">
            SHEIN-inspirerade utskick från{" "}
            <strong className="text-[#222222]">noreply@noweste.com</strong> –
            endast till registrerade kunder som godkänt marknadsföring.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            disabled={syncingCoupons}
            onClick={() => void handleSyncCoupons()}
            className="inline-flex h-9 items-center gap-1.5 border border-[#fa6338] bg-[#fff7f4] px-3.5 text-[12px] font-semibold uppercase tracking-wider text-[#c2410c] hover:bg-[#ffedd5] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingCoupons ? "animate-spin" : ""}`} />
            Synka Doxa / XML
          </button>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="inline-flex h-9 items-center gap-1.5 border border-[#222222] bg-white px-4 text-[12px] font-semibold uppercase tracking-wider hover:bg-[#f6f6f6] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Uppdatera
          </button>
        </div>
      </div>

      {/* KPI-kort */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#e5e5e5] p-4">
          <div className="flex items-center justify-between text-[#767676]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Avsändaradress
            </span>
            <Mail className="h-4 w-4 text-[#222222]" />
          </div>
          <p className="mt-2 text-[14px] font-bold text-[#222222] truncate">
            {stats?.senderAddress ?? "Noweste <noreply@noweste.com>"}
          </p>
          <p className="mt-1 text-[11px] text-[#007d49] font-medium">
            Kopplad för alla automatiska mejl
          </p>
        </div>

        <div className="bg-white border border-[#e5e5e5] p-4">
          <div className="flex items-center justify-between text-[#767676]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Utskicksleverantör
            </span>
            <Sparkles className="h-4 w-4 text-[#222222]" />
          </div>
          <p className="mt-2 text-[16px] font-bold text-[#222222]">
            {stats?.providerLabel ??
              (stats?.providerConfigured ? "Ansluten" : "Ej konfigurerad")}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            {stats?.brevoTransport?.startsWith("brevo")
              ? "Verifierad avsändare i Brevo krävs för skarp leverans"
              : "Konfigurera BREVO_API_KEY för utskick via Brevo"}
          </p>
        </div>

        <div className="bg-white border border-[#e5e5e5] p-4">
          <div className="flex items-center justify-between text-[#767676]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Registrerade kunder
            </span>
            <Users className="h-4 w-4 text-[#222222]" />
          </div>
          <p className="mt-2 text-[22px] font-bold text-[#222222]">
            {stats?.totalRegisteredUsers ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            Totalt antal konton i databasen
          </p>
        </div>

        <div className="bg-white border border-[#e5e5e5] p-4">
          <div className="flex items-center justify-between text-[#767676]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Godkända mottagare
            </span>
            <ShieldCheck className="h-4 w-4 text-[#007d49]" />
          </div>
          <p className="mt-2 text-[22px] font-bold text-[#007d49]">
            {stats?.consentedSubscribers ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            Endast registrerade med aktivt samtycke
          </p>
        </div>
      </div>

      {/* Aktiva automatiska regler */}
      <div className="bg-white border border-[#e5e5e5] px-5 py-4">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#222222]">
          Aktiva automatiska e-postflöden
        </h2>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
          <div className="border border-[#ececec] bg-[#fafafa] p-3">
            <p className="font-bold text-[#222222]">1. Registrering → Rabattkupong direkt</p>
            <p className="mt-1 text-[#666666]">
              Skickar först registreringsbekräftelse och direkt därefter en aktuell rabattkupong (t.ex. 100 %) med varierande produkter — aldrig alla kuponger samtidigt.
            </p>
          </div>
          <div className="border border-[#ececec] bg-[#fafafa] p-3">
            <p className="font-bold text-[#222222]">2. Automatiska utskick var 12:e timme</p>
            <p className="mt-1 text-[#666666]">
              <code className="bg-white px-1">/api/cron/email-campaigns?type=coupon_12h</code> skickar nya erbjudanden och en oskickad kupong åt gången (15–100 % RABATT) var 12:e timme och fångar upp övergivna varukorgar.
            </p>
          </div>
          <div className="border border-[#ececec] bg-[#fafafa] p-3">
            <p className="font-bold text-[#222222]">3. Spårning av tidigare utskick</p>
            <p className="mt-1 text-[#666666]">
              Håller reda på tidigare skickade kuponger och produkter per kund så samma kupong eller samma produkter inte skickas upprepade gånger.
            </p>
          </div>
          <div className="border border-[#ececec] bg-[#fafafa] p-3">
            <p className="font-bold text-[#222222]">4. 1-klicks avregistrering</p>
            <p className="mt-1 text-[#666666]">
              Varje mejl har personlig avregistreringslänk samt <code className="bg-white px-1">List-Unsubscribe</code>-header.
            </p>
          </div>
        </div>

        {/* Kundsegmentering */}
        {stats?.segments && (
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-[12px] border-t border-[#efefef] pt-3">
            <div className="border border-[#ececec] bg-[#fafafa] px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-[#767676]">
                Nya kunder
              </span>
              <p className="mt-0.5 text-[16px] font-bold text-[#222222]">
                {stats.segments.new_customers}
              </p>
            </div>
            <div className="border border-[#ececec] bg-[#fafafa] px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-[#767676]">
                Återkommande
              </span>
              <p className="mt-0.5 text-[16px] font-bold text-[#222222]">
                {stats.segments.returning_customers}
              </p>
            </div>
            <div className="border border-[#ececec] bg-[#fafafa] px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-[#767676]">
                Har handlat
              </span>
              <p className="mt-0.5 text-[16px] font-bold text-[#007d49]">
                {stats.segments.purchased_customers}
              </p>
            </div>
            <div className="border border-[#ececec] bg-[#fafafa] px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-[#767676]">
                Övergiven varukorg
              </span>
              <p className="mt-0.5 text-[16px] font-bold text-[#fa6338]">
                {stats.segments.abandoned_cart}
              </p>
            </div>
            <div className="border border-[#ececec] bg-[#fafafa] px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-[#767676]">
                Avregistrerade (exkl.)
              </span>
              <p className="mt-0.5 text-[16px] font-bold text-[#767676]">
                {stats.segments.unsubscribed_excluded}
              </p>
            </div>
          </div>
        )}

        {/* Statusrad för verkliga rabatter & rotation */}
        {stats && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px] border-t border-[#efefef] pt-3">
            <div className="flex flex-col">
              <span className="text-[11px] uppercase tracking-wider text-[#767676]">
                Verkliga rabatter i sortimentet
              </span>
              <span className="mt-0.5 font-bold text-[#222222]">
                {stats.activeDiscountProductsCount} st av {stats.totalCatalogProductsCount} produkter
              </span>
              {stats.activeDiscountProductsCount === 0 && (
                <span className="text-[11px] text-[#767676]">
                  Rabattutskick faller automatiskt tillbaka till vanliga rekommendationer.
                </span>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] uppercase tracking-wider text-[#767676]">
                Nästa i automatisk rotation
              </span>
              <span className="mt-0.5 font-bold text-[#222222]">
                {THEME_LABELS[stats.recommendedNextTheme] ?? stats.recommendedNextTheme}
              </span>
              <span className="text-[11px] text-[#767676]">
                Layout: {LAYOUT_LABELS[stats.recommendedNextLayout] ?? stats.recommendedNextLayout}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] uppercase tracking-wider text-[#767676]">
                Rabattfrekvens
              </span>
              <span className="mt-0.5 font-bold text-[#222222]">
                {stats.sendsSinceLastDiscount === null
                  ? "Inget rabattutskick skickat ännu"
                  : `${stats.sendsSinceLastDiscount} utskick sedan senaste rabatt`}
              </span>
              <span className="text-[11px] text-[#767676]">
                Rabatter visas endast vid utvalda utskick (minst 2 utskick &amp; 5 dagars paus)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Kampanjverktyg + Live-förhandsvisning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Vänster: Formulär */}
        <section className="lg:col-span-5 bg-white border border-[#e5e5e5] p-5 space-y-4">
          <h2 className="text-[15px] font-bold text-[#222222]">
            Skapa &amp; skicka utskick
          </h2>

          {/* Välj typ */}
          <div className="space-y-1.5">
            <label className="block text-[12px] font-semibold text-[#222222]">
              Typ av e-postmeddelande
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {EMAIL_TYPES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => void handleTypeChange(item.value)}
                  className={`text-left border px-3 py-2.5 transition-colors cursor-pointer ${
                    selectedType === item.value
                      ? "border-[#000000] bg-[#fafafa]"
                      : "border-[#e5e5e5] bg-white hover:border-[#999999]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-[#222222]">
                      {item.label}
                    </span>
                    {selectedType === item.value && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-[#000000] text-white px-1.5 py-0.5">
                        Vald
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#666666]">
                    {item.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Anpassade fält */}
          <div className="space-y-3 pt-2 border-t border-[#eeeeee]">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#222222] mb-1">
                Ämnesrad (valfritt – lämnas tom för standard)
              </label>
              <input
                type="text"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                placeholder="t.ex. Nya favoriter har landat hos Noweste ✨"
                className="h-9 w-full border border-[#d6d6d6] px-3 text-[12.5px] outline-none focus:border-[#000000]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#222222] mb-1">
                Rubrik i mejlet (valfritt)
              </label>
              <input
                type="text"
                value={customHeadline}
                onChange={(e) => setCustomHeadline(e.target.value)}
                placeholder="t.ex. Veckans nyheter – handplockade för dig"
                className="h-9 w-full border border-[#d6d6d6] px-3 text-[12.5px] outline-none focus:border-[#000000]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#222222] mb-1">
                Meddelandetext (valfritt)
              </label>
              <textarea
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Anpassat kampanjmeddelande eller påminnelse..."
                className="w-full border border-[#d6d6d6] p-2.5 text-[12.5px] outline-none focus:border-[#000000]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#222222] mb-1">
                  Rabattkod (valfritt)
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="NOWESTEEXTRA"
                  className="h-9 w-full border border-[#d6d6d6] px-3 text-[12.5px] uppercase outline-none focus:border-[#000000]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#222222] mb-1">
                  Kampanjbadge (valfritt)
                </label>
                <input
                  type="text"
                  value={discountBadge}
                  onChange={(e) => setDiscountBadge(e.target.value)}
                  placeholder="UPP TILL 40% RABATT"
                  className="h-9 w-full border border-[#d6d6d6] px-3 text-[12.5px] outline-none focus:border-[#000000]"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={previewLoading}
                onClick={() => void loadPreview()}
                className="inline-flex h-9 flex-1 items-center justify-center gap-2 border border-[#222222] bg-white text-[12px] font-bold uppercase tracking-wider hover:bg-[#f6f6f6] cursor-pointer"
              >
                {previewLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                Uppdatera
              </button>
              <button
                type="button"
                disabled={previewLoading}
                onClick={() => void handleCycleVariation()}
                className="inline-flex h-9 flex-1 items-center justify-center gap-2 border border-[#d6d6d6] bg-[#fafafa] text-[12px] font-semibold uppercase tracking-wider hover:border-[#222222] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ny variation
              </button>
            </div>
          </div>

          {/* Testutskick */}
          <div className="pt-3 border-t border-[#eeeeee] space-y-2">
            <label className="block text-[11.5px] font-semibold text-[#222222]">
              Skicka testmejl från noreply@noweste.com
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="din.epost@exempel.se"
                className="h-9 min-w-0 flex-1 border border-[#d6d6d6] px-3 text-[12.5px] outline-none focus:border-[#000000]"
              />
              <button
                type="button"
                disabled={sendingTest}
                onClick={() => void handleSendTest()}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 bg-[#222222] px-4 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#000000] disabled:opacity-60 cursor-pointer"
              >
                {sendingTest ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Testa
              </button>
            </div>
          </div>

          {/* Skarpt utskick till godkända registrerade kunder */}
          <div className="pt-3 border-t border-[#eeeeee] space-y-2">
            {!confirmBroadcast ? (
              <button
                type="button"
                disabled={
                  sendingCampaign || (stats?.consentedSubscribers ?? 0) === 0
                }
                onClick={() => setConfirmBroadcast(true)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 bg-[#000000] text-white text-[12.5px] font-bold uppercase tracking-wider hover:bg-[#333333] disabled:bg-[#999999] cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="h-4 w-4" />
                Skicka till {stats?.consentedSubscribers ?? 0} godkända kunder
              </button>
            ) : (
              <div className="border border-[#000000] bg-[#fafafa] p-3 space-y-2.5">
                <p className="text-[12px] font-medium text-[#222222]">
                  Bekräfta utskick av{" "}
                  <strong>{TYPE_LABELS[selectedType]}</strong> från{" "}
                  <strong>noreply@noweste.com</strong> till{" "}
                  <strong>{stats?.consentedSubscribers ?? 0}</strong>{" "}
                  registrerade kunder med godkänd marknadsföring?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={sendingCampaign}
                    onClick={() => void handleBroadcastCampaign()}
                    className="flex-1 h-9 bg-[#000000] text-white text-[12px] font-bold uppercase tracking-wider hover:bg-[#333333] cursor-pointer"
                  >
                    {sendingCampaign ? "Skickar…" : "Ja, skicka nu"}
                  </button>
                  <button
                    type="button"
                    disabled={sendingCampaign}
                    onClick={() => setConfirmBroadcast(false)}
                    className="h-9 px-4 border border-[#cccccc] bg-white text-[12px] font-semibold hover:bg-[#f4f4f4] cursor-pointer"
                  >
                    Avbryt
                  </button>
                </div>
              </div>
            )}
            {(stats?.consentedSubscribers ?? 0) === 0 && (
              <p className="text-[11px] text-[#767676]">
                Inga registrerade kunder har ännu aktiverat marknadsföringsgodkännande.
                Använd testutskick ovan eller registrera ett konto med godkännanderutan ikryssad.
              </p>
            )}
          </div>

          {notice && (
            <div
              className={`flex items-start gap-2 border px-3 py-2.5 text-[12px] ${
                notice.kind === "success"
                  ? "border-[#007d49]/40 bg-[#eff8ed] text-[#007d49]"
                  : "border-[#fa6338]/40 bg-[#fff5f5] text-[#c0392b]"
              }`}
            >
              {notice.kind === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{notice.text}</span>
            </div>
          )}
        </section>

        {/* Höger: Live-förhandsvisning */}
        <section className="lg:col-span-7 bg-white border border-[#e5e5e5] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e5] px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#767676]">
                Förhandsvisning (SHEIN-inspirerad mall)
              </p>
              <p className="truncate text-[13px] font-bold text-[#222222]">
                Ämne: {previewSubject || "Laddar…"}
              </p>
              {previewMeta && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider">
                  <span className="bg-[#f0f0f0] text-[#222222] px-1.5 py-0.5">
                    Tema: {THEME_LABELS[previewMeta.resolvedTheme] ?? previewMeta.resolvedTheme}
                  </span>
                  <span className="bg-[#f0f0f0] text-[#222222] px-1.5 py-0.5">
                    Layout: {LAYOUT_LABELS[previewMeta.layoutVariant] ?? previewMeta.layoutVariant}
                  </span>
                  {previewMeta.showDiscounts ? (
                    <span className="bg-[#fff0eb] text-[#fa6338] px-1.5 py-0.5">
                      Verkliga rabatter ({previewMeta.verifiedDiscountCount} st)
                    </span>
                  ) : previewMeta.discountFallback ? (
                    <span className="bg-[#fff8e6] text-[#9a6700] px-1.5 py-0.5">
                      Inga aktiva rabatter → Vanliga rekommendationer
                    </span>
                  ) : (
                    <span className="bg-[#eff8ed] text-[#007d49] px-1.5 py-0.5">
                      Utan rabattfokus
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center border border-[#e5e5e5]">
              <button
                type="button"
                onClick={() => setPreviewViewport("desktop")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  previewViewport === "desktop"
                    ? "bg-[#000000] text-white"
                    : "bg-white text-[#666666]"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                Dator
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport("mobile")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  previewViewport === "mobile"
                    ? "bg-[#000000] text-white"
                    : "bg-white text-[#666666]"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobil
              </button>
            </div>
          </div>

          <div className="flex-1 bg-[#ebebeb] p-4 flex justify-center overflow-auto min-h-[620px]">
            {previewHtml ? (
              <iframe
                title="E-postförhandsvisning"
                srcDoc={previewHtml}
                sandbox=""
                className={`bg-white border border-[#d6d6d6] transition-all ${
                  previewViewport === "mobile"
                    ? "w-[375px] h-[680px]"
                    : "w-full max-w-[660px] h-[680px]"
                }`}
              />
            ) : (
              <div className="flex items-center justify-center text-[13px] text-[#666666]">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Genererar förhandsvisning…
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Historik: Kampanjer + Senaste utskicksloggar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#e5e5e5] p-5">
          <h2 className="text-[14px] font-bold text-[#222222] mb-3">
            Senaste kampanjer
          </h2>
          {!stats || stats.campaigns.length === 0 ? (
            <p className="text-[12px] text-[#767676]">
              Inga kampanjer har skickats ännu.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="border-b border-[#e5e5e5] text-[11px] uppercase text-[#767676]">
                  <tr>
                    <th className="py-2 pr-2">Typ</th>
                    <th className="py-2 pr-2">Ämne</th>
                    <th className="py-2 pr-2 text-right">Skickade</th>
                    <th className="py-2 text-right">Datum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f0f0]">
                  {stats.campaigns.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 pr-2 font-semibold whitespace-nowrap">
                        <div>{TYPE_LABELS[c.content_theme ?? c.type] ?? c.type}</div>
                        {c.discount_fallback && (
                          <span className="text-[10px] font-normal text-[#9a6700]">
                            Fallback (inga aktiva rabatter)
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-2 max-w-[200px] truncate">
                        {c.subject}
                      </td>
                      <td className="py-2 pr-2 text-right whitespace-nowrap">
                        <span className="text-[#007d49] font-semibold">
                          {c.sent_count}
                        </span>
                        /{c.recipient_count}
                      </td>
                      <td className="py-2 text-right text-[#767676] whitespace-nowrap">
                        {formatDateSv(c.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-[#e5e5e5] p-5">
          <h2 className="text-[14px] font-bold text-[#222222] mb-3">
            Senaste utskicksloggar
          </h2>
          {!stats || stats.recentLogs.length === 0 ? (
            <p className="text-[12px] text-[#767676]">
              Inga individuella utskick har loggats ännu.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="border-b border-[#e5e5e5] text-[11px] uppercase text-[#767676]">
                  <tr>
                    <th className="py-2 pr-2">Mottagare</th>
                    <th className="py-2 pr-2">Typ</th>
                    <th className="py-2 pr-2">Status</th>
                    <th className="py-2 text-right">Tid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f0f0]">
                  {stats.recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-2 max-w-[170px] truncate">
                        {log.email}
                      </td>
                      <td className="py-2 pr-2 whitespace-nowrap text-[#666666]">
                        {TYPE_LABELS[log.type] ?? log.type}
                      </td>
                      <td className="py-2 pr-2 whitespace-nowrap">
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            log.status === "sent"
                              ? "bg-[#eff8ed] text-[#007d49]"
                              : "bg-[#fff0f0] text-[#c0392b]"
                          }`}
                          title={log.error_message ?? undefined}
                        >
                          {log.status === "sent" ? "Skickad" : "Misslyckad"}
                        </span>
                      </td>
                      <td className="py-2 text-right text-[#767676] whitespace-nowrap">
                        {formatDateSv(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
