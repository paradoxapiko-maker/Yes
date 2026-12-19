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
  Headphones,
  Heart,
  LogOut,
  MapPin,
  Package,
  Search,
  SlidersHorizontal,
  Truck,
  User,
  X,
} from "lucide-react";
import type { DeliveryStatus, DeliveryWithDetails } from "@/types";

type OrderTabKey =
  | "all"
  | "unpaid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

type TimeRangeKey = "all" | "30d" | "3m" | "6m" | "year";
type ViewMode = "orders" | "packages" | "tracking";

const ORDER_TABS: Array<{ key: OrderTabKey; label: string }> = [
  { key: "all", label: "Alla beställningar" },
  { key: "unpaid", label: "Obetalda" },
  { key: "processing", label: "Behandling" },
  { key: "shipped", label: "Har skickats" },
  { key: "delivered", label: "Levererade" },
  { key: "cancelled", label: "Avbrutna" },
];

const TIME_RANGES: Array<{ key: TimeRangeKey; label: string; days?: number }> = [
  { key: "all", label: "Alla datum" },
  { key: "30d", label: "Senaste 30 dagarna", days: 30 },
  { key: "3m", label: "Senaste 3 månaderna", days: 90 },
  { key: "6m", label: "Senaste 6 månaderna", days: 180 },
  { key: "year", label: "I år" },
];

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
  card: "Kortbetalning (Stripe)",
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

function formatDate(value: string | null): string {
  const date = parseDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatShortDate(value: string | null): string {
  const date = parseDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatPrice(value: number): string {
  return `${value.toLocaleString("sv-SE")} kr`;
}

function currentStepTitle(delivery: DeliveryWithDetails): string {
  const current = delivery.timeline.find((step) => step.current);
  return (
    current?.title ??
    delivery.timeline[delivery.timeline.length - 1]?.title ??
    "Behandlas"
  );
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
     DEDIKERAD LOGISTIK- & SPÅRNINGSVY (SHEIN-stil, steg för steg)
     ═══════════════════════════════════════════════════════════════════ */
  if (viewMode === "tracking" && activeTrackingDelivery) {
    const d = activeTrackingDelivery;
    const statusTitle = currentStepTitle(d);
    const style = STATUS_STYLE[d.status] ?? STATUS_STYLE.PROCESSING;
    const latestDoneStep = [...d.timeline].reverse().find((s) => s.done);
    const shippingAddressParts = [
      d.order.shipping_street,
      [d.order.shipping_zip, d.order.shipping_city].filter(Boolean).join(" "),
      d.order.shipping_country,
    ].filter(Boolean);

    return (
      <div className="min-h-screen bg-[#f4f4f4] pb-16">
        <div className="mx-auto max-w-[1100px] px-3 sm:px-6 pt-4">
          {/* Toppnavigering tillbaka */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setViewMode("orders")}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#222222] hover:text-[#000000] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              <span>Tillbaka till Mina beställningar</span>
            </button>
            {lastUpdated && (
              <span className="text-[11px] text-[#767676]">
                Uppdaterad{" "}
                {lastUpdated.toLocaleTimeString("sv-SE", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>

          {/* 1. Paketstatus & horisontell stegmätare */}
          <section className="bg-white border border-[#e5e5e5] p-5 sm:p-6 mb-3">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#f0f0f0]">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`inline-block px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${style.bg} ${style.text}`}
                  >
                    {statusTitle}
                  </span>
                  <span className="text-[12px] text-[#767676]">
                    Leverans {d.delivery_number}
                  </span>
                </div>
                <h1 className="mt-2 text-[18px] sm:text-[22px] font-bold text-[#222222]">
                  Logistik &amp; Paketspårning
                </h1>
                {(d.estimated_delivery || d.order.estimated_delivery) && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#007d49]">
                    <Clock className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span>
                      Beräknad leverans:{" "}
                      {d.estimated_delivery || d.order.estimated_delivery}
                    </span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDetailDeliveryId(d.id)}
                className="h-9 border border-[#cccccc] px-4 text-[12px] font-semibold text-[#222222] hover:border-[#000000] transition-colors cursor-pointer"
              >
                Visa orderdetaljer
              </button>
            </div>

            {/* Horisontell framstegsindikator (dator & surfplatta) */}
            {d.status !== "CANCELLED" && d.timeline.length > 0 && (
              <div className="mt-5 overflow-x-auto pb-1">
                <div className="flex min-w-[460px] items-start justify-between">
                  {d.timeline.map((step, idx) => {
                    const isLast = idx === d.timeline.length - 1;
                    return (
                      <div
                        key={step.key}
                        className="relative flex flex-1 flex-col items-center text-center px-1"
                      >
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-1/2 top-[11px] h-[2px] w-full ${
                              step.done ? "bg-[#000000]" : "bg-[#e5e5e5]"
                            }`}
                          />
                        )}
                        <span
                          className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                            step.current
                              ? "border-[#007d49] bg-[#007d49] text-white"
                              : step.done
                                ? "border-[#000000] bg-[#000000] text-white"
                                : "border-[#dcdcdc] bg-white text-transparent"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                        <span
                          className={`mt-2 text-[11px] leading-tight ${
                            step.current
                              ? "font-bold text-[#007d49]"
                              : step.done
                                ? "font-semibold text-[#222222]"
                                : "text-[#959595]"
                          }`}
                        >
                          {step.title}
                        </span>
                        {step.date && step.done && (
                          <span className="mt-0.5 text-[10px] text-[#767676]">
                            {formatShortDate(step.date)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Transportör & Spårningsnummer */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#fafafa] border border-[#f0f0f0] p-4 text-[12px]">
              <div>
                <p className="text-[#767676]">Transportör</p>
                <p className="mt-0.5 font-bold text-[#222222] flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#222222]" />
                  <span>{d.carrier || "Standardfrakt"}</span>
                </p>
              </div>
              <div>
                <p className="text-[#767676]">Spårningsnummer</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="font-bold text-[#222222] break-all">
                    {d.tracking_number?.trim() || "Ditt spårningsnummer ges strax."}
                  </span>
                  {d.tracking_number?.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(d.tracking_number!.trim(), `track-${d.id}`)
                      }
                      aria-label="Kopiera spårningsnummer"
                      className="text-[#666666] hover:text-[#000000] cursor-pointer"
                    >
                      {copiedKey === `track-${d.id}` ? (
                        <Check className="h-3.5 w-3.5 text-[#007d49]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
              <div className="sm:text-right flex sm:justify-end items-center">
                {d.tracking_url ? (
                  <a
                    href={d.tracking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 bg-[#000000] px-3.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] transition-colors"
                  >
                    <span>Spåra hos transportör</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-[11px] text-[#767676]">
                    Ordernr:{" "}
                    <strong className="text-[#222222]">
                      {d.order.order_number?.trim() || "Ditt ordernummer ges strax."}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* 2. Tvåkolumnslogistik: Detaljerad tidslinje (vänster) + Leveransinfo & Produkter (höger) */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-3 items-start">
            {/* Vertikal tidslinje steg för steg */}
            <section className="bg-white border border-[#e5e5e5] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#f0f0f0] pb-3">
                <h2 className="text-[15px] font-bold text-[#222222]">
                  Leveransförlopp
                </h2>
                {latestDoneStep?.location && (
                  <span className="inline-flex items-center gap-1 text-[12px] text-[#007d49] font-medium">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{latestDoneStep.location}</span>
                  </span>
                )}
              </div>

              {d.status === "CANCELLED" ? (
                <div className="bg-[#fff5f5] border border-[#fa6338]/30 p-4 text-[13px] text-[#c73348]">
                  Denna beställning har avbrutits och skickas inte vidare.
                </div>
              ) : (
                <ol className="relative">
                  {[...d.timeline].reverse().map((step, index, arr) => {
                    const isLast = index === arr.length - 1;
                    return (
                      <li
                        key={step.key}
                        className="relative flex gap-3.5 pb-6 last:pb-0"
                      >
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[9px] top-5 bottom-0 w-[2px] ${
                              step.done ? "bg-[#222222]" : "bg-[#e5e5e5]"
                            }`}
                          />
                        )}
                        <span
                          className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            step.current
                              ? "border-[#007d49] bg-[#007d49] text-white"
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
                              className={`text-[14px] ${
                                step.current
                                  ? "font-bold text-[#007d49]"
                                  : step.done
                                    ? "font-semibold text-[#222222]"
                                    : "font-normal text-[#959595]"
                              }`}
                            >
                              {step.title}
                              {step.current && (
                                <span className="ml-2 inline-block h-2 w-2 rounded-full bg-[#007d49] animate-pulse align-middle" />
                              )}
                            </p>
                            {step.date && (
                              <span className="text-[11px] text-[#767676]">
                                {formatDate(step.date)}
                              </span>
                            )}
                          </div>
                          {step.description && (
                            <p
                              className={`mt-0.5 text-[12px] leading-relaxed ${
                                step.done ? "text-[#666666]" : "text-[#aaaaaa]"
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

            {/* Högerkolumn: Leveransadress + Produkter i paketet */}
            <aside className="space-y-3">
              {shippingAddressParts.length > 0 && (
                <section className="bg-white border border-[#e5e5e5] p-5">
                  <h2 className="mb-2.5 flex items-center gap-1.5 text-[14px] font-bold text-[#222222]">
                    <MapPin className="h-4 w-4 text-[#222222]" strokeWidth={1.75} />
                    <span>Leveransadress</span>
                  </h2>
                  <div className="space-y-0.5 text-[12px] text-[#666666]">
                    {d.order.customer_name && (
                      <p className="font-semibold text-[#222222]">
                        {d.order.customer_name}
                      </p>
                    )}
                    {shippingAddressParts.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                    {d.order.customer_phone && (
                      <p className="pt-1">{d.order.customer_phone}</p>
                    )}
                  </div>
                </section>
              )}

              <section className="bg-white border border-[#e5e5e5] p-5">
                <h2 className="mb-3 text-[14px] font-bold text-[#222222]">
                  Innehåll i paketet ({d.items.length})
                </h2>
                <ul className="divide-y divide-[#f0f0f0]">
                  {d.items.map((item) => (
                    <li key={item.id} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                      <Link
                        href={
                          item.product_slug ? `/products/${item.product_slug}` : "#"
                        }
                        className="relative h-[68px] w-[52px] shrink-0 overflow-hidden bg-[#f5f5f5]"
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
                          className="line-clamp-2 text-[12px] text-[#222222] hover:underline"
                        >
                          {item.name}
                        </Link>
                        {(item.color || item.size) && (
                          <p className="mt-0.5 text-[11px] text-[#767676]">
                            {[item.color, item.size].filter(Boolean).join(" / ")}
                          </p>
                        )}
                        <div className="mt-1 flex items-baseline justify-between text-[12px]">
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
        aria-label="Brödsmula"
        className="hidden lg:flex items-center gap-2 text-[12px] text-[#767676] mb-5"
      >
        <Link href="/" className="hover:text-[#222222] transition-colors">
          Hem
        </Link>
        <span>/</span>
        <Link href="/konto" className="hover:text-[#222222] transition-colors">
          Egen sida
        </Link>
        <span>/</span>
        <span className="text-[#222222]">
          {viewMode === "packages" ? "Mina paket" : "Mina beställningar"}
        </span>
      </nav>

      {/* Mobil topprad (SHEIN m.shein.se/user/orders/list) */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#f0f0f0] px-2.5 py-2">
        <div className="flex items-center gap-2">
          <Link
            href="/konto"
            aria-label="Tillbaka till Egen sida"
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
              placeholder="Artikelnamn / Ordernummer"
              className="flex-1 min-w-0 bg-transparent text-[12px] text-[#222222] placeholder-[#767676] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Rensa sökning"
                className="flex h-4 w-4 items-center justify-center rounded-full bg-[#959595] text-white"
              >
                <X className="h-2.5 w-2.5" strokeWidth={2.75} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFilterDrawerOpen(true)}
            aria-label="Filter"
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
            aria-label="Mina paket"
            className={`flex h-8 px-2 shrink-0 items-center gap-1 rounded-[4px] border text-[11px] font-semibold ${
              viewMode === "packages"
                ? "border-[#000000] bg-[#000000] text-white"
                : "border-[#e5e5e5] bg-white text-[#222222]"
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>Paket</span>
          </button>
        </div>
      </div>

      {/* Desktop 2-kolumnslayout: Vänster Egen sida + Höger Mina Beställningar */}
      <div className="flex items-start gap-8">
        {/* Vänster kontomeny (desktop — SHEIN 220px) */}
        <aside className="hidden lg:block w-[220px] shrink-0 pt-1">
          <h2 className="text-[18px] font-bold text-[#222222] mb-5">
            Egen sida
          </h2>
          <div className="space-y-5 text-[13px]">
            <div>
              <p className="mb-2.5 text-[14px] font-bold text-[#222222]">
                Mitt Konto
              </p>
              <ul className="space-y-2 text-[#666666]">
                <li>
                  <Link
                    href="/konto"
                    className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                  >
                    <User className="h-4 w-4" strokeWidth={1.6} />
                    <span>Översikt</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/account"
                    className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                  >
                    <User className="h-4 w-4" strokeWidth={1.6} />
                    <span>Min Profil</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/wishlist"
                    className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                  >
                    <Heart className="h-4 w-4" strokeWidth={1.6} />
                    <span>Önskelista</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div className="border-t border-[#f0f0f0] pt-4">
              <p className="mb-2.5 text-[14px] font-bold text-[#222222]">
                Mina Beställningar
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
                        <span>{tab.label}</span>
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
                    <span>Mina paket &amp; Logistik</span>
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
                <Headphones className="h-4 w-4" strokeWidth={1.6} />
                <span>Kundservice</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 text-[#666666] hover:text-[#000000] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.6} />
                <span>Logga ut</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Höger huvudpanel */}
        <div className="min-w-0 flex-1">
          {/* Desktop rubrik + SHEIN "Paket >"-knapp */}
          <div className="hidden lg:flex items-center justify-between gap-4 pb-5">
            <h1 className="text-[22px] font-bold uppercase tracking-wide text-[#000000]">
              {viewMode === "packages"
                ? `Mina paket (${filteredPackages.length})`
                : "Mina beställningar"}
            </h1>
            <button
              type="button"
              onClick={() =>
                setViewMode((v) => (v === "packages" ? "orders" : "packages"))
              }
              className="inline-flex h-[44px] items-center gap-2.5 border border-[#e5e5e5] bg-white px-4 text-[13px] font-bold text-[#222222] hover:border-[#000000] transition-colors cursor-pointer"
            >
              <Package className="h-5 w-5 text-[#c48b55]" strokeWidth={1.8} />
              <span>
                {viewMode === "packages"
                  ? "Visa alla beställningar"
                  : `Paket (${deliveries.filter((d) => d.status !== "CANCELLED").length})`}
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
                    { key: "all", label: "Alla paket" },
                    { key: "processing", label: "Att skickas" },
                    { key: "shipped", label: "På väg" },
                    { key: "delivered", label: "Levererade" },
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
                      {pill.label}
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
                    Inga paket med denna status just nu.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredPackages.map((d) => {
                    const statusTitle = currentStepTitle(d);
                    const style =
                      STATUS_STYLE[d.status] ?? STATUS_STYLE.PROCESSING;
                    const latestStep = [...d.timeline]
                      .reverse()
                      .find((s) => s.done);

                    return (
                      <article
                        key={d.id}
                        className="border border-[#e5e5e5] bg-white p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#f0f0f0]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-bold ${style.bg} ${style.text}`}
                            >
                              {statusTitle}
                            </span>
                            <span className="text-[12px] font-semibold text-[#222222]">
                              {d.carrier || "Standardfrakt"}
                            </span>
                            <span className="text-[12px] text-[#767676]">
                              · {d.tracking_number?.trim() || "Ditt spårningsnummer ges strax."}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openTracking(d.id)}
                            className="inline-flex items-center gap-1 text-[12px] font-bold text-[#222222] hover:text-[#fa6338] cursor-pointer"
                          >
                            <span>Följ leverans</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {latestStep && (
                          <div className="mt-3 flex items-start gap-2.5 bg-[#fafafa] px-3 py-2.5 text-[12px]">
                            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#007d49]" />
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-[#222222]">
                                {latestStep.title}
                                {latestStep.location
                                  ? ` · ${latestStep.location}`
                                  : ""}
                              </p>
                              {latestStep.description && (
                                <p className="text-[#666666] mt-0.5">
                                  {latestStep.description}
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="flex gap-2 overflow-x-auto">
                            {d.items.slice(0, 5).map((item) => (
                              <div
                                key={item.id}
                                className="relative h-[60px] w-[46px] shrink-0 overflow-hidden bg-[#f5f5f5]"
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
                            className="h-[34px] shrink-0 bg-[#000000] px-4 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] cursor-pointer"
                          >
                            Spåra paket
                          </button>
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
                  aria-label="Beställningsstatus"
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
                        <span>{tab.label}</span>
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
                      placeholder="Artikelnamn / Ordernummer"
                      className="min-w-0 flex-1 bg-transparent text-[12px] text-[#222222] placeholder-[#959595] outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Rensa sökning"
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
                    <span>Filter</span>
                  </button>
                </div>
              </div>

              {/* Aktivt tidsfilter-piller */}
              {timeRange !== "all" && (
                <div className="mt-3 px-3 sm:px-0 flex items-center gap-2 text-[12px]">
                  <span className="inline-flex items-center gap-1.5 bg-[#f5f5f5] px-2.5 py-1 text-[#222222]">
                    <span>
                      Period:{" "}
                      {TIME_RANGES.find((r) => r.key === timeRange)?.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimeRange("all")}
                      aria-label="Ta bort tidsfilter"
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
                      <Package
                        className="h-7 w-7 text-[#bbbbbb]"
                        strokeWidth={1.4}
                      />
                    </div>
                    <p className="text-[14px] font-semibold text-[#222222]">
                      {deliveries.length === 0
                        ? "Det är tomt här :-("
                        : "Inga beställningar matchar ditt filter"}
                    </p>
                    <p className="mt-1 text-[12px] text-[#767676]">
                      {deliveries.length === 0
                        ? "När du har lagt en beställning visas den här med full leveransspårning."
                        : "Prova en annan statusflik eller rensa sökfiltret."}
                    </p>
                    {deliveries.length === 0 ? (
                      <Link
                        href="/products"
                        className="mt-5 inline-flex h-[40px] items-center justify-center bg-[#000000] px-7 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] transition-colors"
                      >
                        Börja shoppa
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
                        Visa alla beställningar
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {filteredDeliveries.map((delivery) => {
                      const statusTitle = currentStepTitle(delivery);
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
                          className="border border-[#e5e5e5] bg-white"
                        >
                          {/* Orderhuvud: Datum, Ordernummer (+ kopiera), Status */}
                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-[#f0f0f0] bg-[#fafafa] px-4 py-3 text-[12px]">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#666666]">
                              <span>
                                {formatShortDate(delivery.order.created_at)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <span>Ordernr:</span>
                                <strong className="font-semibold text-[#222222]">
                                  {delivery.order.order_number?.trim() ||
                                    "Ditt ordernummer ges strax."}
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
                                    aria-label="Kopiera ordernummer"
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
                              <span className="hidden sm:inline text-[#959595]">
                                Leverans: {delivery.delivery_number}
                              </span>
                            </div>

                            <span
                              className={`px-2 py-0.5 text-[11px] font-bold ${style.bg} ${style.text}`}
                            >
                              {statusTitle}
                            </span>
                          </div>

                          {/* Klickbar logistikremsa (visar aktuellt leveranssteg) */}
                          {latestDoneStep && delivery.status !== "CANCELLED" && (
                            <button
                              type="button"
                              onClick={() => openTracking(delivery.id)}
                              className="flex w-full items-center justify-between gap-3 border-b border-[#f0f0f0] bg-[#f4f9fd] px-4 py-2.5 text-left hover:bg-[#eaf4fc] transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0 text-[12px]">
                                <Truck
                                  className="h-4 w-4 shrink-0 text-[#007d49]"
                                  strokeWidth={1.8}
                                />
                                <span className="truncate font-medium text-[#222222]">
                                  {latestDoneStep.title}
                                  {latestDoneStep.location
                                    ? ` · ${latestDoneStep.location}`
                                    : ""}
                                </span>
                                {latestDoneStep.date && (
                                  <span className="hidden sm:inline shrink-0 text-[11px] text-[#767676]">
                                    ({formatDate(latestDoneStep.date)})
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-[#2d68a8]">
                                <span>Spåra</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          )}

                          {/* Produkter i beställningen */}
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

                          {/* Orderfot: Totalbelopp + Åtgärdsknappar */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f0f0] px-4 py-3">
                            <div className="text-[12px] text-[#666666]">
                              <span>
                                {totalQty} {totalQty === 1 ? "vara" : "varor"} ·{" "}
                              </span>
                              <span>Totalt: </span>
                              <strong className="text-[14px] font-bold text-[#222222]">
                                {formatPrice(delivery.order.total)}
                              </strong>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setDetailDeliveryId(delivery.id)}
                                className="h-[34px] border border-[#cccccc] bg-white px-3.5 text-[12px] font-semibold text-[#222222] hover:border-[#000000] transition-colors cursor-pointer"
                              >
                                Orderdetaljer
                              </button>

                              {delivery.status !== "CANCELLED" && (
                                <button
                                  type="button"
                                  onClick={() => openTracking(delivery.id)}
                                  className="h-[34px] bg-[#000000] px-3.5 text-[12px] font-bold text-white hover:bg-[#333333] transition-colors cursor-pointer"
                                >
                                  Spåra paket
                                </button>
                              )}

                              {firstSlug && (
                                <Link
                                  href={`/products/${firstSlug}`}
                                  className="inline-flex h-[34px] items-center border border-[#cccccc] bg-white px-3.5 text-[12px] font-semibold text-[#222222] hover:border-[#000000] transition-colors"
                                >
                                  Köp igen
                                </Link>
                              )}

                              {(delivery.status === "ORDER_RECEIVED" ||
                                delivery.status === "PAYMENT_CONFIRMED" ||
                                delivery.status === "PROCESSING") && (
                                <Link
                                  href="/contact"
                                  className="inline-flex h-[34px] items-center px-2 text-[12px] text-[#666666] hover:text-[#000000] underline underline-offset-2"
                                >
                                  Avbeställ / Support
                                </Link>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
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
          aria-label="Filtrera beställningar"
          onClick={() => setFilterDrawerOpen(false)}
        >
          <div
            className="flex h-full w-[86%] max-w-[360px] flex-col bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ebebeb] px-5 py-4">
              <h2 className="text-[16px] font-bold text-[#222222]">Filter</h2>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                aria-label="Stäng filter"
                className="text-[#222222] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <h3 className="mb-3 text-[13px] font-bold text-[#222222]">
                Beställningstid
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
                      <span>{option.label}</span>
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
                Rensa
              </button>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                className="h-[42px] bg-[#222222] text-[13px] font-bold text-white hover:bg-black cursor-pointer"
              >
                Klar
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
          aria-label="Orderdetaljer"
          onClick={() => setDetailDeliveryId(null)}
        >
          <div
            className="relative max-h-[88vh] w-full max-w-[540px] overflow-y-auto bg-white p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDetailDeliveryId(null)}
              aria-label="Stäng"
              className="absolute top-4 right-4 text-[#666666] hover:text-[#000000] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-[18px] font-bold text-[#222222]">
              Orderdetaljer
            </h3>
            <p className="mt-0.5 text-[12px] text-[#767676]">
              Ordernr:{" "}
              {activeDetailDelivery.order.order_number?.trim() ||
                "Ditt ordernummer ges strax."}{" "}
              · {formatDate(activeDetailDelivery.order.created_at)}
            </p>

            {/* Leverans- & betalningsinfo */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#fafafa] p-3.5 text-[12px]">
              <div>
                <p className="font-bold text-[#222222] mb-1">Leveransadress</p>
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
                  Betalning &amp; Leverans
                </p>
                <p className="text-[#666666]">
                  Status:{" "}
                  <strong className="text-[#222222]">
                    {currentStepTitle(activeDetailDelivery)}
                  </strong>
                </p>
                {activeDetailDelivery.order.payment_method && (
                  <p className="text-[#666666]">
                    Betalsätt:{" "}
                    {PAYMENT_LABELS[activeDetailDelivery.order.payment_method] ??
                      activeDetailDelivery.order.payment_method}
                  </p>
                )}
                {activeDetailDelivery.carrier && (
                  <p className="text-[#666666]">
                    Transportör: {activeDetailDelivery.carrier}
                  </p>
                )}
                <p className="text-[#666666]">
                  Spårningsnummer:{" "}
                  <strong className="text-[#222222]">
                    {activeDetailDelivery.tracking_number?.trim() ||
                      "Ditt spårningsnummer ges strax."}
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
                <span>Delsumma</span>
                <span className="text-[#222222]">
                  {formatPrice(activeDetailDelivery.order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#666666]">
                <span>Frakt</span>
                <span className="text-[#222222]">
                  {activeDetailDelivery.order.shipping === 0
                    ? "Gratis"
                    : formatPrice(activeDetailDelivery.order.shipping)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#f0f0f0] text-[15px] font-bold text-[#222222]">
                <span>Totalt</span>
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
                  Spåra paket
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailDeliveryId(null)}
                className="h-9 border border-[#222222] px-5 text-[12px] font-bold uppercase text-[#222222] hover:bg-[#f6f6f6] cursor-pointer"
              >
                Stäng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
