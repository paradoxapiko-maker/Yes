"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  LogOut,
  MapPin,
  Package,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  CustomerServiceIcon,
  DeliveryTruckIcon,
  HeartAddIcon,
  ShoppingCartOrderIcon,
  UserAccountIcon,
} from "@/components/ui/CustomIcons";
import type { DeliveryStatus, DeliveryWithDetails } from "@/types";
import { useLocale } from "@/store/localeStore";
import type { UIStrings } from "@/lib/i18n";

type OrderTabKey =
  | "all"
  | "unpaid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

type TimeRangeKey = "all" | "30d" | "3m" | "6m" | "year";
type ViewMode = "orders" | "packages" | "tracking";

const ORDER_TABS: Array<{ key: OrderTabKey; labelKey: keyof UIStrings }> = [
  { key: "all", labelKey: "allOrders" },
  { key: "unpaid", labelKey: "unpaid" },
  { key: "processing", labelKey: "processing" },
  { key: "shipped", labelKey: "shipped" },
  { key: "delivered", labelKey: "delivered" },
  { key: "cancelled", labelKey: "cancelled" },
];

const TIME_RANGES: Array<{
  key: TimeRangeKey;
  labelKey: keyof UIStrings;
  days?: number;
}> = [
  { key: "all", labelKey: "allDates" },
  { key: "30d", labelKey: "last30Days", days: 30 },
  { key: "3m", labelKey: "last3Months", days: 90 },
  { key: "6m", labelKey: "last6Months", days: 180 },
  { key: "year", labelKey: "thisYear" },
];

const STEP_LABEL_MAP: Record<string, keyof UIStrings> = {
  ORDER_RECEIVED: "stepOrderReceived",
  PAYMENT_CONFIRMED: "stepPaymentConfirmed",
  PROCESSING: "stepProcessing",
  SHIPPED: "stepShipped",
  IN_TRANSIT: "stepInTransit",
  OUT_FOR_DELIVERY: "stepOutForDelivery",
  DELIVERED: "stepDelivered",
  CANCELLED: "stepCancelled",
};

function translateStepTitle(
  stepKey: string | undefined,
  fallbackTitle: string,
  t: UIStrings
): string {
  if (!stepKey) return fallbackTitle;
  const uiKey = STEP_LABEL_MAP[stepKey.toUpperCase()];
  return uiKey ? t[uiKey] : fallbackTitle;
}

const STATUS_STYLE: Record<DeliveryStatus, { text: string; bg: string }> = {
  ORDER_RECEIVED: { text: "text-[#555555]", bg: "bg-[#f4f4f4]" },
  PAYMENT_CONFIRMED: { text: "text-[#007d49]", bg: "bg-[#eff8ed]" },
  PROCESSING: { text: "text-[#9a6700]", bg: "bg-[#fdf0d5]" },
  SHIPPED: { text: "text-[#1a56db]", bg: "bg-[#eef4ff]" },
  IN_TRANSIT: { text: "text-[#1a56db]", bg: "bg-[#eef4ff]" },
  OUT_FOR_DELIVERY: { text: "text-[#c44a01]", bg: "bg-[#fff2eb]" },
  DELIVERED: { text: "text-[#007d49]", bg: "bg-[#eff8ed]" },
  CANCELLED: { text: "text-[#c73348]", bg: "bg-[#fff0f2]" },
};

const PAYMENT_LABELS: Record<string, string> = {
  card: "Stripe",
  klarna: "Klarna",
  swish: "Swish",
  paypal: "PayPal",
};

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  const normalized = value.includes("T") ? value : value.replace(" ", "T") + "Z";
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value: string | null, locale = "sv-SE"): string {
  const date = parseDate(value);
  if (!date) return "";
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("sv-SE", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }
}

function formatShortDate(value: string | null, locale = "sv-SE"): string {
  const date = parseDate(value);
  if (!date) return "";
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("sv-SE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  }
}

function currentStepTitle(delivery: DeliveryWithDetails, t: UIStrings): string {
  const current = delivery.timeline.find((step) => step.current);
  const step = current ?? delivery.timeline[delivery.timeline.length - 1];
  if (step) {
    return translateStepTitle(step.key, step.title, t);
  }
  return translateStepTitle(delivery.status, t.processing, t);
}

function matchesTab(delivery: DeliveryWithDetails, tab: OrderTabKey): boolean {
  if (tab === "all") return true;
  if (tab === "unpaid") return delivery.order.payment_status === "UNPAID";
  if (tab === "processing") {
    return (
      delivery.status === "ORDER_RECEIVED" ||
      delivery.status === "PAYMENT_CONFIRMED" ||
      delivery.status === "PROCESSING"
    );
  }
  if (tab === "shipped") {
    return (
      delivery.status === "SHIPPED" ||
      delivery.status === "IN_TRANSIT" ||
      delivery.status === "OUT_FOR_DELIVERY"
    );
  }
  if (tab === "delivered") return delivery.status === "DELIVERED";
  if (tab === "cancelled") return delivery.status === "CANCELLED";
  return true;
}

function matchesTimeRange(
  delivery: DeliveryWithDetails,
  range: TimeRangeKey
): boolean {
  if (range === "all") return true;
  const created = parseDate(delivery.order.created_at);
  if (!created) return true;
  const now = new Date();
  if (range === "year") {
    return created.getFullYear() === now.getFullYear();
  }
  const option = TIME_RANGES.find((r) => r.key === range);
  if (!option?.days) return true;
  const diffMs = now.getTime() - created.getTime();
  return diffMs <= option.days * 24 * 60 * 60 * 1000;
}

export default function OrdersClient({
  initialDeliveries,
}: {
  initialDeliveries: DeliveryWithDetails[];
}) {
  const router = useRouter();
  const { formatPrice, t, language } = useLocale();
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [viewMode, setViewMode] = useState<ViewMode>("orders");
  const [activeTab, setActiveTab] = useState<OrderTabKey>("all");
  const [packageFilter, setPackageFilter] = useState<
    "all" | "processing" | "shipped" | "delivered"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [timeRange, setTimeRange] = useState<TimeRangeKey>("all");
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [trackingDeliveryId, setTrackingDeliveryId] = useState<string | null>(
    null
  );
  const [detailDeliveryId, setDetailDeliveryId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/deliveries", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.deliveries)) {
        setDeliveries(data.deliveries);
        setLastUpdated(new Date());
      }
    } catch {
      // Tyst fel – behåll befintlig data
    }
  }, []);

  // Automatiska uppdateringar utan manuell refresh (befintligt intervall)
  useEffect(() => {
    const interval = setInterval(refresh, 15000);
    return () => clearInterval(interval);
  }, [refresh]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const handleCopy = (value: string, key: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const openTracking = (id: string) => {
    setTrackingDeliveryId(id);
    setViewMode("tracking");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Filtrerade beställningar
  const filteredDeliveries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deliveries.filter((d) => {
      if (!matchesTab(d, activeTab)) return false;
      if (!matchesTimeRange(d, timeRange)) return false;
      if (!q) return true;
      const orderMatch = d.order.order_number?.toLowerCase().includes(q) ?? false;
      const deliveryMatch = d.delivery_number.toLowerCase().includes(q);
      const trackingMatch =
        d.tracking_number?.toLowerCase().includes(q) ?? false;
      const itemMatch = d.items.some((item) =>
        item.name.toLowerCase().includes(q)
      );
      return orderMatch || deliveryMatch || trackingMatch || itemMatch;
    });
  }, [deliveries, activeTab, timeRange, searchQuery]);

  // Paketvy-filtrering (SHEIN "MINA PAKET")
  const filteredPackages = useMemo(() => {
    return deliveries.filter((d) => {
      if (d.status === "CANCELLED") return false;
      if (packageFilter === "all") return true;
      return matchesTab(d, packageFilter);
    });
  }, [deliveries, packageFilter]);

  const tabCounts = useMemo(() => {
    const counts: Record<OrderTabKey, number> = {
      all: deliveries.length,
      unpaid: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const d of deliveries) {
      if (matchesTab(d, "unpaid")) counts.unpaid++;
      if (matchesTab(d, "processing")) counts.processing++;
      if (matchesTab(d, "shipped")) counts.shipped++;
      if (matchesTab(d, "delivered")) counts.delivered++;
      if (matchesTab(d, "cancelled")) counts.cancelled++;
    }
    return counts;
  }, [deliveries]);

  const activeTrackingDelivery = useMemo(
    () => deliveries.find((d) => d.id === trackingDeliveryId) ?? null,
    [deliveries, trackingDeliveryId]
  );

  const activeDetailDelivery = useMemo(
    () => deliveries.find((d) => d.id === detailDeliveryId) ?? null,
    [deliveries, detailDeliveryId]
  );

  /* ═══════════════════════════════════════════════════════════════════
     DEDIKERAD LOGISTIK- & SPÅRNINGSVY (SHEIN.com Logistikdetaljer)
     ═══════════════════════════════════════════════════════════════════ */
  if (viewMode === "tracking" && activeTrackingDelivery) {
    const d = activeTrackingDelivery;
    const statusTitle = currentStepTitle(d, t);
    const style = STATUS_STYLE[d.status] ?? STATUS_STYLE.PROCESSING;
    const latestDoneStep = [...d.timeline].reverse().find((s) => s.done);
    const shippingAddressParts = [
      d.order.shipping_street,
      [d.order.shipping_zip, d.order.shipping_city].filter(Boolean).join(" "),
      d.order.shipping_country,
    ].filter(Boolean);
    const totalPackageQty = d.items.reduce((sum, i) => sum + i.quantity, 0);

    return (
      <div className="min-h-screen bg-[#f6f6f6] lg:bg-[#f7f8fa] pb-16">
        {/* Mobil sticky topprad */}
        <div className="lg:hidden sticky top-0 z-20 bg-white border-b border-[#efefef]">
          <div className="px-3 h-[46px] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setViewMode("orders")}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#222222] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.8} />
              <span>{t.logisticsDetails}</span>
            </button>
            <button
              type="button"
              onClick={() => setDetailDeliveryId(d.id)}
              className="text-[12px] font-medium text-[#666666] hover:text-[#222222] cursor-pointer"
            >
              {t.orderDetails}
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-[1200px] px-3 sm:px-6 pt-4 lg:pt-6">
          {/* Desktop brödsmula */}
          <div className="hidden lg:flex items-center justify-between mb-4">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-[12px] text-[#767676]"
            >
              <Link href="/" className="hover:text-[#222222] transition-colors">
                {t.home}
              </Link>
              <span>/</span>
              <Link
                href="/konto"
                className="hover:text-[#222222] transition-colors"
              >
                {t.myPage}
              </Link>
              <span>/</span>
              <button
                type="button"
                onClick={() => setViewMode("orders")}
                className="hover:text-[#222222] transition-colors cursor-pointer"
              >
                {t.myOrders}
              </button>
              <span>/</span>
              <span className="text-[#222222] font-medium">
                {t.logisticsDetails}
              </span>
            </nav>

            <button
              type="button"
              onClick={() => setViewMode("orders")}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#666666] hover:text-[#000000] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>{t.backToMyOrders}</span>
            </button>
          </div>

          {/* 1. SHEIN.com Statuskort + Horisontell milstolpe-stepper + Transportörsremsa */}
          <section className="bg-white border border-[#e8e8e8] rounded-[6px] lg:rounded-none overflow-hidden mb-4">
            {/* Övre statusfält */}
            <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                    d.status === "CANCELLED"
                      ? "bg-[#fff0f2] text-[#c73348]"
                      : "bg-[#edf9f2] text-[#007d49]"
                  }`}
                >
                  <DeliveryTruckIcon className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-[18px] sm:text-[20px] font-bold text-[#222222] leading-tight">
                      {statusTitle}
                    </h1>
                    <span
                      className={`inline-block px-2 py-0.5 text-[11px] font-semibold ${style.bg} ${style.text}`}
                    >
                      {t.packageLabel} {d.delivery_number}
                    </span>
                  </div>
                  {(d.estimated_delivery || d.order.estimated_delivery) ? (
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#007d49]">
                      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span>
                        {t.estimatedDelivery}:{" "}
                        {d.estimated_delivery || d.order.estimated_delivery}
                      </span>
                    </p>
                  ) : (
                    <p className="mt-1 text-[12px] text-[#767676]">
                      {t.statusAutoUpdates}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {lastUpdated && (
                  <span className="hidden sm:inline text-[11px] text-[#888888]">
                    {t.updated}{" "}
                    {lastUpdated.toLocaleTimeString(language, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setDetailDeliveryId(d.id)}
                  className="hidden lg:inline-flex h-9 items-center border border-[#222222] bg-white px-4 text-[12px] font-bold uppercase tracking-wider text-[#222222] hover:bg-[#222222] hover:text-white transition-colors cursor-pointer"
                >
                  {t.orderDetails}
                </button>
              </div>
            </div>

            {/* Horisontell framstegsmätare (SHEIN.com stepper) */}
            {d.status !== "CANCELLED" && d.timeline.length > 0 && (
              <div className="px-4 py-5 sm:px-8 sm:py-6 border-b border-[#efefef]">
                <div className="overflow-x-auto scrollbar-none pb-1">
                  <div className="flex min-w-[480px] items-start justify-between">
                    {d.timeline.map((step, idx) => {
                      const isLast = idx === d.timeline.length - 1;
                      const nextStepDone = d.timeline[idx + 1]?.done ?? false;
                      return (
                        <div
                          key={step.key}
                          className="relative flex flex-1 flex-col items-center text-center px-1.5"
                        >
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className={`absolute left-1/2 top-[11px] h-[2px] w-full ${
                                step.done && nextStepDone
                                  ? "bg-[#007d49]"
                                  : step.done
                                    ? "bg-gradient-to-r from-[#007d49] to-[#e5e5e5]"
                                    : "bg-[#e5e5e5]"
                              }`}
                            />
                          )}
                          <span
                            className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                              step.current
                                ? "border-[#007d49] bg-[#007d49] text-white ring-4 ring-[#007d49]/15"
                                : step.done
                                  ? "border-[#007d49] bg-[#007d49] text-white"
                                  : "border-[#d8d8d8] bg-white text-transparent"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          </span>
                          <span
                            className={`mt-2.5 text-[11.5px] leading-snug ${
                              step.current
                                ? "font-bold text-[#007d49]"
                                : step.done
                                  ? "font-semibold text-[#222222]"
                                  : "text-[#999999]"
                            }`}
                          >
                            {translateStepTitle(step.key, step.title, t)}
                          </span>
                          {step.date && step.done && (
                            <span className="mt-0.5 text-[10.5px] text-[#888888]">
                              {formatShortDate(step.date, language)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Transportör, Spårningsnummer & Ordernummer (SHEIN.com metadata-rad) */}
            <div className="px-4 py-3.5 sm:px-6 bg-[#fafafa] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
              <div>
                <p className="text-[11px] text-[#888888] mb-0.5">{t.carrier}</p>
                <p className="font-semibold text-[#222222] flex items-center gap-1.5">
                  <DeliveryTruckIcon className="h-3.5 w-3.5 text-[#007d49] shrink-0" />
                  <span>{d.carrier || t.standardShipping}</span>
                </p>
              </div>

              <div>
                <p className="text-[11px] text-[#888888] mb-0.5">
                  {t.trackingNumber}
                </p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-[#222222] break-all">
                    {d.tracking_number?.trim() || t.trackingPending}
                  </span>
                  {d.tracking_number?.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(d.tracking_number!.trim(), `track-${d.id}`)
                      }
                      aria-label={t.copy}
                      className="inline-flex items-center gap-1 border border-[#d9d9d9] bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#222222] hover:border-[#222222] cursor-pointer"
                    >
                      {copiedKey === `track-${d.id}` ? (
                        <>
                          <Check className="h-3 w-3 text-[#007d49]" />
                          <span className="text-[#007d49]">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>{t.copy}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] text-[#888888] mb-0.5">
                  {t.orderNumber}
                </p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-[#222222]">
                    {d.order.order_number?.trim() || t.orderNumberPending}
                  </span>
                  {d.order.order_number?.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          d.order.order_number.trim(),
                          `track-order-${d.id}`
                        )
                      }
                      aria-label={t.copy}
                      className="text-[#888888] hover:text-[#222222] cursor-pointer"
                    >
                      {copiedKey === `track-order-${d.id}` ? (
                        <Check className="h-3.5 w-3.5 text-[#007d49]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center lg:justify-end">
                {d.tracking_url ? (
                  <a
                    href={d.tracking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 bg-[#222222] px-4 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#000000] transition-colors"
                  >
                    <span>{t.trackWithCarrier}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-[11px] text-[#767676]">
                    {totalPackageQty}{" "}
                    {totalPackageQty === 1 ? t.itemSingular : t.itemPlural}
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* 2. Tvåkolumnslogistik: Detaljerad tidslinje (vänster) + Adress, Innehåll & Support (höger) */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-4 items-start">
            {/* Vertikal tidslinje steg för steg (SHEIN.com tracking feed) */}
            <section className="bg-white border border-[#e8e8e8] rounded-[6px] lg:rounded-none p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#efefef] pb-3.5">
                <h2 className="text-[15px] font-bold uppercase tracking-wide text-[#222222]">
                  {t.logisticsTimeline}
                </h2>
                {latestDoneStep?.location && (
                  <span className="inline-flex items-center gap-1 bg-[#edf9f2] px-2.5 py-1 text-[11.5px] text-[#007d49] font-semibold">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{latestDoneStep.location}</span>
                  </span>
                )}
              </div>

              {d.status === "CANCELLED" ? (
                <div className="bg-[#fff5f5] border border-[#fa6338]/30 p-4 text-[13px] text-[#c73348]">
                  {t.orderCancelledNotice}
                </div>
              ) : (
                <ol className="relative">
                  {[...d.timeline].reverse().map((step, index, arr) => {
                    const isLast = index === arr.length - 1;
                    return (
                      <li
                        key={step.key}
                        className="relative flex gap-4 pb-6 last:pb-0"
                      >
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[9px] top-5 bottom-0 w-[1.5px] ${
                              step.done ? "bg-[#007d49]/40" : "bg-[#e8e8e8]"
                            }`}
                          />
                        )}
                        <span
                          className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            step.current
                              ? "border-[#007d49] bg-[#007d49] text-white ring-4 ring-[#007d49]/15"
                              : step.done
                                ? "border-[#222222] bg-[#222222] text-white"
                                : "border-[#dcdcdc] bg-white text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p
                              className={`text-[13.5px] ${
                                step.current
                                  ? "font-bold text-[#007d49]"
                                  : step.done
                                    ? "font-semibold text-[#222222]"
                                    : "font-normal text-[#a0a0a0]"
                              }`}
                            >
                              {translateStepTitle(step.key, step.title, t)}
                              {step.current && (
                                <span className="ml-2 inline-block h-2 w-2 rounded-full bg-[#007d49] animate-pulse align-middle" />
                              )}
                            </p>
                            {step.date && (
                              <span className="text-[11.5px] text-[#888888] tabular-nums">
                                {formatDate(step.date, language)}
                              </span>
                            )}
                          </div>
                          {step.description && (
                            <p
                              className={`mt-1 text-[12px] leading-relaxed ${
                                step.done ? "text-[#666666]" : "text-[#b0b0b0]"
                              }`}
                            >
                              {step.description}
                            </p>
                          )}
                          {step.location && step.done && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#767676]">
                              <MapPin className="h-3 w-3" />
                              <span>{step.location}</span>
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {/* Högerkolumn: Leveransadress + Innehåll i paketet + Kundservice */}
            <aside className="space-y-4">
              {shippingAddressParts.length > 0 && (
                <section className="bg-white border border-[#e8e8e8] rounded-[6px] lg:rounded-none p-5">
                  <h2 className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-[#222222] pb-2.5 border-b border-[#f0f0f0]">
                    <MapPin
                      className="h-4 w-4 text-[#222222]"
                      strokeWidth={1.8}
                    />
                    <span>{t.shippingAddress}</span>
                  </h2>
                  <div className="space-y-1 text-[12.5px] text-[#555555]">
                    {d.order.customer_name && (
                      <p className="font-semibold text-[#222222]">
                        {d.order.customer_name}
                      </p>
                    )}
                    {shippingAddressParts.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                    {d.order.customer_phone && (
                      <p className="pt-1 text-[#767676]">
                        {d.order.customer_phone}
                      </p>
                    )}
                  </div>
                </section>
              )}

              <section className="bg-white border border-[#e8e8e8] rounded-[6px] lg:rounded-none p-5">
                <div className="mb-3 flex items-center justify-between pb-2.5 border-b border-[#f0f0f0]">
                  <h2 className="text-[13px] font-bold uppercase tracking-wide text-[#222222]">
                    {t.packageContents} ({totalPackageQty})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setDetailDeliveryId(d.id)}
                    className="text-[11.5px] text-[#666666] hover:text-[#222222] underline underline-offset-2 cursor-pointer"
                  >
                    {t.details}
                  </button>
                </div>
                <ul className="divide-y divide-[#f2f2f2]">
                  {d.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <Link
                        href={
                          item.product_slug
                            ? `/products/${item.product_slug}`
                            : "#"
                        }
                        className="relative h-[72px] w-[54px] shrink-0 overflow-hidden bg-[#f6f6f6]"
                      >
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center">
                            <Package className="h-4 w-4 text-[#cccccc]" />
                          </span>
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={
                            item.product_slug
                              ? `/products/${item.product_slug}`
                              : "#"
                          }
                          className="line-clamp-2 text-[12px] leading-snug text-[#222222] hover:underline"
                        >
                          {item.name}
                        </Link>
                        {(item.color || item.size) && (
                          <p className="mt-1 inline-block bg-[#f5f5f5] px-1.5 py-0.5 text-[10.5px] text-[#666666]">
                            {[item.color, item.size]
                              .filter(Boolean)
                              .join(" / ")}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-baseline justify-between text-[12px]">
                          <span className="font-bold text-[#222222]">
                            {formatPrice(item.price)}
                          </span>
                          <span className="text-[#767676]">×{item.quantity}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="bg-white border border-[#e8e8e8] rounded-[6px] lg:rounded-none p-5">
                <div className="flex items-start gap-3">
                  <CustomerServiceIcon className="h-4 w-4 text-[#222222] mt-0.5 shrink-0" />
                  <div className="text-[12px]">
                    <p className="font-bold text-[#222222]">
                      {t.deliveryQuestionsTitle}
                    </p>
                    <p className="mt-0.5 text-[#666666] leading-relaxed">
                      {t.deliveryQuestionsDesc}
                    </p>
                    <div className="mt-2.5 flex items-center gap-4">
                      <Link
                        href="/contact"
                        className="font-semibold text-[#222222] underline underline-offset-2 hover:text-[#fa6338]"
                      >
                        {t.contactUs}
                      </Link>
                      <Link
                        href="/shipping"
                        className="text-[#666666] hover:text-[#222222] underline underline-offset-2"
                      >
                        {t.shippingInfo}
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     HUVUDVY: MINA BESTÄLLNINGAR & MINA PAKET (SHEIN Desktop + Mobile)
     ═══════════════════════════════════════════════════════════════════ */
  return (
    <div className="mx-auto max-w-[1350px] px-0 sm:px-6 pt-0 sm:pt-4">
      {/* Brödsmula (desktop — SHEIN "Hem / Mina Beställningar") */}
      <nav
        aria-label="Breadcrumb"
        className="hidden lg:flex items-center gap-2 text-[12px] text-[#767676] mb-5"
      >
        <Link href="/" className="hover:text-[#222222] transition-colors">
          {t.home}
        </Link>
        <span>/</span>
        <Link href="/konto" className="hover:text-[#222222] transition-colors">
          {t.myPage}
        </Link>
        <span>/</span>
        <span className="text-[#222222]">
          {viewMode === "packages" ? t.myPackages : t.myOrders}
        </span>
      </nav>

      {/* Mobil topprad */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#f0f0f0] px-2.5 py-2">
        <div className="flex items-center gap-2">
          <Link
            href="/konto"
            aria-label={t.myPage}
            className="flex h-8 w-7 shrink-0 items-center justify-center text-[#222222]"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.8} />
          </Link>

          <div className="flex flex-1 min-w-0 items-center h-[34px] rounded-[6px] bg-[#f5f5f5] px-2.5">
            <Search
              className="h-3.5 w-3.5 shrink-0 text-[#767676] mr-1.5"
              strokeWidth={1.8}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.orderSearchPlaceholder}
              className="flex-1 min-w-0 bg-transparent text-[12px] text-[#222222] placeholder-[#767676] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t.clear}
                className="flex h-4 w-4 items-center justify-center rounded-full bg-[#959595] text-white"
              >
                <X className="h-2.5 w-2.5" strokeWidth={2.75} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFilterDrawerOpen(true)}
            aria-label={t.filter}
            className={`flex h-8 w-8 shrink-0 items-center justify-center ${
              timeRange !== "all" ? "text-[#000000]" : "text-[#444444]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() =>
              setViewMode((v) => (v === "packages" ? "orders" : "packages"))
            }
            aria-label={t.myPackages}
            className={`flex h-8 px-2 shrink-0 items-center gap-1 rounded-[4px] border text-[11px] font-semibold ${
              viewMode === "packages"
                ? "border-[#000000] bg-[#000000] text-white"
                : "border-[#e5e5e5] bg-white text-[#222222]"
            }`}
          >
            <DeliveryTruckIcon className="h-3.5 w-3.5" />
            <span>{t.packages}</span>
          </button>
        </div>
      </div>

      {/* Desktop 2-kolumnslayout: Vänster Egen sida + Höger Mina Beställningar */}
      <div className="flex items-start gap-8">
        {/* Vänster kontomeny (desktop — SHEIN 220px) */}
        <aside className="hidden lg:block w-[220px] shrink-0 pt-1">
          <h2 className="text-[18px] font-bold text-[#222222] mb-5">
            {t.myPage}
          </h2>
          <div className="space-y-5 text-[13px]">
            <div>
              <p className="mb-2.5 text-[14px] font-bold text-[#222222]">
                {t.myAccount}
              </p>
              <ul className="space-y-2 text-[#666666]">
                <li>
                  <Link
                    href="/konto"
                    className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                  >
                    <UserAccountIcon className="h-4 w-4" />
                    <span>{t.account}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/account"
                    className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                  >
                    <UserAccountIcon className="h-4 w-4" />
                    <span>{t.myProfile}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/wishlist"
                    className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                  >
                    <HeartAddIcon className="h-4 w-4" />
                    <span>{t.wishlist}</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div className="border-t border-[#f0f0f0] pt-4">
              <p className="mb-2.5 text-[14px] font-bold text-[#222222]">
                {t.myOrders}
              </p>
              <ul className="space-y-2">
                {ORDER_TABS.slice(0, 5).map((tab) => {
                  const active =
                    viewMode === "orders" && activeTab === tab.key;
                  return (
                    <li key={tab.key}>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode("orders");
                          setActiveTab(tab.key);
                        }}
                        className={`flex w-full items-center justify-between text-left transition-colors cursor-pointer ${
                          active
                            ? "font-bold text-[#000000]"
                            : "text-[#666666] hover:text-[#000000]"
                        }`}
                      >
                        <span>{t[tab.labelKey]}</span>
                        {tabCounts[tab.key] > 0 && (
                          <span className="text-[11px] text-[#959595]">
                            {tabCounts[tab.key]}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
                <li>
                  <button
                    type="button"
                    onClick={() => setViewMode("packages")}
                    className={`flex w-full items-center justify-between text-left transition-colors cursor-pointer ${
                      viewMode === "packages"
                        ? "font-bold text-[#000000]"
                        : "text-[#666666] hover:text-[#000000]"
                    }`}
                  >
                    <span>{t.myPackagesAndLogistics}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#999999]" />
                  </button>
                </li>
              </ul>
            </div>

            <div className="border-t border-[#f0f0f0] pt-4 space-y-2.5">
              <Link
                href="/contact"
                className="flex items-center gap-2 text-[#666666] hover:text-[#000000] transition-colors"
              >
                <CustomerServiceIcon className="h-4 w-4" />
                <span>{t.customerService}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 text-[#666666] hover:text-[#000000] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.6} />
                <span>{t.signOut}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Höger huvudpanel */}
        <div className="min-w-0 flex-1">
          {/* Desktop rubrik + SHEIN "Paket >"-knapp */}
          <div className="hidden lg:flex items-center justify-between gap-4 pb-5">
            <h1 className="flex items-center gap-2.5 text-[22px] font-bold uppercase tracking-wide text-[#000000]">
              <ShoppingCartOrderIcon className="h-6 w-6 text-[#222222]" />
              <span>
                {viewMode === "packages"
                  ? `${t.myPackages} (${filteredPackages.length})`
                  : t.myOrders}
              </span>
            </h1>
            <button
              type="button"
              onClick={() =>
                setViewMode((v) => (v === "packages" ? "orders" : "packages"))
              }
              className="inline-flex h-[44px] items-center gap-2.5 border border-[#e5e5e5] bg-white px-4 text-[13px] font-bold text-[#222222] hover:border-[#000000] transition-colors cursor-pointer"
            >
              <DeliveryTruckIcon className="h-5 w-5 text-[#222222]" />
              <span>
                {viewMode === "packages"
                  ? t.viewAllOrders
                  : `${t.packages} (${deliveries.filter((d) => d.status !== "CANCELLED").length})`}
              </span>
              <ChevronRight className="h-4 w-4 text-[#666666]" />
            </button>
          </div>

          {viewMode === "packages" ? (
            /* ── MINA PAKET / LOGISTIK-ÖVERSIKT (SHEIN /orders/myPackage) ── */
            <div className="px-3 sm:px-0 pt-3 sm:pt-0">
              <div className="flex flex-wrap items-center gap-2 mb-5">
                {(
                  [
                    { key: "all", labelKey: "allPackages" },
                    { key: "processing", labelKey: "toBeShipped" },
                    { key: "shipped", labelKey: "inTransit" },
                    { key: "delivered", labelKey: "delivered" },
                  ] as const
                ).map((pill) => {
                  const active = packageFilter === pill.key;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setPackageFilter(pill.key)}
                      className={`h-[34px] rounded-full px-4 text-[12px] transition-colors cursor-pointer ${
                        active
                          ? "border border-[#222222] bg-white font-bold text-[#222222]"
                          : "bg-[#f5f5f5] text-[#666666] hover:bg-[#ebebeb]"
                      }`}
                    >
                      {t[pill.labelKey]}
                    </button>
                  );
                })}
              </div>

              {filteredPackages.length === 0 ? (
                <div className="py-16 text-center">
                  <Package
                    className="mx-auto mb-3 h-11 w-11 text-[#cccccc]"
                    strokeWidth={1.3}
                  />
                  <p className="text-[13px] text-[#767676]">
                    {t.noPackagesWithStatus}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredPackages.map((d) => {
                    const statusTitle = currentStepTitle(d, t);
                    const style =
                      STATUS_STYLE[d.status] ?? STATUS_STYLE.PROCESSING;
                    const latestStep = [...d.timeline]
                      .reverse()
                      .find((s) => s.done);

                    return (
                      <article
                        key={d.id}
                        className="border border-[#ebebeb] bg-white rounded-[6px] lg:rounded-none overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#f7f8fa] border-b border-[#efefef]">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-bold ${style.bg} ${style.text}`}
                            >
                              {statusTitle}
                            </span>
                            <span className="text-[12px] font-semibold text-[#222222]">
                              {d.carrier || t.standardShipping}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#666666]">
                              <span>
                                · {d.tracking_number?.trim() || t.trackingPending}
                              </span>
                              {d.tracking_number?.trim() && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(
                                      d.tracking_number!.trim(),
                                      `pkg-track-${d.id}`
                                    )
                                  }
                                  aria-label={t.copy}
                                  className="text-[#888888] hover:text-[#222222] cursor-pointer"
                                >
                                  {copiedKey === `pkg-track-${d.id}` ? (
                                    <Check className="h-3.5 w-3.5 text-[#007d49]" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              )}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openTracking(d.id)}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#007d49] hover:underline cursor-pointer"
                          >
                            <span>{t.logisticsDetails}</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="p-4 sm:p-5">
                          {latestStep && (
                            <button
                              type="button"
                              onClick={() => openTracking(d.id)}
                              className="w-full text-left flex items-start gap-2.5 bg-[#f4fbf7] hover:bg-[#eaf7f0] px-3.5 py-2.5 text-[12px] transition-colors cursor-pointer"
                            >
                              <DeliveryTruckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#007d49]" />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-[#007d49]">
                                  {translateStepTitle(
                                    latestStep.key,
                                    latestStep.title,
                                    t
                                  )}
                                  {latestStep.location
                                    ? ` · ${latestStep.location}`
                                    : ""}
                                </p>
                                {latestStep.description && (
                                  <p className="text-[#555555] mt-0.5">
                                    {latestStep.description}
                                  </p>
                                )}
                              </div>
                            </button>
                          )}

                          <div className="mt-3.5 flex items-center justify-between gap-3">
                            <div className="flex gap-2 overflow-x-auto">
                              {d.items.slice(0, 6).map((item) => (
                                <div
                                  key={item.id}
                                  className="relative h-[68px] w-[51px] shrink-0 overflow-hidden bg-[#f6f6f6]"
                                >
                                  {item.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <span className="flex h-full w-full items-center justify-center">
                                      <Package className="h-4 w-4 text-[#cccccc]" />
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => openTracking(d.id)}
                              className="h-[34px] shrink-0 bg-[#222222] px-5 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#000000] transition-colors cursor-pointer"
                            >
                              {t.trackPackage}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* ── MINA BESTÄLLNINGAR (FLIKAR + SÖK + FILTER + ORDERKORT) ── */
            <div>
              {/* Statusflikar + desktop sökfält & filterknapp */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-[#ebebeb] bg-white px-3 sm:px-0">
                <div
                  role="tablist"
                  aria-label={t.status}
                  className="flex items-center gap-5 sm:gap-6 overflow-x-auto scrollbar-none h-[42px]"
                >
                  {ORDER_TABS.map((tab) => {
                    const active = activeTab === tab.key;
                    const count = tabCounts[tab.key];
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.key)}
                        className={`relative shrink-0 h-full inline-flex items-center gap-1 text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? "font-bold text-[#222222]"
                            : "font-normal text-[#666666] hover:text-[#222222]"
                        }`}
                      >
                        <span>{t[tab.labelKey]}</span>
                        {count > 0 && (
                          <span className="text-[11px] text-[#959595]">
                            ({count})
                          </span>
                        )}
                        {active && (
                          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 lg:left-0 lg:translate-x-0 w-6 lg:w-full h-[2.5px] lg:h-[2px] bg-[#222222]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Desktop sök & filter */}
                <div className="hidden lg:flex items-center gap-2 pb-2 shrink-0">
                  <div className="flex h-[36px] w-[220px] items-center border border-[#e5e5e5] bg-white px-2.5 focus-within:border-[#222222]">
                    <Search
                      className="h-3.5 w-3.5 shrink-0 text-[#767676] mr-1.5"
                      strokeWidth={1.8}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.orderSearchPlaceholder}
                      className="min-w-0 flex-1 bg-transparent text-[12px] text-[#222222] placeholder-[#959595] outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label={t.clear}
                        className="text-[#959595] hover:text-[#222222] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setFilterDrawerOpen(true)}
                    className={`flex h-[36px] items-center gap-1.5 border px-3 text-[12px] font-semibold transition-colors cursor-pointer ${
                      timeRange !== "all"
                        ? "border-[#000000] bg-[#000000] text-white"
                        : "border-[#e5e5e5] bg-white text-[#222222] hover:border-[#000000]"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>{t.filter}</span>
                  </button>
                </div>
              </div>

              {/* Aktivt tidsfilter-piller */}
              {timeRange !== "all" && (
                <div className="mt-3 px-3 sm:px-0 flex items-center gap-2 text-[12px]">
                  <span className="inline-flex items-center gap-1.5 bg-[#f5f5f5] px-2.5 py-1 text-[#222222]">
                    <span>
                      {t.period}:{" "}
                      {
                        t[
                          TIME_RANGES.find((r) => r.key === timeRange)
                            ?.labelKey ?? "allDates"
                        ]
                      }
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimeRange("all")}
                      aria-label={t.clear}
                      className="text-[#666666] hover:text-[#000000] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                </div>
              )}

              {/* Orderlista eller tomt läge */}
              <div className="mt-4 px-3 sm:px-0">
                {filteredDeliveries.length === 0 ? (
                  <div className="py-16 sm:py-20 text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#f6f6f6]">
                      <ShoppingCartOrderIcon className="h-7 w-7 text-[#222222]" />
                    </div>
                    <p className="text-[14px] font-semibold text-[#222222]">
                      {deliveries.length === 0
                        ? t.emptyOrdersTitle
                        : t.noMatchingOrdersTitle}
                    </p>
                    <p className="mt-1 text-[12px] text-[#767676]">
                      {deliveries.length === 0
                        ? t.emptyOrdersDesc
                        : t.noMatchingOrdersDesc}
                    </p>
                    {deliveries.length === 0 ? (
                      <Link
                        href="/products"
                        className="mt-5 inline-flex h-[40px] items-center justify-center bg-[#000000] px-7 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] transition-colors"
                      >
                        {t.startShopping}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("all");
                          setSearchQuery("");
                          setTimeRange("all");
                        }}
                        className="mt-4 inline-flex h-[36px] items-center justify-center border border-[#222222] px-5 text-[12px] font-bold uppercase text-[#222222] hover:bg-[#f6f6f6] cursor-pointer"
                      >
                        {t.viewAllOrders}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* SHEIN.com Desktop kolumnrubrik för ordertabell */}
                    <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_130px_135px_160px] gap-4 bg-[#f7f8fa] border border-[#ebebeb] px-4 py-2.5 mb-3 text-[12px] font-semibold text-[#666666]">
                      <span>{t.productDetails}</span>
                      <span className="text-center">{t.total}</span>
                      <span className="text-center">{t.status}</span>
                      <span className="text-right">{t.action}</span>
                    </div>

                    <div className="space-y-3.5">
                    {filteredDeliveries.map((delivery) => {
                      const statusTitle = currentStepTitle(delivery, t);
                      const style =
                        STATUS_STYLE[delivery.status] ??
                        STATUS_STYLE.PROCESSING;
                      const latestDoneStep = [...delivery.timeline]
                        .reverse()
                        .find((s) => s.done);
                      const totalQty = delivery.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      );
                      const firstSlug = delivery.items[0]?.product_slug;

                      return (
                        <article
                          key={delivery.id}
                          className="rounded-[6px] lg:rounded-none overflow-hidden border border-[#ebebeb] bg-white"
                        >
                          {/* Orderhuvud: Datum, Ordernummer (+ kopiera), Leveransnr, Mobil-status */}
                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-[#efefef] bg-[#f7f8fa] px-4 py-2.5 text-[12px]">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#666666]">
                              <span>
                                {formatShortDate(
                                  delivery.order.created_at,
                                  language
                                )}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <span>{t.orderNumber}:</span>
                                <strong className="font-semibold text-[#222222]">
                                  {delivery.order.order_number?.trim() ||
                                    t.orderNumberPending}
                                </strong>
                                {delivery.order.order_number?.trim() && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy(
                                        delivery.order.order_number.trim(),
                                        `order-${delivery.id}`
                                      )
                                    }
                                    aria-label={t.copy}
                                    className="text-[#888888] hover:text-[#000000] cursor-pointer"
                                  >
                                    {copiedKey === `order-${delivery.id}` ? (
                                      <Check className="h-3.5 w-3.5 text-[#007d49]" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                )}
                              </span>
                              <span className="hidden sm:inline text-[#888888]">
                                {t.packageLabel}: {delivery.delivery_number}
                              </span>
                            </div>

                            <span
                              className={`lg:hidden px-2 py-0.5 text-[11px] font-bold ${style.bg} ${style.text}`}
                            >
                              {statusTitle}
                            </span>
                            {delivery.carrier && (
                              <span className="hidden lg:inline-flex items-center gap-1 text-[11.5px] text-[#767676]">
                                <DeliveryTruckIcon className="h-3.5 w-3.5 text-[#666666]" />
                                <span>{delivery.carrier}</span>
                              </span>
                            )}
                          </div>

                          {/* Klickbar logistikremsa (SHEIN grön-tonad leveransstatus) */}
                          {latestDoneStep && delivery.status !== "CANCELLED" && (
                            <button
                              type="button"
                              onClick={() => openTracking(delivery.id)}
                              className="flex w-full items-center justify-between gap-3 border-b border-[#efefef] bg-[#f4fbf7] px-4 py-2 text-left hover:bg-[#eaf7f0] transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0 text-[12px]">
                                <DeliveryTruckIcon className="h-3.5 w-3.5 shrink-0 text-[#007d49]" />
                                <span className="truncate font-semibold text-[#007d49]">
                                  {translateStepTitle(
                                    latestDoneStep.key,
                                    latestDoneStep.title,
                                    t
                                  )}
                                  {latestDoneStep.location
                                    ? ` · ${latestDoneStep.location}`
                                    : ""}
                                </span>
                                {latestDoneStep.date && (
                                  <span className="hidden sm:inline shrink-0 text-[11px] text-[#767676]">
                                    {formatDate(latestDoneStep.date, language)}
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11.5px] font-semibold text-[#007d49]">
                                <span>{t.logisticsDetails}</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          )}

                          {/* DESKTOP SHEIN.com 4-kolumns orderrad */}
                          <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_130px_135px_160px] gap-4 px-4 py-4 items-center">
                            {/* Kolumn 1: Produkter */}
                            <ul className="divide-y divide-[#f3f3f3] min-w-0">
                              {delivery.items.map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                                >
                                  <Link
                                    href={
                                      item.product_slug
                                        ? `/products/${item.product_slug}`
                                        : "#"
                                    }
                                    className="relative h-[84px] w-[63px] shrink-0 overflow-hidden bg-[#f6f6f6]"
                                  >
                                    {item.image ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={item.image}
                                        alt={item.name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <span className="flex h-full w-full items-center justify-center">
                                        <Package className="h-5 w-5 text-[#cccccc]" />
                                      </span>
                                    )}
                                  </Link>

                                  <div className="min-w-0 flex-1">
                                    <Link
                                      href={
                                        item.product_slug
                                          ? `/products/${item.product_slug}`
                                          : "#"
                                      }
                                      className="line-clamp-2 text-[13px] leading-[18px] text-[#222222] hover:underline"
                                    >
                                      {item.name}
                                    </Link>
                                    {(item.color || item.size) && (
                                      <span className="mt-1 inline-block bg-[#f5f5f5] px-1.5 py-0.5 text-[11px] text-[#666666]">
                                        {[item.color, item.size]
                                          .filter(Boolean)
                                          .join(" / ")}
                                      </span>
                                    )}
                                    <p className="mt-1.5 text-[12px] text-[#666666]">
                                      <strong className="font-semibold text-[#222222]">
                                        {formatPrice(item.price)}
                                      </strong>{" "}
                                      × {item.quantity}
                                    </p>
                                  </div>
                                </li>
                              ))}
                            </ul>

                            {/* Kolumn 2: Totalt */}
                            <div className="text-center border-l border-[#f2f2f2] pl-3">
                              <p className="text-[15px] font-bold text-[#222222]">
                                {formatPrice(delivery.order.total)}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#767676]">
                                {totalQty}{" "}
                                {totalQty === 1 ? t.itemSingular : t.itemPlural}
                              </p>
                              {delivery.order.payment_method && (
                                <p className="mt-1 text-[10.5px] text-[#959595]">
                                  {PAYMENT_LABELS[
                                    delivery.order.payment_method
                                  ] ?? delivery.order.payment_method}
                                </p>
                              )}
                            </div>

                            {/* Kolumn 3: Status + Orderdetaljer */}
                            <div className="flex flex-col items-center text-center border-l border-[#f2f2f2] pl-3">
                              <span
                                className={`inline-block px-2 py-0.5 text-[11px] font-bold ${style.bg} ${style.text}`}
                              >
                                {statusTitle}
                              </span>
                              <button
                                type="button"
                                onClick={() => setDetailDeliveryId(delivery.id)}
                                className="mt-2 text-[12px] text-[#666666] hover:text-[#000000] hover:underline cursor-pointer"
                              >
                                {t.orderDetails}
                              </button>
                            </div>

                            {/* Kolumn 4: Åtgärdsknappar */}
                            <div className="flex flex-col items-end gap-2 border-l border-[#f2f2f2] pl-3">
                              {delivery.status !== "CANCELLED" && (
                                <button
                                  type="button"
                                  onClick={() => openTracking(delivery.id)}
                                  className="w-full h-[34px] bg-[#222222] px-3 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#000000] transition-colors cursor-pointer"
                                >
                                  {t.trackPackage}
                                </button>
                              )}
                              {firstSlug && (
                                <Link
                                  href={`/products/${firstSlug}`}
                                  className="w-full inline-flex h-[32px] items-center justify-center border border-[#222222] bg-white px-3 text-[12px] font-semibold text-[#222222] hover:bg-[#f6f6f6] transition-colors"
                                >
                                  {t.buyAgain}
                                </Link>
                              )}
                              {(delivery.status === "ORDER_RECEIVED" ||
                                delivery.status === "PAYMENT_CONFIRMED" ||
                                delivery.status === "PROCESSING") && (
                                <Link
                                  href="/contact"
                                  className="text-[11.5px] text-[#767676] hover:text-[#222222] underline underline-offset-2"
                                >
                                  {t.cancelOrSupport}
                                </Link>
                              )}
                            </div>
                          </div>

                          {/* MOBIL: Oförändrad kompakt SHEIN-orderkortslayout */}
                          <div className="lg:hidden">
                            <ul className="divide-y divide-[#f5f5f5] px-4">
                              {delivery.items.map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-start gap-3 py-3.5"
                                >
                                  <Link
                                    href={
                                      item.product_slug
                                        ? `/products/${item.product_slug}`
                                        : "#"
                                    }
                                    className="relative h-[84px] w-[64px] shrink-0 overflow-hidden bg-[#f5f5f5]"
                                  >
                                    {item.image ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={item.image}
                                        alt={item.name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <span className="flex h-full w-full items-center justify-center">
                                        <Package className="h-5 w-5 text-[#cccccc]" />
                                      </span>
                                    )}
                                  </Link>

                                  <div className="min-w-0 flex-1">
                                    <Link
                                      href={
                                        item.product_slug
                                          ? `/products/${item.product_slug}`
                                          : "#"
                                      }
                                      className="line-clamp-2 text-[13px] text-[#222222] hover:underline"
                                    >
                                      {item.name}
                                    </Link>
                                    {(item.color || item.size) && (
                                      <span className="mt-1 inline-block rounded-[2px] bg-[#f5f5f5] px-2 py-0.5 text-[11px] text-[#666666]">
                                        {[item.color, item.size]
                                          .filter(Boolean)
                                          .join(" / ")}
                                      </span>
                                    )}
                                  </div>

                                  <div className="shrink-0 text-right">
                                    <p className="text-[13px] font-bold text-[#222222]">
                                      {formatPrice(item.price)}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-[#767676]">
                                      ×{item.quantity}
                                    </p>
                                  </div>
                                </li>
                              ))}
                            </ul>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f0f0] px-4 py-3">
                              <div className="text-[12px] text-[#666666]">
                                <span>
                                  {totalQty}{" "}
                                  {totalQty === 1
                                    ? t.itemSingular
                                    : t.itemPlural}{" "}
                                  ·{" "}
                                </span>
                                <span>{t.total}: </span>
                                <strong className="text-[14px] font-bold text-[#222222]">
                                  {formatPrice(delivery.order.total)}
                                </strong>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetailDeliveryId(delivery.id)
                                  }
                                  className="h-[34px] rounded-full border border-[#cccccc] bg-white px-4 text-[12px] font-semibold text-[#222222] hover:border-[#000000] transition-colors cursor-pointer"
                                >
                                  {t.orderDetails}
                                </button>

                                {delivery.status !== "CANCELLED" && (
                                  <button
                                    type="button"
                                    onClick={() => openTracking(delivery.id)}
                                    className="h-[34px] rounded-full bg-[#222222] px-4 text-[12px] font-bold text-white hover:bg-[#000000] transition-colors cursor-pointer"
                                  >
                                    {t.trackPackage}
                                  </button>
                                )}

                                {firstSlug && (
                                  <Link
                                    href={`/products/${firstSlug}`}
                                    className="inline-flex h-[34px] rounded-full items-center border border-[#cccccc] bg-white px-4 text-[12px] font-semibold text-[#222222] hover:border-[#000000] transition-colors"
                                  >
                                    {t.buyAgain}
                                  </Link>
                                )}

                                {(delivery.status === "ORDER_RECEIVED" ||
                                  delivery.status === "PAYMENT_CONFIRMED" ||
                                  delivery.status === "PROCESSING") && (
                                  <Link
                                    href="/contact"
                                    className="inline-flex h-[34px] items-center px-2 text-[12px] text-[#666666] hover:text-[#000000] underline underline-offset-2"
                                  >
                                    {t.cancelOrSupport}
                                  </Link>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          SHEIN FILTER-DRAWER (Tidsperiod — Desktop & Mobil)
          ═══════════════════════════════════════════════════════════════ */}
      {filterDrawerOpen && (
        <div
          className="fixed inset-0 z-[70] flex justify-end bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label={t.filter}
          onClick={() => setFilterDrawerOpen(false)}
        >
          <div
            className="flex h-full w-[86%] max-w-[360px] flex-col bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ebebeb] px-5 py-4">
              <h2 className="text-[16px] font-bold text-[#222222]">
                {t.filter}
              </h2>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                aria-label={t.close}
                className="text-[#222222] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <h3 className="mb-3 text-[13px] font-bold text-[#222222]">
                {t.orderTime}
              </h3>
              <div className="space-y-2">
                {TIME_RANGES.map((option) => {
                  const active = timeRange === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setTimeRange(option.key)}
                      className={`flex w-full items-center justify-between border px-3.5 py-2.5 text-[13px] transition-colors cursor-pointer ${
                        active
                          ? "border-[#000000] bg-[#fafafa] font-bold text-[#000000]"
                          : "border-[#e5e5e5] bg-white text-[#444444] hover:border-[#999999]"
                      }`}
                    >
                      <span>{t[option.labelKey]}</span>
                      {active && <Check className="h-4 w-4 text-[#000000]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#ebebeb] p-4">
              <button
                type="button"
                onClick={() => setTimeRange("all")}
                className="h-[42px] border border-[#222222] bg-white text-[13px] font-bold text-[#222222] hover:bg-[#f6f6f6] cursor-pointer"
              >
                {t.clear}
              </button>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                className="h-[42px] bg-[#222222] text-[13px] font-bold text-white hover:bg-black cursor-pointer"
              >
                {t.done}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SHEIN ORDERDETALJER-MODAL
          ═══════════════════════════════════════════════════════════════ */}
      {activeDetailDelivery && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.orderDetails}
          onClick={() => setDetailDeliveryId(null)}
        >
          <div
            className="relative max-h-[88vh] w-full max-w-[540px] overflow-y-auto bg-white p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDetailDeliveryId(null)}
              aria-label={t.close}
              className="absolute top-4 right-4 text-[#666666] hover:text-[#000000] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-[18px] font-bold text-[#222222]">
              {t.orderDetails}
            </h3>
            <p className="mt-0.5 text-[12px] text-[#767676]">
              {t.orderNumber}:{" "}
              {activeDetailDelivery.order.order_number?.trim() ||
                t.orderNumberPending}{" "}
              · {formatDate(activeDetailDelivery.order.created_at, language)}
            </p>

            {/* Leverans- & betalningsinfo */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#fafafa] p-3.5 text-[12px]">
              <div>
                <p className="font-bold text-[#222222] mb-1">
                  {t.shippingAddress}
                </p>
                {activeDetailDelivery.order.customer_name && (
                  <p className="text-[#444444]">
                    {activeDetailDelivery.order.customer_name}
                  </p>
                )}
                {activeDetailDelivery.order.shipping_street && (
                  <p className="text-[#666666]">
                    {activeDetailDelivery.order.shipping_street}
                  </p>
                )}
                {(activeDetailDelivery.order.shipping_zip ||
                  activeDetailDelivery.order.shipping_city) && (
                  <p className="text-[#666666]">
                    {[
                      activeDetailDelivery.order.shipping_zip,
                      activeDetailDelivery.order.shipping_city,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  </p>
                )}
                {activeDetailDelivery.order.shipping_country && (
                  <p className="text-[#666666]">
                    {activeDetailDelivery.order.shipping_country}
                  </p>
                )}
              </div>
              <div>
                <p className="font-bold text-[#222222] mb-1">
                  {t.paymentAndDelivery}
                </p>
                <p className="text-[#666666]">
                  {t.status}:{" "}
                  <strong className="text-[#222222]">
                    {currentStepTitle(activeDetailDelivery, t)}
                  </strong>
                </p>
                {activeDetailDelivery.order.payment_method && (
                  <p className="text-[#666666]">
                    {t.paymentMethod}:{" "}
                    {PAYMENT_LABELS[activeDetailDelivery.order.payment_method] ??
                      activeDetailDelivery.order.payment_method}
                  </p>
                )}
                {activeDetailDelivery.carrier && (
                  <p className="text-[#666666]">
                    {t.carrier}: {activeDetailDelivery.carrier}
                  </p>
                )}
                <p className="text-[#666666]">
                  {t.trackingNumber}:{" "}
                  <strong className="text-[#222222]">
                    {activeDetailDelivery.tracking_number?.trim() ||
                      t.trackingPending}
                  </strong>
                </p>
              </div>
            </div>

            {/* Produkter */}
            <ul className="mt-4 divide-y divide-[#f0f0f0] border-t border-[#f0f0f0]">
              {activeDetailDelivery.items.map((item) => (
                <li key={item.id} className="flex gap-3 py-3 text-[12px]">
                  <div className="h-[64px] w-[48px] shrink-0 overflow-hidden bg-[#f5f5f5]">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center">
                        <Package className="h-4 w-4 text-[#cccccc]" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#222222]">{item.name}</p>
                    {(item.color || item.size) && (
                      <p className="text-[11px] text-[#767676]">
                        {[item.color, item.size].filter(Boolean).join(" / ")}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-[#222222]">
                      {formatPrice(item.price)}
                    </p>
                    <p className="text-[11px] text-[#767676]">
                      ×{item.quantity}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            {/* Prissammanställning */}
            <div className="mt-3 space-y-1.5 border-t border-[#e5e5e5] pt-3 text-[13px]">
              <div className="flex justify-between text-[#666666]">
                <span>{t.subtotal}</span>
                <span className="text-[#222222]">
                  {formatPrice(activeDetailDelivery.order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#666666]">
                <span>{t.shipping}</span>
                <span className="text-[#222222]">
                  {activeDetailDelivery.order.shipping === 0
                    ? t.free
                    : formatPrice(activeDetailDelivery.order.shipping)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#f0f0f0] text-[15px] font-bold text-[#222222]">
                <span>{t.total}</span>
                <span className="text-[#fa6338]">
                  {formatPrice(activeDetailDelivery.order.total)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              {activeDetailDelivery.status !== "CANCELLED" && (
                <button
                  type="button"
                  onClick={() => {
                    const id = activeDetailDelivery.id;
                    setDetailDeliveryId(null);
                    openTracking(id);
                  }}
                  className="h-9 bg-[#000000] px-5 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] cursor-pointer"
                >
                  {t.trackPackage}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailDeliveryId(null)}
                className="h-9 border border-[#222222] px-5 text-[12px] font-bold uppercase text-[#222222] hover:bg-[#f6f6f6] cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
