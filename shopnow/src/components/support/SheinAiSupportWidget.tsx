"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CornerDownLeft,
  ExternalLink,
  Loader2,
  MessageSquare,
  Minus,
  RotateCw,
  ShoppingBag,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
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
}

const SESSION_STORAGE_KEY = "noweste_ai_support_session_v1";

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
            <strong key={idx} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </p>
  );
}

function readStoredSession(): {
  messages: ChatMessage[];
  context: AiConversationContext;
  chips: string[];
} {
  if (typeof window === "undefined") {
    return { messages: [], context: {}, chips: [] };
  }
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { messages: [], context: {}, chips: [] };
    const parsed = JSON.parse(raw) as {
      messages?: ChatMessage[];
      context?: AiConversationContext;
      chips?: string[];
    };
    return {
      messages: Array.isArray(parsed.messages) ? parsed.messages.slice(-24) : [],
      context:
        parsed.context && typeof parsed.context === "object" ? parsed.context : {},
      chips: Array.isArray(parsed.chips) ? parsed.chips.slice(0, 4) : [],
    };
  } catch {
    return { messages: [], context: {}, chips: [] };
  }
}

/**
 * Boozt.com-modellerad AI-kundtjänst & shoppingassistent för Noweste:
 * - Cirkulär #241D26 flytande knapp längst ned till höger (ikon utan etikett)
 * - Skarp skandinavisk 0px-kortdesign på desktop (440×620px), helskärm på mobil
 * - Vitt minimalistiskt sidhuvud med Ny konversation, Minimera och Stäng
 * - Tydlig AI- och integritetstext längst upp, serif-monogram "N" vid svar
 * - Skarpa #F5F5F5-bubblor för AI, #3D3A3E för kund, horisontella produktkort med "Se produkt"
 * - "Ett ögonblick..."-laddningspiller samt "Integritetspolicy | Radera data | Kundservice"-sidfot
 */
export default function SheinAiSupportWidget({
  initialOpen = false,
}: {
  initialOpen?: boolean;
} = {}) {
  const pathname = usePathname();
  const { language, currency, formatPrice } = useLocale();
  const copy = useMemo(() => getAiSupportCopy(language), [language]);

  const initialSession = useMemo(
    () =>
      initialOpen
        ? readStoredSession()
        : { messages: [], context: {}, chips: [] },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [open, setOpen] = useState(initialOpen);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialSession.messages
  );
  const [chatContext, setChatContext] = useState<AiConversationContext>(
    initialSession.context
  );
  const [dynamicChips, setDynamicChips] = useState<string[]>(
    initialSession.chips
  );

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hydratedRef = useRef(initialOpen);

  const isCartOrCheckout = pathname === "/cart" || pathname === "/checkout";
  const isSv = language === "sv";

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

  // Spara konversationen mellan sidbyten i sessionStorage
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

  // Visa Tillbaka-till-toppen vid scroll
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

  // Lyssna på globala events för att öppna chatten från valfri sida (t.ex. /contact)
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

  // Scrolla till botten vid nya meddelanden
  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking, open]);

  // Stäng med Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const handleFeedScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollToBottom(distanceFromBottom > 120);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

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
        if (
          Array.isArray(data.suggestedReplies) &&
          data.suggestedReplies.length > 0
        ) {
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
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-err-${Date.now()}`,
            role: "assistant",
            text: isSv
              ? "Ursäkta, jag fick ett tillfälligt anslutningsproblem. Försök gärna skicka din fråga igen eller kontakta vår kundservice på support@noweste.com."
              : "Sorry, I ran into a temporary connection issue. Please try sending your question again or reach us at support@noweste.com.",
            links: [{ label: copy.humanAgent, href: "/contact" }],
            feedback: null,
          },
        ]);
      } finally {
        setThinking(false);
      }
    },
    [chatContext, copy.humanAgent, currency, isSv, language, pathname]
  );

  const handleSendText = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned || thinking) return;

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        role: "user",
        text: cleaned,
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

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendText(input);
    }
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
    textareaRef.current?.focus();
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Initiala snabbval i Boozt-stil (kombination av shopping + kundtjänst)
  const initialPrompts = useMemo(
    () =>
      isSv
        ? [
            "Vad är populärt just nu?",
            "Var är mitt paket?",
            "Frakt & leveranstid",
            "Hur gör jag en retur?",
          ]
        : [
            "What is popular right now?",
            "Where is my order?",
            "Shipping & delivery",
            "How do I return an item?",
          ],
    [isSv]
  );

  const followUpPrompts = dynamicChips.length > 0 ? dynamicChips : [];

  const assistantTitle = isSv ? "AI Kundtjänst & Assistent" : "AI Support Assistant";
  const openChatLabel = isSv
    ? "Öppna kundtjänst och AI-assistent"
    : "Open customer service and AI assistant";
  const placeholderText =
    messages.length > 0
      ? isSv
        ? "Skriv något annat..."
        : "Write something else..."
      : isSv
        ? "Skriv din fråga här..."
        : "Write your question here...";

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════
          BOOZT.COM DESIGN MODEL — FLYTTBAR CIRKULÄR AI-CHATTKNAPP
          Ren cirkel (#241D26) längst ned till höger + diskret Till toppen
          ═══════════════════════════════════════════════════════════════ */}
      {!open && (
        <div
          className={`fixed right-3 md:right-[18px] z-40 flex flex-col items-center gap-2.5 transition-all duration-200 ${
            isCartOrCheckout
              ? "bottom-[118px] md:bottom-[32px]"
              : "bottom-[72px] md:bottom-[32px]"
          }`}
        >
          <button
            type="button"
            onClick={scrollToTop}
            aria-label={copy.backToTop}
            title={copy.backToTop}
            className={`w-[36px] h-[36px] bg-transparent text-[#241D26] flex items-center justify-center shein-tap hover:opacity-70 transition-all duration-300 cursor-pointer ${
              showBackToTop
                ? "opacity-100 translate-y-0 pointer-events-auto"
                : "opacity-0 translate-y-3 pointer-events-none h-0 overflow-hidden"
            }`}
          >
            <ArrowUp className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() => {
              hydrateSessionIfNeeded();
              setOpen(true);
            }}
            aria-label={openChatLabel}
            aria-expanded={false}
            title={isSv ? "Kundtjänst · AI-assistent" : "Customer Service · AI Assistant"}
            className="group relative flex items-center justify-center w-[56px] h-[56px] md:w-[62px] md:h-[62px] rounded-full bg-[#241D26] hover:bg-[#332936] text-[#FBF6F1] transition-all duration-300 hover:scale-[1.03] cursor-pointer shein-tap"
          >
            <MessageSquare
              className="w-[26px] h-[26px] md:w-[28px] md:h-[28px] text-[#FBF6F1] transition-transform duration-300 group-hover:scale-105"
              strokeWidth={1.35}
            />
            <Sparkles
              className="absolute w-[11px] h-[11px] md:w-[12px] md:h-[12px] -mt-[2px] text-[#F8EBEB]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          BOOZT.COM DESIGN MODEL — AI-ASSISTENT & KUNDTJÄNSTFÖNSTER
          Desktop: Skarp 0px flytande vit panel | Mobil: Helskärm
          ═══════════════════════════════════════════════════════════════ */}
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={assistantTitle}
          className="fixed inset-0 md:inset-auto md:right-[28px] md:bottom-[24px] z-[75] flex flex-col bg-white md:w-[445px] md:h-[620px] md:max-h-[calc(100vh-72px)] rounded-none md:border md:border-black/12 md:shadow-[0_12px_40px_rgba(0,0,0,0.12)] overflow-hidden nw-popup-enter"
        >
          {/* 1. Boozt-stil: Vitt minimalistiskt sidhuvud med 3 tunna åtgärdsikoner */}
          <div className="bg-white text-[#212023] px-5 py-3.5 flex items-center justify-between shrink-0 border-b border-black/10">
            <h2 className="text-[14.5px] font-normal tracking-[0.005em] text-[#212023] truncate">
              {assistantTitle}
            </h2>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title={isSv ? "Ny konversation" : "New conversation"}
                aria-label={isSv ? "Ny konversation" : "New conversation"}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#212023] hover:bg-black/5 transition-colors cursor-pointer"
              >
                <RotateCw className="h-[16px] w-[16px]" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={isSv ? "Minimera" : "Minimize"}
                aria-label={isSv ? "Minimera" : "Minimize"}
                className="hidden md:flex h-8 w-8 items-center justify-center rounded-[6px] text-[#212023] hover:bg-black/5 transition-colors cursor-pointer"
              >
                <Minus className="h-[17px] w-[17px]" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={copy.close}
                aria-label={copy.close}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#212023] hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="h-[17px] w-[17px]" strokeWidth={1.7} />
              </button>
            </div>
          </div>

          {/* 2. Skrollbar konversationsyta */}
          <div className="relative flex-1 min-h-0 flex flex-col">
            <div
              ref={scrollContainerRef}
              onScroll={handleFeedScroll}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-white"
            >
              {/* AI- och integritetsinformation (Boozt-modell: diskret grå text överst) */}
              <p className="text-[12px] leading-[1.5] text-[#6E7078]">
                {isSv ? (
                  <>
                    Du skriver med en artificiell intelligens. Genom att använda
                    denna chatbot accepterar du att fel kan förekomma och att
                    samtalet kan sparas och behandlas. Läs mer i vår{" "}
                    <Link
                      href="/privacy"
                      onClick={() => setOpen(false)}
                      className="underline underline-offset-2 text-[#212023] hover:opacity-70"
                    >
                      integritetspolicy
                    </Link>
                    .
                  </>
                ) : (
                  <>
                    You are chatting with an artificial intelligence. By using
                    this chatbot you accept that errors may occur and that the
                    conversation may be processed. Read more in our{" "}
                    <Link
                      href="/privacy"
                      onClick={() => setOpen(false)}
                      className="underline underline-offset-2 text-[#212023] hover:opacity-70"
                    >
                      privacy policy
                    </Link>
                    .
                  </>
                )}
              </p>

              {/* Välkomstbubbla med Nowestes serif-monogram "N" (Boozt "B"-modell) */}
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="font-serif font-bold text-[22px] leading-none text-[#111111] w-6 shrink-0 pt-1 text-center select-none"
                >
                  N
                </span>
                <div className="flex-1 min-w-0 space-y-3">
                  <div className="rounded-none bg-[#F5F5F5] px-4 py-3.5 text-[13.5px] leading-[1.55] text-[#1A1A1A]">
                    <p>
                      {isSv
                        ? "Hej! Fråga mig om vad som helst – från produkter, storlekar och erbjudanden till beställningar, leverans och returer."
                        : "Hi! Ask me anything – from products, sizes and deals to orders, shipping and returns."}
                    </p>
                    <p className="mt-2">
                      {isSv
                        ? "Jag kan till exempel spåra ditt paket, svara på frågor om retur eller rekommendera produkter åt dig."
                        : "For example, I can track your parcel, answer return questions, or recommend products for you."}
                    </p>
                  </div>

                  {/* Boozt-modell: Skarpa vitkantade snabbvalsknappar direkt under hälsningen */}
                  {messages.length === 0 && (
                    <div className="flex flex-wrap gap-2">
                      {initialPrompts.map((promptText) => (
                        <button
                          key={promptText}
                          type="button"
                          disabled={thinking}
                          onClick={() => handleSendText(promptText)}
                          className="rounded-none bg-white border border-[#E5E5E5] hover:border-[#241D26] hover:bg-[#FAFAFA] px-3.5 py-2.5 text-[12.5px] font-normal text-[#212023] text-left transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {promptText}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Konversationsbubblor */}
              {messages.map((msg) => {
                const isUser = msg.role === "user";

                if (isUser) {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] rounded-none bg-[#3D3A3E] px-4 py-3 text-[13.5px] leading-[1.5] text-white">
                        <FormattedChatText text={msg.text} />
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="font-serif font-bold text-[22px] leading-none text-[#111111] w-6 shrink-0 pt-1 text-center select-none"
                    >
                      N
                    </span>

                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="rounded-none bg-[#F5F5F5] px-4 py-3.5 text-[13.5px] leading-[1.55] text-[#1A1A1A]">
                        <FormattedChatText text={msg.text} />

                        {/* Order- & spårningskort i skarp Boozt-stil */}
                        {msg.orders && msg.orders.length > 0 && (
                          <div className="mt-3 space-y-2">
                            {msg.orders.map((ord) => (
                              <div
                                key={ord.id}
                                className="rounded-none border border-[#E5E5E5] bg-white p-3 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <Link
                                    href="/orders"
                                    onClick={() => setOpen(false)}
                                    className="text-[12.5px] font-semibold text-[#212023] underline underline-offset-2 truncate"
                                  >
                                    #{ord.orderNumber}
                                  </Link>
                                  <span className="shrink-0 bg-[#F5F5F5] border border-[#E5E5E5] px-2 py-0.5 text-[10.5px] font-semibold text-[#212023]">
                                    {ord.statusLabel}
                                  </span>
                                </div>

                                {ord.firstItemName && (
                                  <p className="text-[12px] text-[#555555] truncate">
                                    {ord.firstItemName}
                                    {ord.itemCount > 1
                                      ? ` (+${ord.itemCount - 1})`
                                      : ""}
                                  </p>
                                )}

                                <div className="flex items-center justify-between text-[11.5px] text-[#6E7078]">
                                  <span>
                                    {ord.carrier}
                                    {ord.paymentMethod
                                      ? ` · ${ord.paymentMethod}`
                                      : ""}
                                  </span>
                                  <span className="font-semibold text-[#212023]">
                                    {formatPrice(ord.total)}
                                  </span>
                                </div>

                                {ord.estimatedDelivery && (
                                  <p className="text-[11px] text-[#6E7078]">
                                    {isSv
                                      ? "Beräknad leverans:"
                                      : "Estimated delivery:"}{" "}
                                    <span className="font-medium text-[#212023]">
                                      {ord.estimatedDelivery}
                                    </span>
                                  </p>
                                )}

                                {ord.trackingNumber && (
                                  <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-[#6E7078]">
                                    <span className="truncate">
                                      {isSv ? "Spårningsnr:" : "Tracking:"}{" "}
                                      <strong className="text-[#212023]">
                                        {ord.trackingNumber}
                                      </strong>
                                    </span>
                                    {ord.trackingUrl && (
                                      <a
                                        href={ord.trackingUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 font-semibold text-[#212023] underline underline-offset-2 shrink-0"
                                      >
                                        <span>{isSv ? "Spåra" : "Track"}</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Direktlänkar i skarp Boozt-stil */}
                        {msg.links && msg.links.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {msg.links.map((link) => {
                              const isExternal = /^https?:\/\//i.test(
                                link.href
                              );
                              if (isExternal) {
                                return (
                                  <a
                                    key={`${msg.id}-${link.href}-${link.label}`}
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-none border border-[#D4D4D4] bg-white px-3 py-1.5 text-[12px] font-medium text-[#212023] hover:border-[#241D26] transition-colors"
                                  >
                                    <span>{link.label}</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                );
                              }
                              return (
                                <Link
                                  key={`${msg.id}-${link.href}-${link.label}`}
                                  href={link.href}
                                  onClick={() => setOpen(false)}
                                  className="inline-flex items-center gap-1 rounded-none border border-[#D4D4D4] bg-white px-3 py-1.5 text-[12px] font-medium text-[#212023] hover:border-[#241D26] transition-colors"
                                >
                                  <span>{link.label}</span>
                                  <ChevronRight className="h-3 w-3" />
                                </Link>
                              );
                            })}
                          </div>
                        )}

                        {/* Diskret feedbackrad */}
                        <div className="mt-3 pt-2 border-t border-black/8 flex items-center justify-between gap-2 text-[11px] text-[#6E7078]">
                          {msg.feedback === "up" ? (
                            <span className="text-[#212023] font-medium">
                              {copy.helpfulThanks}
                            </span>
                          ) : msg.feedback === "down" ? (
                            <span>{copy.helpfulFallback}</span>
                          ) : (
                            <>
                              <span>{copy.helpfulPrompt}</span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(msg.id, "up")}
                                  aria-label={isSv ? "Hjälpsamt" : "Helpful"}
                                  className="p-1 hover:text-[#212023] transition-colors cursor-pointer"
                                >
                                  <ThumbsUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(msg.id, "down")}
                                  aria-label={
                                    isSv ? "Inte hjälpsamt" : "Not helpful"
                                  }
                                  className="p-1 hover:text-[#212023] transition-colors cursor-pointer"
                                >
                                  <ThumbsDown className="h-3 w-3" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Boozt-modell: Horisontell produktkarusell med skarpa kort och #241D26 "Se produkt"-knapp */}
                      {msg.products && msg.products.length > 0 && (
                        <div className="flex gap-2.5 overflow-x-auto pb-1.5 scrollbar-none">
                          {msg.products.map((product) => {
                            const hasDiscount =
                              typeof product.compare_price === "number" &&
                              product.compare_price > product.price;
                            return (
                              <div
                                key={product.id}
                                className="w-[186px] shrink-0 rounded-none border border-[#EAEAEA] bg-white flex flex-col overflow-hidden"
                              >
                                <Link
                                  href={`/products/${product.slug}`}
                                  onClick={() => setOpen(false)}
                                  className="relative h-[168px] w-full bg-[#F7F7F7] block overflow-hidden"
                                >
                                  {product.imageUrl ? (
                                    <Image
                                      src={product.imageUrl}
                                      alt={product.name}
                                      fill
                                      sizes="186px"
                                      className="object-cover"
                                    />
                                  ) : (
                                    <span className="flex h-full w-full items-center justify-center">
                                      <ShoppingBag className="h-6 w-6 text-[#CCCCCC]" />
                                    </span>
                                  )}
                                </Link>
                                <div className="p-3 flex flex-col flex-1 justify-between gap-2.5">
                                  <div>
                                    <p className="text-[12.5px] font-medium text-[#212023] leading-snug line-clamp-2">
                                      {product.name}
                                    </p>
                                    <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                                      <span className="text-[12.5px] font-semibold text-[#212023]">
                                        {formatPrice(product.price)}
                                      </span>
                                      {hasDiscount && (
                                        <span className="text-[11.5px] text-[#C43E3E] line-through">
                                          {formatPrice(product.compare_price!)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <Link
                                    href={`/products/${product.slug}`}
                                    onClick={() => setOpen(false)}
                                    className="w-full rounded-none bg-[#241D26] hover:bg-[#332936] text-white text-center py-2 text-[12px] font-semibold transition-colors"
                                  >
                                    {isSv ? "Se produkt" : "View product"}
                                  </Link>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Följdfrågor efter svar (Boozt skarpa vitkantade knappar) */}
              {!thinking &&
                messages.length > 0 &&
                followUpPrompts.length > 0 && (
                  <div className="pl-9 flex flex-wrap gap-2">
                    {followUpPrompts.map((chipLabel) => (
                      <button
                        key={chipLabel}
                        type="button"
                        onClick={() => handleSendText(chipLabel)}
                        className="rounded-none bg-white border border-[#E5E5E5] hover:border-[#241D26] hover:bg-[#FAFAFA] px-3 py-2 text-[12px] text-[#212023] transition-colors cursor-pointer"
                      >
                        {chipLabel}
                      </button>
                    ))}
                  </div>
                )}

              {/* Boozt-modell: Centrerad "Ett ögonblick..."-laddningspiller */}
              {thinking && (
                <div className="flex justify-center py-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#D9D9D9] bg-white px-4 py-1.5 text-[12px] text-[#555555]">
                    {isSv ? "Ett ögonblick..." : "One moment..."}
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Flytande skarp scrolla-till-botten-knapp (Boozt-modell) */}
            {showScrollToBottom && (
              <button
                type="button"
                onClick={scrollToBottom}
                aria-label={isSv ? "Scrolla ned" : "Scroll to bottom"}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 flex h-7 w-7 items-center justify-center rounded-none border border-black/15 bg-white text-[#212023] shadow-sm hover:bg-[#FAFAFA] transition-colors cursor-pointer"
              >
                <ChevronDown className="h-4 w-4" strokeWidth={1.8} />
              </button>
            )}
          </div>

          {/* 3. Boozt-stil: Skarp rektangulär inmatningsruta med returpil (↵) */}
          <form
            onSubmit={handleFormSubmit}
            className="bg-white px-4 pt-2 pb-2.5 shrink-0"
          >
            <div className="flex items-center border border-[#E5E5E5] focus-within:border-[#241D26] bg-white rounded-none px-3 py-1.5 transition-colors">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder={placeholderText}
                aria-label={placeholderText}
                className="flex-1 min-w-0 resize-none bg-transparent py-1.5 text-[13.5px] leading-[1.4] text-[#212023] placeholder-[#8C8C8C] outline-none max-h-[96px]"
              />
              <button
                type="submit"
                disabled={!input.trim() || thinking}
                aria-label={copy.send}
                className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center text-[#6E7078] hover:text-[#241D26] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {thinking ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.8} />
                ) : (
                  <CornerDownLeft className="h-4 w-4" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </form>

          {/* 4. Boozt-stil: Minimalistisk sidfot med Integritetspolicy | Radera data | Kundservice */}
          <div className="border-t border-black/8 bg-white px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:pb-2 flex items-center justify-center gap-2 text-[11px] text-[#555555] shrink-0">
            <Link
              href="/privacy"
              onClick={() => setOpen(false)}
              className="hover:text-[#212023] hover:underline underline-offset-2 transition-colors"
            >
              {isSv ? "Integritetspolicy" : "Privacy policy"}
            </Link>
            <span aria-hidden="true" className="text-[#CCCCCC]">
              |
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="hover:text-[#212023] hover:underline underline-offset-2 transition-colors cursor-pointer"
            >
              {isSv ? "Radera data" : "Delete data"}
            </button>
            <span aria-hidden="true" className="text-[#CCCCCC]">
              |
            </span>
            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              className="hover:text-[#212023] hover:underline underline-offset-2 transition-colors"
            >
              {isSv ? "Kundservice" : "Customer service"}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
