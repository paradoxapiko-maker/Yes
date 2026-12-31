"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Headphones,
  HelpCircle,
  Package,
  RefreshCw,
  RotateCcw,
  Send,
  ShoppingBag,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Truck,
  X,
} from "lucide-react";
import { useLocale } from "@/store/localeStore";
import { getAiSupportCopy } from "@/lib/aiSupportEngine";
import type {
  AiConversationContext,
  AiSupportOrderCard,
  AiSupportProductCard,
  AiSupportResponse,
} from "@/lib/aiSupportServer";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  links?: Array<{ label: string; href: string }>;
  orders?: AiSupportOrderCard[];
  products?: AiSupportProductCard[];
  feedback?: "up" | "down" | null;
  timestamp: string;
}

const SESSION_STORAGE_KEY = "noweste_ai_support_session_v1";

/**
 * Iconic SHEIN.com AI Customer Service Bot Avatar (headset + rounded assistant face)
 */
export function SheinAiBotIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Headset headband */}
      <path
        d="M5.5 14V12.5C5.5 7.80558 9.30558 4 14 4C18.6944 4 22.5 7.80558 22.5 12.5V14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Left & right earcups */}
      <rect
        x="3.2"
        y="12.2"
        width="3.2"
        height="6.4"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <rect
        x="21.6"
        y="12.2"
        width="3.2"
        height="6.4"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      {/* Assistant face screen */}
      <rect
        x="7.6"
        y="9.2"
        width="12.8"
        height="11.2"
        rx="4"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      {/* Friendly AI eyes */}
      <circle cx="11.6" cy="14.1" r="1.2" fill="currentColor" />
      <circle cx="16.4" cy="14.1" r="1.2" fill="currentColor" />
      {/* Subtle smile */}
      <path
        d="M11.8 17.2C12.45 17.85 13.2 18.15 14 18.15C14.8 18.15 15.55 17.85 16.2 17.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Microphone boom */}
      <path
        d="M22.8 18.6C22.2 21.3 19.6 23.2 16.2 23.4H14.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="14.2" cy="23.4" r="1.2" fill="currentColor" />
    </svg>
  );
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/**
 * Renderar fetstil (**text**) säkert utan dangerouslySetInnerHTML.
 */
function FormattedChatText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p className="whitespace-pre-line">
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={idx} className="font-bold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </p>
  );
}

/**
 * SHEIN.com floating bottom-right utility rail:
 * 1. Live-DB AI Customer Service trigger button + full interactive 24/7 chat window
 * 2. Back-to-Top (↑) button aligned directly beneath it (appears on scroll)
 */
export default function SheinAiSupportWidget() {
  const pathname = usePathname();
  const { language, currency, formatPrice } = useLocale();
  const copy = useMemo(() => getAiSupportCopy(language), [language]);

  const [open, setOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatContext, setChatContext] = useState<AiConversationContext>({});
  const [dynamicChips, setDynamicChips] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hydratedRef = useRef(false);

  const isCartOrCheckout = pathname === "/cart" || pathname === "/checkout";

  // Hydrate persisted conversation lazily on first open (avoids SSR mismatch & unnecessary work)
  const hydrateSessionIfNeeded = useCallback(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        messages?: ChatMessage[];
        context?: AiConversationContext;
        chips?: string[];
      };
      if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
        setMessages(parsed.messages.slice(-24));
      }
      if (parsed.context && typeof parsed.context === "object") {
        setChatContext(parsed.context);
      }
      if (Array.isArray(parsed.chips)) {
        setDynamicChips(parsed.chips.slice(0, 4));
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  // Persist session conversation
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          messages: messages.slice(-24),
          context: chatContext,
          chips: dynamicChips.slice(0, 4),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [messages, chatContext, dynamicChips]);

  // Listen for scroll to toggle Back-to-Top button
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        setShowBackToTop(window.scrollY > 520);
        rafId = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Allow any button on the site to open the SHEIN AI Support chat via custom event
  useEffect(() => {
    const onOpenEvent = () => {
      hydrateSessionIfNeeded();
      setOpen(true);
    };
    window.addEventListener("nu75:open-ai-support", onOpenEvent);
    window.addEventListener("noweste:open-ai-support", onOpenEvent);
    return () => {
      window.removeEventListener("nu75:open-ai-support", onOpenEvent);
      window.removeEventListener("noweste:open-ai-support", onOpenEvent);
    };
  }, [hydrateSessionIfNeeded]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking, open]);

  // Close with Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const sendMessageToServer = useCallback(
    async (userText: string, currentHistory: ChatMessage[]) => {
      setThinking(true);
      try {
        const res = await fetch("/api/ai-support", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: userText,
            history: currentHistory.slice(-10).map((m) => ({
              role: m.role,
              text: m.text,
            })),
            context: chatContext,
            language,
            currency,
            currentPath: pathname,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data: AiSupportResponse = await res.json();
        setChatContext(data.context ?? {});
        if (Array.isArray(data.suggestedReplies) && data.suggestedReplies.length > 0) {
          setDynamicChips(data.suggestedReplies.slice(0, 4));
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "assistant",
            text: data.reply,
            links: data.links,
            orders: data.orders,
            products: data.products,
            feedback: null,
            timestamp: nowTime(),
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-err-${Date.now()}`,
            role: "assistant",
            text:
              language === "sv"
                ? "Ursäkta, jag fick ett tillfälligt anslutningsproblem. Försök gärna skicka din fråga igen eller kontakta oss direkt på support@noweste.com."
                : "Sorry, I ran into a temporary connection issue. Please try sending your question again or reach us at support@noweste.com.",
            links: [{ label: copy.humanAgent, href: "/contact" }],
            feedback: null,
            timestamp: nowTime(),
          },
        ]);
      } finally {
        setThinking(false);
      }
    },
    [chatContext, copy.humanAgent, currency, language, pathname]
  );

  const handleSendText = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned || thinking) return;

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        role: "user",
        text: cleaned,
        timestamp: nowTime(),
      };

      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInput("");
      void sendMessageToServer(cleaned, nextHistory);
    },
    [messages, sendMessageToServer, thinking]
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendText(input);
  };

  const handleFeedback = (msgId: string, value: "up" | "down") => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, feedback: value } : m))
    );
  };

  const handleReset = () => {
    setMessages([]);
    setChatContext({});
    setDynamicChips([]);
    setInput("");
    setThinking(false);
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    inputRef.current?.focus();
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeChips =
    dynamicChips.length > 0
      ? dynamicChips
      : copy.quickChips.map((c) => c.label);

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════
          SHEIN.com FLOATING RIGHT-EDGE UTILITY RAIL
          AI Customer Service icon + Back-to-Top button (never overlaps!)
          ═══════════════════════════════════════════════════════════════ */}
      <div
        className={`fixed right-3 sm:right-6 z-40 flex flex-col items-center gap-2.5 transition-all duration-200 ${
          isCartOrCheckout
            ? "bottom-[116px] md:bottom-8"
            : "bottom-[68px] md:bottom-8"
        }`}
      >
        {/* SHEIN AI Customer Service Floating Button */}
        <div className="relative group/aisupport">
          {/* Desktop hover pill tooltip (SHEIN style) */}
          <span
            aria-hidden="true"
            className="hidden md:inline-flex items-center pointer-events-none absolute right-[56px] top-1/2 -translate-y-1/2 whitespace-nowrap bg-[#222222] text-white text-[12px] font-semibold px-3 py-1.5 rounded-[4px] shadow-[0_4px_14px_rgba(0,0,0,0.18)] opacity-0 translate-x-1 group-hover/aisupport:opacity-100 group-hover/aisupport:translate-x-0 transition-all duration-150"
          >
            {copy.buttonLabel}
          </span>

          <button
            type="button"
            onClick={() => {
              hydrateSessionIfNeeded();
              setOpen((v) => !v);
            }}
            aria-label={copy.buttonLabel}
            aria-expanded={open}
            title={copy.buttonLabel}
            className={`relative w-[44px] h-[44px] sm:w-[46px] sm:h-[46px] rounded-full border shadow-[0_4px_16px_rgba(0,0,0,0.14)] flex items-center justify-center shein-tap transition-all duration-200 cursor-pointer ${
              open
                ? "bg-[#222222] border-[#222222] text-white"
                : "bg-white/95 border-[#e5e5e5] text-[#222222] hover:bg-[#222222] hover:text-white hover:border-[#222222]"
            }`}
          >
            {open ? (
              <X className="w-5 h-5" strokeWidth={2.1} />
            ) : (
              <SheinAiBotIcon className="w-[25px] h-[25px]" />
            )}
            {/* Live online indicator dot */}
            {!open && (
              <span
                aria-hidden="true"
                className="absolute top-[2px] right-[2px] w-[9px] h-[9px] rounded-full bg-[#00a86b] ring-2 ring-white"
              />
            )}
          </button>
        </div>

        {/* SHEIN Back-to-Top Button aligned directly beneath AI Support */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label={copy.backToTop}
          title={copy.backToTop}
          className={`w-[40px] h-[40px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/95 border border-[#e5e5e5] text-[#222222] shadow-[0_4px_14px_rgba(0,0,0,0.12)] flex items-center justify-center shein-tap hover:bg-[#222222] hover:text-white hover:border-[#222222] transition-all duration-300 cursor-pointer ${
            showBackToTop
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 translate-y-3 pointer-events-none h-0 overflow-hidden border-0 shadow-none"
          }`}
        >
          <ArrowUp className="w-4 h-4" strokeWidth={2.2} />
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          SHEIN.com AI CUSTOMER SERVICE CHAT WINDOW
          Desktop: Floating panel bottom-right | Mobile: Full-screen sheet
          ═══════════════════════════════════════════════════════════════ */}
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={copy.headerTitle}
          className="fixed inset-0 md:inset-auto md:right-6 md:bottom-[92px] z-[75] flex flex-col bg-[#f6f6f6] md:w-[400px] md:h-[600px] md:max-h-[calc(100vh-116px)] md:rounded-[8px] md:border md:border-[#e5e5e5] md:shadow-[0_16px_48px_rgba(0,0,0,0.2)] overflow-hidden"
        >
          {/* 1. SHEIN Dark Header Bar */}
          <div className="bg-[#222222] text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#222222]">
                <SheinAiBotIcon className="w-[22px] h-[22px]" />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#00c878] ring-2 ring-[#222222]"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-[14px] font-bold leading-tight truncate">
                  {copy.headerTitle}
                </h2>
                <p className="text-[11px] text-white/75 leading-tight mt-0.5 truncate">
                  {copy.onlineStatus}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title={copy.resetChat}
                  aria-label={copy.resetChat}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.9} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={copy.close}
                aria-label={copy.close}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* 2. Scrollable Chat Conversation Feed */}
          <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5">
            {/* SHEIN Welcome Card + Self-Service Grid */}
            <div className="bg-white rounded-[8px] border border-[#ececec] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              <p className="text-[13.5px] font-bold text-[#222222]">
                {copy.welcomeTitle}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#666666]">
                {copy.welcomeBody}
              </p>

              {/* SHEIN Self-Service Quick Grid */}
              <div className="mt-3 pt-3 border-t border-[#f2f2f2]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#888888] mb-2">
                  {copy.selfServiceTitle}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSendText(copy.tileOrders)}
                    className="flex items-center gap-2 rounded-[6px] bg-[#f7f7f7] hover:bg-[#eeeeee] px-2.5 py-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#222222] shadow-xs">
                      <Package className="h-3.5 w-3.5" strokeWidth={1.9} />
                    </span>
                    <span className="text-[12px] font-semibold text-[#222222] leading-tight">
                      {copy.tileOrders}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSendText(copy.tileShipping)}
                    className="flex items-center gap-2 rounded-[6px] bg-[#f7f7f7] hover:bg-[#eeeeee] px-2.5 py-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#222222] shadow-xs">
                      <Truck className="h-3.5 w-3.5" strokeWidth={1.9} />
                    </span>
                    <span className="text-[12px] font-semibold text-[#222222] leading-tight">
                      {copy.tileShipping}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSendText(copy.tileReturns)}
                    className="flex items-center gap-2 rounded-[6px] bg-[#f7f7f7] hover:bg-[#eeeeee] px-2.5 py-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#222222] shadow-xs">
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.9} />
                    </span>
                    <span className="text-[12px] font-semibold text-[#222222] leading-tight">
                      {copy.tileReturns}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSendText(copy.tilePayment)}
                    className="flex items-center gap-2 rounded-[6px] bg-[#f7f7f7] hover:bg-[#eeeeee] px-2.5 py-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#222222] shadow-xs">
                      <CreditCard className="h-3.5 w-3.5" strokeWidth={1.9} />
                    </span>
                    <span className="text-[12px] font-semibold text-[#222222] leading-tight">
                      {copy.tilePayment}
                    </span>
                  </button>
                </div>

                {/* Extra Live Deals shortcut */}
                <button
                  type="button"
                  onClick={() =>
                    handleSendText(
                      language === "sv"
                        ? "Visa aktuella rabatter och erbjudanden"
                        : "Show current discounts and deals"
                    )
                  }
                  className="mt-2 w-full flex items-center justify-between rounded-[6px] bg-[#fff5f2] hover:bg-[#ffeae3] border border-[#ffd8cc] px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#d9441e]">
                    <Tag className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>
                      {language === "sv"
                        ? "Aktuella rabatter & kampanjer"
                        : "Current deals & discounts"}
                    </span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#d9441e]" />
                </button>
              </div>
            </div>

            {/* Message Bubbles */}
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`flex items-end gap-2 max-w-[90%] ${
                      isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    {!isUser && (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#222222] text-white mb-0.5">
                        <SheinAiBotIcon className="h-4 w-4" />
                      </span>
                    )}

                    <div
                      className={`rounded-[10px] px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                        isUser
                          ? "bg-[#222222] text-white rounded-br-[2px]"
                          : "bg-white border border-[#eaeaea] text-[#222222] rounded-bl-[2px]"
                      }`}
                    >
                      <FormattedChatText text={msg.text} />

                      {/* Live Order & Tracking Status Cards inside Chat */}
                      {msg.orders && msg.orders.length > 0 && (
                        <div className="mt-2.5 space-y-2">
                          {msg.orders.map((ord) => (
                            <div
                              key={ord.id}
                              className="rounded-[6px] border border-[#ebebeb] bg-[#fafafa] p-2.5 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <Link
                                  href="/orders"
                                  onClick={() => setOpen(false)}
                                  className="text-[11.5px] font-bold text-[#222222] hover:underline truncate"
                                >
                                  #{ord.orderNumber}
                                </Link>
                                <span className="shrink-0 rounded-[2px] bg-[#edf9f2] px-1.5 py-0.5 text-[10px] font-bold text-[#007d49]">
                                  {ord.statusLabel}
                                </span>
                              </div>

                              {ord.firstItemName && (
                                <p className="text-[11px] text-[#555555] truncate">
                                  {ord.firstItemName}
                                  {ord.itemCount > 1
                                    ? ` (+${ord.itemCount - 1})`
                                    : ""}
                                </p>
                              )}

                              <div className="flex items-center justify-between text-[11px] text-[#666666]">
                                <span>
                                  {ord.carrier}
                                  {ord.paymentMethod ? ` · ${ord.paymentMethod}` : ""}
                                </span>
                                <span className="font-semibold text-[#222222]">
                                  {formatPrice(ord.total)}
                                </span>
                              </div>

                              {ord.estimatedDelivery && (
                                <p className="text-[10.5px] text-[#666666]">
                                  {language === "sv" ? "Beräknad leverans:" : "Estimated delivery:"}{" "}
                                  <span className="font-medium text-[#222222]">
                                    {ord.estimatedDelivery}
                                  </span>
                                </p>
                              )}

                              {ord.trackingNumber && (
                                <div className="pt-1 flex items-center justify-between gap-2 text-[10.5px] text-[#767676]">
                                  <span className="truncate">
                                    {language === "sv" ? "Spårningsnr:" : "Tracking:"}{" "}
                                    <strong className="text-[#222222]">
                                      {ord.trackingNumber}
                                    </strong>
                                  </span>
                                  {ord.trackingUrl && (
                                    <a
                                      href={ord.trackingUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 font-semibold text-[#222222] hover:underline shrink-0"
                                    >
                                      <span>{language === "sv" ? "Spåra" : "Track"}</span>
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Live Product Cards inside Chat (DB names untouched!) */}
                      {msg.products && msg.products.length > 0 && (
                        <div className="mt-2.5 space-y-2">
                          {msg.products.map((product) => {
                            const hasDiscount =
                              typeof product.compare_price === "number" &&
                              product.compare_price > product.price;
                            const discountPct = hasDiscount
                              ? Math.round(
                                  ((product.compare_price! - product.price) /
                                    product.compare_price!) *
                                    100
                                )
                              : 0;
                            return (
                              <Link
                                key={product.id}
                                href={`/products/${product.slug}`}
                                onClick={() => setOpen(false)}
                                className="flex items-center gap-2.5 rounded-[6px] border border-[#ebebeb] bg-[#fafafa] hover:border-[#222222] p-1.5 transition-colors"
                              >
                                <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-[3px] bg-[#f0f0f0]">
                                  {product.imageUrl ? (
                                    <Image
                                      src={product.imageUrl}
                                      alt={product.name}
                                      fill
                                      sizes="44px"
                                      className="object-cover"
                                      unoptimized
                                    />
                                  ) : (
                                    <span className="flex h-full w-full items-center justify-center">
                                      <ShoppingBag className="h-4 w-4 text-[#cccccc]" />
                                    </span>
                                  )}
                                  {discountPct > 0 && (
                                    <span className="absolute top-0 left-0 bg-[#fa6338] text-white text-[9px] font-bold px-1 py-0.5 leading-none">
                                      -{discountPct}%
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-[12px] font-medium text-[#222222]">
                                    {product.name}
                                  </p>
                                  <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[12px] font-bold text-[#fa6338]">
                                      {formatPrice(product.price)}
                                    </span>
                                    {hasDiscount && (
                                      <span className="text-[10.5px] text-[#999999] line-through">
                                        {formatPrice(product.compare_price!)}
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    className={`text-[10px] font-medium mt-0.5 ${
                                      product.stock > 0
                                        ? "text-[#007d49]"
                                        : "text-[#999999]"
                                    }`}
                                  >
                                    {product.stock > 0
                                      ? language === "sv"
                                        ? "I lager"
                                        : "In stock"
                                      : language === "sv"
                                        ? "Slut i lager"
                                        : "Out of stock"}
                                  </p>
                                </div>
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#999999]" />
                              </Link>
                            );
                          })}
                        </div>
                      )}

                      {/* Action Links */}
                      {msg.links && msg.links.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {msg.links.map((link) => {
                            const isExternal = /^https?:\/\//i.test(link.href);
                            if (isExternal) {
                              return (
                                <a
                                  key={`${msg.id}-${link.href}-${link.label}`}
                                  href={link.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full border border-[#222222] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#222222] hover:bg-[#222222] hover:text-white transition-colors"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              );
                            }
                            return (
                              <Link
                                key={`${msg.id}-${link.href}-${link.label}`}
                                href={link.href}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 rounded-full border border-[#222222] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#222222] hover:bg-[#222222] hover:text-white transition-colors"
                              >
                                <span>{link.label}</span>
                                <ChevronRight className="h-3 w-3" />
                              </Link>
                            );
                          })}
                        </div>
                      )}

                      {/* SHEIN Helpful Thumbs Up / Down Bar */}
                      {!isUser && (
                        <div className="mt-2.5 pt-2 border-t border-[#f2f2f2] flex items-center justify-between gap-2 text-[10.5px] text-[#888888]">
                          {msg.feedback === "up" ? (
                            <span className="text-[#007d49] font-medium">
                              {copy.helpfulThanks}
                            </span>
                          ) : msg.feedback === "down" ? (
                            <span className="text-[#666666]">
                              {copy.helpfulFallback}
                            </span>
                          ) : (
                            <>
                              <span>{copy.helpfulPrompt}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(msg.id, "up")}
                                  aria-label="Helpful"
                                  className="p-1 rounded hover:bg-[#f2f2f2] hover:text-[#007d49] cursor-pointer"
                                >
                                  <ThumbsUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(msg.id, "down")}
                                  aria-label="Not helpful"
                                  className="p-1 rounded hover:bg-[#f2f2f2] hover:text-[#fa6338] cursor-pointer"
                                >
                                  <ThumbsDown className="h-3 w-3" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="mt-1 px-9 text-[10px] text-[#999999]">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {/* AI Typing Indicator */}
            {thinking && (
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#222222] text-white">
                  <SheinAiBotIcon className="h-4 w-4" />
                </span>
                <div className="rounded-[10px] rounded-bl-[2px] border border-[#eaeaea] bg-white px-3.5 py-2.5 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#888888] animate-bounce [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#888888] animate-bounce [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#888888] animate-bounce" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 3. Context-Aware Follow-Up Chips + Human Agent Bar */}
          <div className="border-t border-[#ebebeb] bg-white px-3 pt-2 pb-1.5 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1.5">
              {activeChips.map((chipLabel) => (
                <button
                  key={chipLabel}
                  type="button"
                  disabled={thinking}
                  onClick={() => handleSendText(chipLabel)}
                  className="shrink-0 rounded-full border border-[#e0e0e0] bg-[#fafafa] hover:border-[#222222] hover:bg-white px-2.5 py-1 text-[11px] font-medium text-[#222222] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {chipLabel}
                </button>
              ))}
            </div>

            {/* Direct links to Human Support & FAQ */}
            <div className="flex items-center justify-between pt-1 pb-1.5 text-[11px] text-[#666666]">
              <Link
                href="/contact"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-[#222222] hover:text-[#fa6338] transition-colors"
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>{copy.humanAgent}</span>
              </Link>
              <Link
                href="/faq"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 hover:text-[#222222] transition-colors"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{copy.faqLink}</span>
              </Link>
            </div>
          </div>

          {/* 4. Chat Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="border-t border-[#efefef] bg-white px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] md:pb-2.5 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.inputPlaceholder}
              className="flex-1 min-w-0 h-[38px] rounded-full bg-[#f5f5f5] border border-transparent focus:border-[#222222] focus:bg-white px-3.5 text-[13px] text-[#222222] placeholder-[#888888] outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label={copy.send}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#222222] hover:bg-[#000000] text-white disabled:bg-[#cccccc] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" strokeWidth={2} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
