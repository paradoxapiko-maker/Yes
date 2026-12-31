"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Gift,
  Handshake,
  Layers,
  Mail,
  Sparkles,
  UserPlus,
} from "lucide-react";

type TabKey = "how" | "benefits" | "types" | "join";

const TABS: Array<{
  key: TabKey;
  label: string;
  icon: typeof Handshake;
}> = [
  { key: "how", label: "Hur det fungerar", icon: Layers },
  { key: "benefits", label: "Dina fördelar", icon: Gift },
  { key: "types", label: "Samarbetsformer", icon: Sparkles },
  { key: "join", label: "Gå med oss", icon: UserPlus },
];

const STEPS = [
  {
    step: "01",
    title: "Skicka din intresseanmälan",
    description:
      "Fyll i ansökningsformuläret nedan eller mejla oss med information om din kanal, webbplats eller verksamhet.",
  },
  {
    step: "02",
    title: "Granskning & dialog",
    description:
      "Vårt team går igenom din ansökan och återkommer med besked samt förslag på upplägg och villkor.",
  },
  {
    step: "03",
    title: "Kom igång med samarbetet",
    description:
      "När samarbetet är överenskommet får du den information och det material som behövs för att presentera Noweste för din målgrupp.",
  },
  {
    step: "04",
    title: "Löpande uppföljning",
    description:
      "Vi följer upp samarbetet tillsammans och utvecklar upplägget utifrån resultat och aktuella kampanjer.",
  },
];

const BENEFITS = [
  {
    title: "Tydligt samarbetsupplägg",
    description:
      "Individuellt anpassade villkor beroende på kanal, format och typ av partnerskap — allt tydligt avtalat innan start.",
  },
  {
    title: "Brett och relevant sortiment",
    description:
      "Enkel möjlighet att lyfta produkter ur flera kategorier som passar just din publik.",
  },
  {
    title: "Trygg e-handel för dina följare",
    description:
      "Dina besökare handlar tryggt hos Noweste med spårbara leveranser i Sverige, fri standardfrakt över 390 kr och 30 dagars öppet köp.",
  },
  {
    title: "Direkt kontakt med vårt team",
    description:
      "Personlig dialog kring kampanjer, produktval och idéer direkt via partners@noweste.com.",
  },
];

const PARTNER_TYPES = [
  {
    title: "Influencers & kreatörer",
    description:
      "För dig som skapar engagerande innehåll på Instagram, TikTok, YouTube eller andra sociala kanaler och vill samarbeta kring utvalda produkter eller kampanjer.",
  },
  {
    title: "Affiliate & innehållssajter",
    description:
      "För bloggar, redaktionella sajter och digitala guider som vill tipsa om produkter från Nowestes sortiment.",
  },
  {
    title: "Företag & kommersiella samarbeten",
    description:
      "För företag, varumärken och organisationer som är intresserade av långsiktiga partnerskap eller gemensamma initiativ.",
  },
];

export default function AffiliateClient() {
  const [activeTab, setActiveTab] = useState<TabKey>("how");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    channel: "",
    partnerType: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setSubmitted(false);

    try {
      const response = await fetch("/api/affiliate/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !data.success) {
        setErrorMessage(
          data.error ||
            "Kunde inte skicka din intresseanmälan. Försök igen om en stund."
        );
        return;
      }

      setSubmitted(true);
      setFormData({
        name: "",
        email: "",
        channel: "",
        partnerType: "",
        message: "",
      });
    } catch {
      setErrorMessage(
        "Ett nätverksfel uppstod. Försök igen eller mejla support@noweste.com."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#222222]">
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
              Partnerprogram
            </span>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
        {/* Centered Header (SHEIN affiliate-a-427 style) */}
        <header className="text-center max-w-[720px] mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#666666] mb-2">
            SAMARBETEN &amp; PARTNERSKAP
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold uppercase tracking-wide text-[#222222] mb-4">
            Noweste Partnerprogram
          </h1>
          <p className="text-sm sm:text-[15px] text-[#666666] leading-relaxed">
            Driver du en blogg, webbplats, social kanal eller ett företag och
            vill samarbeta med Noweste? Utforska hur vårt partnerprogram fungerar
            och skicka din intresseanmälan.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#apply"
              className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-7 py-3 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors"
            >
              Ansök nu
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="mailto:partners@noweste.com"
              className="inline-flex items-center justify-center gap-2 border border-[#222222] bg-white text-[#222222] px-7 py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#fafafa] transition-colors"
            >
              <Mail className="h-4 w-4" />
              partners@noweste.com
            </a>
          </div>
        </header>

        {/* 2-Column Vertical Tab + Detail Pane (SHEIN Officiellt Dotterbolag layout) */}
        <section aria-label="Programöversikt">
          <div className="border border-[#e5e5e5] grid grid-cols-1 md:grid-cols-[260px_1fr]">
            {/* Left Vertical Tabs */}
            <div
              role="tablist"
              aria-label="Partnerprogram sektioner"
              className="flex md:flex-col overflow-x-auto md:overflow-visible border-b md:border-b-0 md:border-r border-[#e5e5e5] bg-[#f5f5f5]"
            >
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-3 px-5 py-4 text-left text-xs font-bold uppercase tracking-wider whitespace-nowrap md:whitespace-normal transition-colors cursor-pointer border-b-0 md:border-b border-[#e5e5e5] last:border-b-0 ${
                      isActive
                        ? "bg-[#222222] text-white"
                        : "bg-[#f5f5f5] text-[#444444] hover:bg-[#eaeaea]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Detail Panel */}
            <div role="tabpanel" className="p-6 sm:p-8 bg-white">
              {activeTab === "how" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold uppercase tracking-wide text-[#222222] mb-1">
                      Hur det fungerar
                    </h2>
                    <p className="text-sm text-[#666666]">
                      Fyra enkla steg från ansökan till ett aktivt samarbete med
                      Noweste.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {STEPS.map((item) => (
                      <div
                        key={item.step}
                        className="border border-[#e5e5e5] bg-[#fafafa] p-4"
                      >
                        <span className="inline-block text-xs font-bold text-[#222222] mb-2">
                          {item.step}
                        </span>
                        <h3 className="text-sm font-bold text-[#222222] mb-1">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#666666] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "benefits" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold uppercase tracking-wide text-[#222222] mb-1">
                      Dina fördelar som partner
                    </h2>
                    <p className="text-sm text-[#666666]">
                      Vi strävar efter långsiktiga, tydliga och ömsesidigt
                      värdeskapande samarbeten.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {BENEFITS.map((benefit) => (
                      <div
                        key={benefit.title}
                        className="border border-[#e5e5e5] p-4"
                      >
                        <h3 className="text-sm font-bold text-[#222222] mb-1.5">
                          {benefit.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#666666] leading-relaxed">
                          {benefit.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "types" && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-lg font-bold uppercase tracking-wide text-[#222222] mb-1">
                      Samarbetsformer
                    </h2>
                    <p className="text-sm text-[#666666]">
                      Vi välkomnar olika typer av partnerskap beroende på kanal
                      och målgrupp.
                    </p>
                  </div>
                  <div className="space-y-3">
                    {PARTNER_TYPES.map((item) => (
                      <div
                        key={item.title}
                        className="border border-[#e5e5e5] bg-[#fafafa] p-4"
                      >
                        <h3 className="text-sm font-bold text-[#222222] mb-1">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#666666] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "join" && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-lg font-bold uppercase tracking-wide text-[#222222] mb-1">
                      Gå med i Noweste Partnerprogram
                    </h2>
                    <p className="text-sm text-[#666666] leading-relaxed">
                      Skicka din intresseanmälan via formuläret nedan eller
                      kontakta oss direkt på{" "}
                      <a
                        href="mailto:partners@noweste.com"
                        className="font-semibold text-[#222222] underline underline-offset-2"
                      >
                        partners@noweste.com
                      </a>
                      . Berätta kort om din plattform, din målgrupp och vilken
                      typ av samarbete du är intresserad av.
                    </p>
                  </div>
                  <div className="border border-[#e5e5e5] bg-[#fafafa] p-4 text-xs sm:text-sm text-[#555555] space-y-1.5">
                    <p className="font-bold text-[#222222]">
                      Villkor &amp; upplägg
                    </p>
                    <p>
                      Exakta samarbets- och ersättningsvillkor presenteras och
                      avtalas individuellt efter att din ansökan har granskats.
                    </p>
                  </div>
                  <a
                    href="#apply"
                    className="inline-flex items-center gap-2 bg-[#222222] text-white px-6 py-3 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors"
                  >
                    Till ansökningsformuläret
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Application Form */}
        <section
          id="apply"
          className="scroll-mt-6 border border-[#e5e5e5] bg-[#fafafa] p-6 sm:p-10"
        >
          <div className="max-w-[720px] mx-auto">
            <div className="text-center mb-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#666666] mb-1">
                INTRESSEANMÄLAN
              </p>
              <h2 className="text-2xl font-bold text-[#222222]">
                Ansök om partnerskap
              </h2>
              <p className="text-sm text-[#666666] mt-2">
                Fyll i dina uppgifter nedan så återkommer vårt partnerteam till
                dig.
              </p>
            </div>

            {submitted && (
              <div className="mb-6 border border-[#007d49]/30 bg-white p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#007d49] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#222222]">
                    Tack för din intresseanmälan!
                  </p>
                  <p className="text-xs sm:text-sm text-[#666666] mt-1">
                    Vi har tagit emot dina uppgifter och återkommer via e-post.
                    Du kan även nå oss direkt på{" "}
                    <a
                      href="mailto:partners@noweste.com"
                      className="font-semibold text-[#222222] underline"
                    >
                      partners@noweste.com
                    </a>
                    .
                  </p>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mb-6 border border-[#d53333]/40 bg-white p-4 text-xs sm:text-sm text-[#d53333]"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="partner-name"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    Namn / Företag *
                  </label>
                  <input
                    id="partner-name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Ditt namn eller företagsnamn"
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="partner-email"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    E-postadress *
                  </label>
                  <input
                    id="partner-email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="namn@exempel.se"
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="partner-channel"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    Webbplats eller kanal *
                  </label>
                  <input
                    id="partner-channel"
                    name="channel"
                    type="text"
                    required
                    value={formData.channel}
                    onChange={handleChange}
                    placeholder="https://... eller @användarnamn"
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="partner-type"
                    className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                  >
                    Samarbetsform *
                  </label>
                  <select
                    id="partner-type"
                    name="partnerType"
                    required
                    value={formData.partnerType}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] focus:outline-none focus:border-[#222222]"
                  >
                    <option value="">Välj samarbetsform</option>
                    <option value="creator">Influencer / Kreatör</option>
                    <option value="affiliate">Affiliate / Innehållssajt</option>
                    <option value="business">Företagssamarbete</option>
                    <option value="other">Annat samarbete</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="partner-message"
                  className="block text-xs font-bold uppercase tracking-wider text-[#222222] mb-1.5"
                >
                  Berätta om din kanal och idé *
                </label>
                <textarea
                  id="partner-message"
                  name="message"
                  required
                  rows={4}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Beskriv kort din målgrupp, dina kanaler och hur du vill samarbeta med Noweste..."
                  className="w-full p-3.5 border border-[#cccccc] bg-white text-sm text-[#222222] placeholder:text-[#999999] focus:outline-none focus:border-[#222222] resize-y"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {submitting ? "Skickar..." : "Skicka intresseanmälan"}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <p className="text-xs text-[#666666]">
                  Läs mer i vår{" "}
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
        </section>

        {/* Bottom Contact Strip */}
        <section className="border border-[#e5e5e5] bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Handshake className="h-5 w-5 text-[#222222] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-[#222222]">
                Har du frågor om samarbeten?
              </h2>
              <p className="text-xs sm:text-sm text-[#666666] mt-1">
                Kontakta oss direkt via e-post så hjälper vi dig vidare.
              </p>
            </div>
          </div>
          <a
            href="mailto:partners@noweste.com"
            className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors w-full sm:w-auto"
          >
            <Mail className="h-4 w-4" />
            partners@noweste.com
          </a>
        </section>
      </div>
    </div>
  );
}
