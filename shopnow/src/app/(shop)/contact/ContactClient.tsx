"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Headphones,
  HelpCircle,
  Mail,
  MessageSquare,
  Package,
  RotateCcw,
  Search,
  Send,
  Truck,
  User,
} from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
}

interface FaqCategory {
  id: string;
  label: string;
  items: FaqItem[];
}

const SELF_SERVICE_ITEMS = [
  {
    label: "Spåra beställning",
    description: "Se aktuell order- och leveransstatus",
    href: "/orders",
    icon: Package,
  },
  {
    label: "Retur & reklamation",
    description: "30 dagars öppet köp & reklamation",
    href: "/returns",
    icon: RotateCcw,
  },
  {
    label: "Fraktinformation",
    description: "Leveranstider & fraktkostnader",
    href: "/shipping",
    icon: Truck,
  },
  {
    label: "Mitt konto",
    description: "Hantera uppgifter & orderhistorik",
    href: "/konto",
    icon: User,
  },
  {
    label: "Vanliga frågor",
    description: "Hela Nowestes kunskapsbank",
    href: "/faq",
    icon: HelpCircle,
  },
];

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "popular",
    label: "Populära frågor",
    items: [
      {
        q: "Hur spårar jag min beställning?",
        a: "Logga in på ditt konto och gå till Mina beställningar. Där ser du aktuell status för din order och din leverans.",
      },
      {
        q: "Vad kostar frakten och när får jag fri frakt?",
        a: "Standardfrakt (2–4 arbetsdagar) kostar 49 kr och är gratis vid beställning från 390 kr. Expressfrakt (1–2 arbetsdagar) kostar 129 kr.",
      },
      {
        q: "Hur gör jag en retur?",
        a: "Du har 30 dagars öppet köp från mottagen leverans och gratis returfrakt. Anmäl returen via Mina beställningar eller kontakta support@noweste.com med ditt ordernummer.",
      },
      {
        q: "Vilka betalningsmetoder kan jag använda?",
        a: "Vi erbjuder säkra betalningar via Stripe Checkout med stöd för Visa, Mastercard, Swish, Klarna och Apple Pay.",
      },
      {
        q: "Hur reklamerar jag en felaktig eller skadad vara?",
        a: "Du har 3 års reklamationsrätt enligt konsumentköplagen. Mejla support@noweste.com med ordernummer, beskrivning och gärna bilder på felet.",
      },
    ],
  },
  {
    id: "shipping",
    label: "Spårning & leverans",
    items: [
      {
        q: "Hur lång är leveranstiden?",
        a: "Standardfrakt tar normalt 2–4 helgfria arbetsdagar och Expressfrakt 1–2 helgfria arbetsdagar inom Sverige.",
      },
      {
        q: "Vilka fraktbolag levererar ni med?",
        a: "Noweste samarbetar med PostNord, DB Schenker, DHL och Early Bird för spårbara leveranser inom Sverige.",
      },
      {
        q: "Kan jag ändra leveransadress efter beställning?",
        a: "Kontakta support@noweste.com så snart som möjligt med ditt ordernummer. Så länge ordern inte har skickats hjälper vi dig att uppdatera adressen.",
      },
    ],
  },
  {
    id: "returns",
    label: "Retur & återbetalning",
    items: [
      {
        q: "När får jag min återbetalning?",
        a: "Återbetalningen påbörjas så snart vi mottagit och godkänt din retur. Pengarna återbetalas till samma betalningsmetod som användes vid köpet, normalt inom 3–10 arbetsdagar beroende på betalmetod och bank.",
      },
      {
        q: "Kan jag byta till en annan storlek?",
        a: "Vi erbjuder för närvarande inte direktbyten. Returnera varan enligt vår returpolicy och lägg en ny beställning på önskad storlek eller färg.",
      },
      {
        q: "Vilka varor omfattas inte av returrätten?",
        a: "Öppnade hygienartiklar (t.ex. underkläder och baddräkter), öppnade smycken/örhängen, personanpassade varor, presentkort och digitala produkter kan inte returneras.",
      },
    ],
  },
  {
    id: "payment",
    label: "Betalning & order",
    items: [
      {
        q: "Är det säkert att betala hos Noweste?",
        a: "Ja. Alla betalningar hanteras krypterat via Stripe Checkout med SSL/TLS-kryptering och vi sparar inte dina kortuppgifter.",
      },
      {
        q: "Jag har inte fått min orderbekräftelse — vad gör jag?",
        a: "Kontrollera först din skräppostmapp. Om du inte hittar bekräftelsen, kontakta support@noweste.com med den e-postadress du angav vid köpet.",
      },
    ],
  },
  {
    id: "other",
    label: "Media, karriär & partnerskap",
    items: [
      {
        q: "Hur kontaktar jag Noweste för press- eller mediafrågor?",
        a: "Press- och mediaförfrågningar hanteras via press@noweste.com. Mer information finns på vår Press-sida.",
      },
      {
        q: "Hur ansöker jag om samarbete eller jobb?",
        a: "För samarbeten och partnerprogram, mejla partners@noweste.com. För karriär och spontanansökningar, mejla careers@noweste.com.",
      },
    ],
  },
];

const CONTACT_CHANNELS = [
  {
    title: "Kundservice",
    description: "Beställningar, leveranser, returer och produktfrågor",
    email: "support@noweste.com",
  },
  {
    title: "Press & Media",
    description: "Mediaförfrågningar, pressmaterial och företagsinformation",
    email: "press@noweste.com",
  },
  {
    title: "Partnerprogram",
    description: "Samarbeten för kreatörer, affiliates och företag",
    email: "partners@noweste.com",
  },
  {
    title: "Karriär",
    description: "Lediga tjänster och spontanansökningar",
    email: "careers@noweste.com",
  },
];

export default function ContactClient() {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("popular");
  const [searchQuery, setSearchQuery] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    orderNumber: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const activeCategory =
    FAQ_CATEGORIES.find((cat) => cat.id === activeCategoryId) ??
    FAQ_CATEGORIES[0];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleQuestions: FaqItem[] = normalizedQuery
    ? FAQ_CATEGORIES.flatMap((cat) => cat.items).filter(
        (item) =>
          item.q.toLowerCase().includes(normalizedQuery) ||
          item.a.toLowerCase().includes(normalizedQuery)
      )
    : activeCategory.items;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setFormData({
      name: "",
      email: "",
      orderNumber: "",
      subject: "",
      message: "",
    });
  };

  return (
    <div className="min-h-screen bg-[#f6f6f6] text-[#222222]">
      {/* Breadcrumb */}
      <div className="border-b border-[#e5e5e5] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3">
          <nav
            aria-label="Brödsmulor"
            className="flex items-center gap-1.5 text-xs text-[#666666]"
          >
            <Link href="/" className="hover:text-[#222222] transition-colors">
              Hem
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#999999]" />
            <span className="font-semibold uppercase text-[#222222]">
              Kontakta oss
            </span>
          </nav>
        </div>
      </div>

      {/* Main Help-Center Hub (SHEIN contact-us.html structure) */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Page Heading */}
        <header className="bg-white border border-[#e8e8e8] px-6 py-7 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="shrink-0 pt-1 text-[#111111]">
                <Headphones
                  className="h-6 w-6"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#666666] mb-1.5">
                  Noweste Kundservice
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                  Kontakta oss &amp; Kundsupport
                </h1>
                <p className="mt-2 text-sm text-[#555555] max-w-[680px] leading-relaxed">
                  Hitta snabba svar via vår självbetjäning, chatta dygnet runt
                  med vår AI-assistent eller skicka ett meddelande direkt till
                  vår kundservice.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new Event("noweste:open-ai-support"))
              }
              className="shrink-0 inline-flex items-center justify-center gap-2 rounded-none bg-[#241D26] hover:bg-[#332936] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" strokeWidth={1.8} />
              <span>Öppna AI-assistenten</span>
            </button>
          </div>
        </header>

        {/* Card 1: Self-Service 5-Column Grid (SHEIN Självbetjäning) */}
        <section className="bg-white border border-[#e8e8e8] p-6 sm:p-8">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#111111] mb-5">
            Självbetjäning
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {SELF_SERVICE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="shein-tap group border border-[#e8e8e8] bg-white p-4 sm:p-5 text-center hover:border-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] transition-colors flex flex-col items-center"
                >
                  <div className="text-[#111111] flex items-center justify-center mb-3 group-hover:opacity-70 transition-opacity duration-200">
                    <Icon
                      className="h-6 w-6"
                      strokeWidth={1.65}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#111111]">
                    {item.label}
                  </span>
                  <span className="text-[11px] text-[#666666] mt-1 leading-snug">
                    {item.description}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Card 2: FAQ 2-Column Split (SHEIN FAQ Sidebar + Search + Numbered List) */}
        <section className="bg-white border border-[#e5e5e5] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-base sm:text-lg font-bold text-[#222222]">
              Vanliga frågor (FAQ)
            </h2>
            <div className="relative w-full sm:w-[320px]">
              <Search className="h-4 w-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Sök bland vanliga frågor..."
                aria-label="Sök bland vanliga frågor"
                className="w-full h-10 pl-9 pr-3 border border-[#cccccc] text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
            {/* Category Sidebar */}
            <div className="flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1.5 lg:gap-0 lg:border lg:border-[#e5e5e5] lg:divide-y lg:divide-[#e5e5e5] h-fit">
              {FAQ_CATEGORIES.map((category) => {
                const isActive =
                  !normalizedQuery && activeCategoryId === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategoryId(category.id);
                    }}
                    className={`px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap lg:whitespace-normal flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#222222] text-white font-semibold"
                        : "bg-[#fafafa] lg:bg-white text-[#444444] hover:bg-[#f5f5f5] border border-[#e5e5e5] lg:border-0"
                    }`}
                  >
                    <span>{category.label}</span>
                    <ChevronRight className="h-3.5 w-3.5 hidden lg:block shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Questions List */}
            <div>
              {visibleQuestions.length === 0 ? (
                <div className="border border-[#e5e5e5] bg-[#fafafa] p-8 text-center">
                  <p className="text-sm font-semibold text-[#222222]">
                    Inga frågor matchade &quot;{searchQuery}&quot;
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-3 text-xs font-bold uppercase tracking-wider text-[#222222] underline underline-offset-4 cursor-pointer"
                  >
                    Rensa sökning
                  </button>
                </div>
              ) : (
                <div className="border-t border-b border-[#e5e5e5] divide-y divide-[#e5e5e5]">
                  {visibleQuestions.map((item, idx) => (
                    <details key={item.q} className="group py-4">
                      <summary className="flex items-center justify-between gap-4 cursor-pointer list-none min-h-[32px]">
                        <div className="flex items-center gap-3">
                          {!normalizedQuery && activeCategoryId === "popular" && (
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center text-[11px] font-bold text-white ${
                                idx < 3 ? "bg-[#fa6338]" : "bg-[#999999]"
                              }`}
                            >
                              {idx + 1}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-[#222222] group-hover:opacity-75 transition-opacity">
                            {item.q}
                          </span>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#666666] shrink-0 transition-transform group-open:rotate-90" />
                      </summary>
                      <p className="mt-3 text-sm text-[#666666] leading-relaxed pl-0 sm:pl-8 pr-4">
                        {item.a}
                      </p>
                    </details>
                  ))}
                </div>
              )}

              <div className="mt-4 text-right">
                <Link
                  href="/faq"
                  className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#222222] underline underline-offset-4 hover:opacity-70"
                >
                  Visa alla vanliga frågor
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Card 3: Contact Form + Direct Channels */}
        <section
          id="contact-form"
          className="scroll-mt-6 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start"
        >
          {/* Message Form */}
          <div className="bg-white border border-[#e5e5e5] p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-2">
              <MessageSquare className="h-5 w-5 text-[#222222]" />
              <h2 className="text-base sm:text-lg font-bold text-[#222222]">
                Skicka ett meddelande
              </h2>
            </div>
            <p className="text-sm text-[#666666] mb-6">
              Fyll i formuläret nedan så hjälper vår kundservice dig så snart
              som möjligt. Ange gärna ditt ordernummer om ärendet gäller en
              beställning.
            </p>

            {submitted && (
              <div className="mb-6 border border-[#007d49]/30 bg-[#fafafa] p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#007d49] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#222222]">
                    Tack för ditt meddelande!
                  </p>
                  <p className="text-xs sm:text-sm text-[#666666] mt-1">
                    Vi har tagit emot ditt ärende och återkommer till din
                    e-postadress. Du kan även kontakta oss direkt på{" "}
                    <a
                      href="mailto:support@noweste.com"
                      className="font-semibold text-[#222222] underline"
                    >
                      support@noweste.com
                    </a>
                    .
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    Namn *
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Ditt för- och efternamn"
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    E-postadress *
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="din@epost.se"
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    Ämne *
                  </label>
                  <select
                    id="contact-subject"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] focus:outline-none focus:border-[#222222]"
                  >
                    <option value="">Välj ämne</option>
                    <option value="order">Fråga om beställning</option>
                    <option value="shipping">Frakt &amp; leverans</option>
                    <option value="return">Retur &amp; reklamation</option>
                    <option value="payment">Betalning</option>
                    <option value="product">Produktfråga</option>
                    <option value="account">Mitt konto</option>
                    <option value="other">Övrigt</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="contact-order"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    Ordernummer (valfritt)
                  </label>
                  <input
                    id="contact-order"
                    name="orderNumber"
                    type="text"
                    value={formData.orderNumber}
                    onChange={handleChange}
                    placeholder="T.ex. ORD-..."
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                >
                  Meddelande *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={5}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Beskriv ditt ärende så tydligt som möjligt..."
                  className="w-full p-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222] resize-y"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  Skicka meddelande
                </button>
                <p className="text-xs text-[#666666]">
                  Genom att skicka godkänner du vår{" "}
                  <Link
                    href="/privacy"
                    className="text-[#222222] underline underline-offset-2"
                  >
                    integritetspolicy
                  </Link>
                  .
                </p>
              </div>
            </form>
          </div>

          {/* Direct Contact Channels Sidebar */}
          <aside className="bg-white border border-[#e5e5e5] p-6 sm:p-7 space-y-5">
            <div>
              <h2 className="text-base font-bold text-[#222222]">
                Kontaktvägar per avdelning
              </h2>
              <p className="text-xs text-[#666666] mt-1">
                Välj rätt kontaktväg för snabbast hantering.
              </p>
            </div>

            <div className="divide-y divide-[#e5e5e5]">
              {CONTACT_CHANNELS.map((channel) => (
                <div key={channel.email} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-sm font-bold text-[#222222]">
                    {channel.title}
                  </p>
                  <p className="text-xs text-[#666666] mt-0.5 mb-1.5">
                    {channel.description}
                  </p>
                  <a
                    href={`mailto:${channel.email}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#222222] underline underline-offset-2 hover:opacity-70"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {channel.email}
                  </a>
                </div>
              ))}
            </div>
          </aside>
        </section>

        {/* Card 4: Bottom Support Band (SHEIN "Kan du inte hitta svar på din fråga?") */}
        <section className="bg-white border border-[#e5e5e5] p-6 sm:p-8 text-center">
          <h2 className="text-lg font-bold text-[#222222] mb-2">
            Hittar du inte svar på din fråga?
          </h2>
          <p className="text-sm text-[#666666] max-w-[540px] mx-auto mb-5">
            Kontakta Nowestes kundservice via e-post så hjälper vi dig med ditt
            ärende.
          </p>
          <a
            href="mailto:support@noweste.com"
            className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-8 py-3 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors"
          >
            <Mail className="h-4 w-4" />
            Kontakta kundservice (support@noweste.com)
          </a>
        </section>
      </div>
    </div>
  );
}
