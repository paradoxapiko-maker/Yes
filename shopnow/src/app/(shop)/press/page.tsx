import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Download,
  FileText,
  Globe,
  Mail,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Press",
  description:
    "Pressrum för Noweste. Företagspresentation, varumärkesinformation, pressmaterial och kontaktuppgifter för media.",
};

const COMPANY_OVERVIEW = [
  { label: "Varumärke", value: "Noweste" },
  { label: "Verksamhet", value: "E-handel online" },
  { label: "Marknad & leverans", value: "Sverige" },
  { label: "Webbplats", value: "noweste.com" },
  { label: "Mediakontakt", value: "press@noweste.com" },
  { label: "Kundservice", value: "support@noweste.com" },
];

const MEDIA_TOPICS = [
  {
    title: "Företagspresentation & bakgrund",
    description:
      "Information om Noweste som svensk nätbutik, vårt sortiment och vårt fokus på enkel och trygg e-handel.",
  },
  {
    title: "Pressmaterial & logotyp",
    description:
      "Tillgång till Nowestes officiella logotyp samt högupplöst bildmaterial för redaktionell användning.",
  },
  {
    title: "Intervju- & uttalandeförfrågningar",
    description:
      "Förfrågningar från journalister, redaktioner och branschmedia hanteras direkt via vår pressadress.",
  },
];

const PRESS_FAQ = [
  {
    q: "Hur kontaktar jag Noweste för press- eller mediafrågor?",
    a: "Skicka din förfrågan till press@noweste.com och ange gärna redaktion, ämne samt eventuell deadline så återkommer vi så snart som möjligt.",
  },
  {
    q: "Får vi använda Nowestes logotyp i redaktionella artiklar?",
    a: "Ja, Nowestes logotyp får användas i redaktionella sammanhang som rör Noweste, under förutsättning att logotypen inte förändras eller förvrängs.",
  },
  {
    q: "Vart vänder jag mig för samarbeten och influencers?",
    a: "För kommersiella samarbeten, affiliate- eller kreatörspartnerskap hänvisar vi till vår sida för Partnerprogram eller direkt till partners@noweste.com.",
  },
  {
    q: "Jag har en fråga om en beställning — kan pressavdelningen hjälpa till?",
    a: "Pressadressen hanterar enbart media- och pressärenden. För kundärenden, beställningar, leveranser eller returer hänvisar vi till support@noweste.com eller vår kontaktsida.",
  },
];

export default function PressPage() {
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
              Press
            </span>
          </nav>
        </div>
      </div>

      {/* Newsroom Hero (SHEIN Newsroom minimal editorial header) */}
      <section className="border-b border-[#e5e5e5] bg-[#f6f6f6]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-[680px]">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#666666] mb-3">
                Noweste PRESSRUM
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#222222] mb-4">
                Press &amp; Media
              </h1>
              <p className="text-sm sm:text-base text-[#555555] leading-relaxed">
                Här samlar vi företagsinformation, varumärkesmaterial och
                kontaktuppgifter för journalister, redaktioner och media.
              </p>
            </div>
            <div className="shrink-0">
              <a
                href="mailto:press@noweste.com?subject=Mediaf%C3%B6rfr%C3%A5gan%20Noweste"
                className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-7 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors w-full sm:w-auto"
              >
                <Mail className="h-4 w-4" />
                Mediaförfrågningar
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 space-y-14">
        {/* Company Presentation */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#666666]">
              FÖRETAGSPRESENTATION
            </p>
            <h2 className="text-2xl font-bold text-[#222222]">Om Noweste</h2>
            <p className="text-sm sm:text-[15px] text-[#555555] leading-relaxed">
              Noweste är en svensk e-handelsbutik som erbjuder ett brett sortiment
              av produkter online med fokus på tillgänglighet, tydliga villkor
              och en smidig köpupplevelse på både mobil och dator.
            </p>
            <p className="text-sm sm:text-[15px] text-[#555555] leading-relaxed">
              Genom samarbeten med etablerade betalnings- och leveranslösningar
              erbjuder Noweste trygga betalningar via Stripe (Visa, Mastercard,
              Swish, Klarna och Apple Pay), spårbara leveranser inom Sverige
              samt 30 dagars öppet köp.
            </p>
            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#222222] underline underline-offset-4 hover:opacity-70 transition-opacity"
              >
                Läs mer om Noweste
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Fakta i korthet */}
          <div className="lg:col-span-5 border border-[#e5e5e5] bg-[#fafafa] p-6">
            <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-[#222222] pb-3 mb-4 border-b border-[#e5e5e5]">
              Fakta i korthet
            </h3>
            <dl className="divide-y divide-[#e5e5e5]">
              {COMPANY_OVERVIEW.map((item) => (
                <div
                  key={item.label}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <dt className="text-[#666666]">{item.label}</dt>
                  <dd className="font-semibold text-[#222222] text-right">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Press Info 3-Column Grid */}
        <section className="pt-8 border-t border-[#e5e5e5]">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#666666] mb-1">
              RESURSER FÖR MEDIA
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#222222]">
              Vad vi hjälper media med
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {MEDIA_TOPICS.map((topic, index) => (
              <div
                key={topic.title}
                className="border border-[#e5e5e5] bg-white p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block text-xs font-bold text-[#999999] mb-3">
                    0{index + 1}
                  </span>
                  <h3 className="text-base font-bold text-[#222222] mb-2">
                    {topic.title}
                  </h3>
                  <p className="text-sm text-[#666666] leading-relaxed">
                    {topic.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Brand & Logo Assets */}
        <section className="border border-[#e5e5e5] bg-[#fafafa] p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#666666]">
                <FileText className="h-4 w-4 text-[#222222]" />
                Varumärkesmaterial
              </div>
              <h2 className="text-xl font-bold text-[#222222]">
                Logotyp och pressbilder
              </h2>
              <p className="text-sm text-[#666666] leading-relaxed max-w-[640px]">
                Ladda ner Nowestes officiella logotyp för redaktionell
                publicering. Behöver du ytterligare bildmaterial eller
                bakgrundsinformation är du välkommen att kontakta oss via
                e-post.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="/noweste-logo.svg"
                download="Noweste-logo.svg"
                className="inline-flex items-center justify-center gap-2 border border-[#222222] bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#222222] hover:bg-[#222222] hover:text-white transition-colors"
              >
                <Download className="h-4 w-4" />
                Ladda ner logotyp
              </a>
              <a
                href="mailto:press@noweste.com?subject=Beg%C3%A4ran%20om%20pressmaterial"
                className="inline-flex items-center justify-center gap-2 bg-[#222222] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-black transition-colors"
              >
                Begär pressmaterial
              </a>
            </div>
          </div>
        </section>

        {/* Press FAQ (matching SHEIN Media & CSR FAQ pattern) */}
        <section className="pt-4">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#666666] mb-1">
              VANLIGA FRÅGOR
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#222222]">
              Media &amp; pressfrågor
            </h2>
          </div>

          <div className="border-t border-[#e5e5e5] divide-y divide-[#e5e5e5]">
            {PRESS_FAQ.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none min-h-[36px]">
                  <span className="text-sm font-semibold text-[#222222] group-hover:opacity-75 transition-opacity">
                    {item.q}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#666666] shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-sm text-[#666666] leading-relaxed pr-6">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Press Contact Band */}
        <section className="border border-[#222222] bg-[#222222] text-white p-6 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70 mb-2">
                PRESSKONTAKT
              </p>
              <h2 className="text-xl sm:text-2xl font-bold mb-2">
                Kontakta Nowestes presskontakt
              </h2>
              <p className="text-sm text-white/80 leading-relaxed max-w-[600px]">
                För intervjuförfrågningar, faktakoll, bildmaterial eller övriga
                pressärenden, kontakta oss direkt via e-post.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" />
                  Sverige
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Endast media- &amp; pressärenden
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:min-w-[230px]">
              <a
                href="mailto:press@noweste.com"
                className="inline-flex items-center justify-center gap-2 bg-white text-[#222222] px-6 py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#f0f0f0] transition-colors"
              >
                <Mail className="h-4 w-4" />
                press@noweste.com
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 border border-white/30 text-white px-6 py-3 text-xs font-bold uppercase tracking-wider hover:bg-white/10 transition-colors"
              >
                Kundservice &amp; övriga frågor
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
