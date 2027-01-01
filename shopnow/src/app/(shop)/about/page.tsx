import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Package,
} from "lucide-react";
import {
  AppointmentIcon,
  CustomerService01Icon,
  DeliveryTruck01Icon,
  PaymentSuccessIcon,
  ReloadIcon,
} from "@/components/ui/CustomIcons";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Om Noweste",
  description:
    "Lär känna Noweste – en svensk e-handelsbutik med brett sortiment, tydliga villkor, trygga betalningar och pålitliga leveranser i hela Sverige.",
};

const EDITORIAL_SECTIONS = [
  {
    eyebrow: "OM OSS",
    title: "En modern e-handelsupplevelse byggd för vardagen.",
    paragraphs: [
      "Noweste är en svensk nätbutik skapad för att göra det enkelt, tydligt och prisvärt att handla online. Vi samlar ett brett och aktuellt sortiment på ett och samma ställe så att du snabbt hittar det du söker — oavsett om du handlar till dig själv eller till hemmet.",
      "Vårt fokus ligger på en smidig köpupplevelse från första klick till levererat paket, med transparenta villkor, säkra betalningsalternativ och en kundservice som finns här när du behöver hjälp.",
    ],
  },
  {
    eyebrow: "VÅR AFFÄRSIDÉ",
    title: "Kvalitet och variation tillgängligt för alla.",
    paragraphs: [
      "Vi tror att bra shopping online ska vara enkel och tillgänglig utan onödiga mellanhänder eller krångliga köpvillkor. Därför arbetar vi kontinuerligt med att hålla ett uppdaterat sortiment i olika kategorier, stilar och prisklasser.",
      "Genom en tydlig butikstruktur, enkel filtrering och överskådlig produktinformation gör vi det lätt för dig att jämföra och välja rätt produkt direkt i mobilen eller på datorn.",
    ],
  },
  {
    eyebrow: "TRYGG E-HANDEL & LEVERANS",
    title: "Säkra betalningar och spårbar frakt i hela Sverige.",
    paragraphs: [
      "Alla betalningar hos Noweste hanteras krypterat via Stripe Checkout med stöd för etablerade betalningsmetoder som Visa, Mastercard, Swish, Klarna och Apple Pay.",
      "Vi levererar inom hela Sverige med spårbar frakt via våra leveranspartners PostNord, DB Schenker, DHL och Early Bird. Handlar du för minst 390 kr ingår dessutom fri standardfrakt, och du har alltid 30 dagars öppet köp.",
    ],
  },
];

const CUSTOMER_PROMISES = [
  {
    icon: Package,
    title: "Brett sortiment",
    description:
      "Utvalda produkter i flera kategorier, enkelt tillgängliga via vår sök- och kategorinavigering.",
  },
  {
    icon: DeliveryTruck01Icon,
    title: "Spårbara leveranser",
    description:
      "Standardfrakt (2–4 arbetsdagar, fri över 390 kr) och Expressfrakt (1–2 arbetsdagar) inom Sverige.",
  },
  {
    icon: ReloadIcon,
    title: "30 dagars öppet köp",
    description:
      "Enkel returprocess med gratis returfrakt och 3 års reklamationsrätt enligt konsumentköplagen.",
  },
  {
    icon: PaymentSuccessIcon,
    title: "Säkra betalningar",
    description:
      "Krypterad kassa via Stripe med Visa, Mastercard, Swish, Klarna och Apple Pay.",
  },
  {
    icon: AppointmentIcon,
    title: "Tydliga villkor",
    description:
      "Priser inklusive svensk moms, klara frakt- och returvillkor samt trygg hantering av personuppgifter.",
  },
  {
    icon: CustomerService01Icon,
    title: "Kundservice & självhjälp",
    description:
      "Följ dina ordrar direkt under Mina beställningar eller kontakta vår support på support@noweste.com.",
  },
];

const CORPORATE_LINKS = [
  {
    title: "Press",
    description: "Företagspresentation, varumärkesinformation och mediakontakt.",
    href: "/press",
  },
  {
    title: "Karriär",
    description: "Läs om karriärmöjligheter och hur du söker till Noweste.",
    href: "/careers",
  },
  {
    title: "Partnerprogram",
    description: "Information om samarbeten för kreatörer, affiliates och företag.",
    href: "/affiliate",
  },
  {
    title: "Kontakta oss",
    description: "Kundservice, vanliga frågor och kontaktvägar till vårt team.",
    href: "/contact",
  },
];

export default function AboutPage() {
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
              Om Noweste
            </span>
          </nav>
        </div>
      </div>

      {/* Editorial Hero Banner */}
      <section className="bg-[#f6f6f6] border-b border-[#e5e5e5]">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#fa6338] mb-3">
            Om Noweste
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#222222] mb-4">
            Enklare och tryggare e-handel online
          </h1>
          <p className="text-sm sm:text-base text-[#666666] leading-relaxed max-w-[680px] mx-auto">
            Välkommen till Noweste — din svenska nätbutik med fokus på ett brett
            sortiment, tydliga villkor och smidiga leveranser i hela Sverige.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/categories"
              className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-7 py-3 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors"
            >
              Utforska sortimentet
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 border border-[#222222] bg-white text-[#222222] px-7 py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#f6f6f6] transition-colors"
            >
              Kontakta oss
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial Story Blocks (SHEIN About Us single-column editorial structure) */}
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12 sm:space-y-16">
        {EDITORIAL_SECTIONS.map((section, idx) => (
          <section
            key={section.eyebrow}
            className={
              idx % 2 === 1
                ? "bg-[#f6f6f6] border border-[#e5e5e5] p-6 sm:p-10"
                : "px-1 sm:px-2"
            }
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#fa6338] mb-2">
              {section.eyebrow}
            </p>
            <h2 className="text-2xl sm:text-[28px] font-bold leading-snug text-[#222222] mb-4">
              {section.title}
            </h2>
            <div className="space-y-4 text-sm sm:text-[15px] text-[#555555] leading-relaxed">
              {section.paragraphs.map((paragraph, pIdx) => (
                <p key={pIdx}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}

        {/* What Noweste offers */}
        <section className="pt-4 border-t border-[#e5e5e5]">
          <div className="text-center max-w-[640px] mx-auto mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#fa6338] mb-2">
              VAD VI ERBJUDER
            </p>
            <h2 className="text-2xl sm:text-[26px] font-bold text-[#222222]">
              Trygghet i varje steg av ditt köp
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CUSTOMER_PROMISES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="border border-[#e5e5e5] bg-white p-5 flex flex-col"
                >
                  <div className="w-10 h-10 bg-[#f6f6f6] flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5 text-[#222222]" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-sm font-bold text-[#222222] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#666666] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Corporate & Info Navigation */}
        <section className="pt-8 border-t border-[#e5e5e5]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#666666] mb-1">
                MER OM Noweste
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#222222]">
                Företagsinformation & kontakt
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CORPORATE_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group border border-[#e5e5e5] bg-white p-5 hover:border-[#222222] transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-[#222222] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#666666] leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-[#999999] group-hover:text-[#222222] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
