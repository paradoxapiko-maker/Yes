"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  Mail,
  Search,
} from "lucide-react";

interface CareerArea {
  id: string;
  title: string;
  department: string;
  summary: string;
  focusAreas: string[];
}

const CAREER_AREAS: CareerArea[] = [
  {
    id: "ecommerce-tech",
    title: "E-handel & Teknik",
    department: "Teknik & Produkt",
    summary:
      "Utveckling och förvaltning av Nowestes digitala butik, användarupplevelse, prestanda och tekniska integrationer.",
    focusAreas: [
      "Webbutveckling för mobil och dator",
      "Användarupplevelse (UX/UI) och konvertering",
      "Drift, stabilitet och teknisk kvalitet",
    ],
  },
  {
    id: "customer-service",
    title: "Kundservice & Support",
    department: "Kundservice",
    summary:
      "Snabb, tydlig och lösningsorienterad hjälp till våra kunder kring beställningar, leveranser, returer och produktfrågor.",
    focusAreas: [
      "Ärendehantering via e-post och kontaktformulär",
      "Uppföljning av leveranser och reklamationer",
      "Löpande förbättring av kundupplevelsen",
    ],
  },
  {
    id: "marketing-content",
    title: "Marknadsföring & Innehåll",
    department: "Marknad",
    summary:
      "Digital marknadsföring, kampanjer, produkttexter, visuellt material och partnerrelationer som stärker Noweste.",
    focusAreas: [
      "Kampanjplanering och digital närvaro",
      "Produktpresentation och innehållsskapande",
      "Samarbeten med kreatörer och partners",
    ],
  },
  {
    id: "operations-logistics",
    title: "Logistik & Sortiment",
    department: "Drift & Inköp",
    summary:
      "Samarbete med leverantörer och fraktpartners för att säkerställa ett relevant sortiment och pålitliga leveranser.",
    focusAreas: [
      "Sortimentsplanering och produktuppföljning",
      "Orderflöde och leveranskvalitet",
      "Samarbete med leveranspartners",
    ],
  },
];

const CULTURE_PILLARS = [
  {
    number: "01",
    title: "Kunden i fokus",
    description:
      "Varje beslut utgår från hur vi skapar en enklare, tryggare och tydligare köpupplevelse för Nowestes kunder.",
  },
  {
    number: "02",
    title: "Ansvar och samarbete",
    description:
      "Vi arbetar lösningsorienterat och värdesätter tydlig kommunikation, eget driv och respekt för varandras kompetens.",
  },
  {
    number: "03",
    title: "Ständig utveckling",
    description:
      "E-handel utvecklas snabbt — vi lär oss löpande, förbättrar våra processer och välkomnar nya idéer.",
  },
];

export default function CareersClient() {
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("Alla");
  const [expandedId, setExpandedId] = useState<string | null>(
    CAREER_AREAS[0].id
  );

  const departments = [
    "Alla",
    ...Array.from(new Set(CAREER_AREAS.map((area) => area.department))),
  ];

  const filteredAreas = CAREER_AREAS.filter((area) => {
    const matchesDept =
      selectedDept === "Alla" || area.department === selectedDept;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      area.title.toLowerCase().includes(q) ||
      area.department.toLowerCase().includes(q) ||
      area.summary.toLowerCase().includes(q) ||
      area.focusAreas.some((f) => f.toLowerCase().includes(q));
    return matchesDept && matchesQuery;
  });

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
              Karriär
            </span>
          </nav>
        </div>
      </div>

      {/* High-Contrast Hero (SHEIN Careers editorial banner + search bar) */}
      <section className="bg-[#111111] text-white">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2 mb-5">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-white/80">
              Noweste
            </span>
            <span className="bg-white text-[#111111] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
              Karriär
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold uppercase tracking-tight leading-tight max-w-[820px] mx-auto">
            Var med och forma framtidens e-handel hos Noweste
          </h1>
          <p className="mt-4 text-sm sm:text-base text-white/75 max-w-[620px] mx-auto leading-relaxed">
            Utforska våra arbetsområden och skicka din ansökan eller
            spontanansökan direkt till oss.
          </p>

          {/* Search Bar (SHEIN Careers pill search pattern) */}
          <div className="mt-8 max-w-[640px] mx-auto">
            <div className="flex flex-col sm:flex-row items-stretch bg-white p-1.5 gap-1.5">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Sök arbetsområde eller kompetens..."
                  aria-label="Sök arbetsområde eller kompetens"
                  className="w-full h-11 pl-10 pr-3 text-sm text-[#222222] placeholder:text-[#888888] focus:outline-none"
                />
              </div>
              <a
                href="#areas"
                className="inline-flex items-center justify-center bg-[#222222] text-white px-7 h-11 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors shrink-0"
              >
                Utforska
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
        {/* Our Mission (SHEIN Careers OUR MISSION editorial block) */}
        <section className="max-w-[780px] mx-auto text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#666666] mb-2">
            VÅRT UPPDRAG
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#222222] mb-4">
            En enkel, tydlig och pålitlig shoppingupplevelse
          </h2>
          <p className="text-sm sm:text-[15px] text-[#555555] leading-relaxed">
            Hos Noweste bygger vi en modern e-handelsbutik för kunder i Sverige. Vi
            värdesätter engagerade personer som trivs i en digital miljö och
            vill bidra till hög kvalitet i allt från teknik och sortiment till
            kundservice och marknadsföring.
          </p>
        </section>

        {/* 3 Numbered Pillars (01-03 SHEIN Careers style) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CULTURE_PILLARS.map((pillar) => (
            <div
              key={pillar.number}
              className="border border-[#e5e5e5] bg-[#fafafa] p-6 sm:p-7"
            >
              <span className="block text-2xl font-bold text-[#222222] mb-4">
                {pillar.number}
              </span>
              <h3 className="text-base font-bold text-[#222222] mb-2">
                {pillar.title}
              </h3>
              <p className="text-sm text-[#666666] leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </section>

        {/* Career Areas & Open Opportunities */}
        <section id="areas" className="scroll-mt-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e5e5e5] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#666666] mb-1">
                KARRIÄRMÖJLIGHETER
              </p>
              <h2 className="text-2xl font-bold text-[#222222]">
                Arbetsområden &amp; lediga tjänster
              </h2>
            </div>

            {/* Department Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {departments.map((dept) => {
                const active = selectedDept === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSelectedDept(dept)}
                    className={`px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#222222] text-white"
                        : "bg-[#f5f5f5] text-[#555555] hover:bg-[#e5e5e5]"
                    }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-sm text-[#666666] leading-relaxed">
            Aktuella utannonserade tjänster publiceras här när rekrytering
            pågår. Vi tar även gärna emot spontanansökningar inom våra
            arbetsområden nedan.
          </p>

          {filteredAreas.length === 0 ? (
            <div className="border border-[#e5e5e5] bg-[#fafafa] p-8 text-center">
              <p className="text-sm font-semibold text-[#222222] mb-1">
                Inga arbetsområden matchade din sökning
              </p>
              <p className="text-xs text-[#666666] mb-4">
                Prova ett annat sökord eller visa alla områden.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedDept("Alla");
                }}
                className="text-xs font-bold uppercase tracking-wider text-[#222222] underline underline-offset-4 cursor-pointer"
              >
                Visa alla områden
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#e5e5e5] border-t border-b border-[#e5e5e5]">
              {filteredAreas.map((area) => {
                const isOpen = expandedId === area.id;
                return (
                  <div key={area.id} className="bg-white">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : area.id)}
                      className="w-full py-5 px-2 flex items-center justify-between gap-4 text-left hover:bg-[#fafafa] transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="text-base font-bold text-[#222222]">
                            {area.title}
                          </h3>
                          <span className="inline-flex items-center gap-1 bg-[#f5f5f5] px-2.5 py-0.5 text-[11px] font-semibold text-[#555555]">
                            <Briefcase className="h-3 w-3" />
                            {area.department}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#666666]">
                          {area.summary}
                        </p>
                      </div>
                      <ChevronRight
                        className={`h-5 w-5 text-[#666666] shrink-0 transition-transform ${
                          isOpen ? "rotate-90" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-2 pb-6 pt-2 space-y-4">
                        <div className="bg-[#fafafa] border border-[#e5e5e5] p-4 sm:p-5">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#222222] mb-2.5">
                            Exempel på fokusområden
                          </h4>
                          <ul className="space-y-1.5 text-sm text-[#555555]">
                            {area.focusAreas.map((focus) => (
                              <li key={focus} className="flex items-start gap-2">
                                <span className="mt-2 h-1.5 w-1.5 bg-[#222222] shrink-0" />
                                <span>{focus}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <a
                          href={`mailto:careers@noweste.com?subject=${encodeURIComponent(
                            `Intresseanmälan – ${area.title}`
                          )}`}
                          className="inline-flex items-center gap-2 bg-[#222222] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors"
                        >
                          Skicka intresseanmälan
                          <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* How to Apply */}
        <section
          id="apply"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4"
        >
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#666666]">
              ANSÖKAN
            </p>
            <h2 className="text-2xl font-bold text-[#222222]">
              Så ansöker du till Noweste
            </h2>
            <p className="text-sm text-[#555555] leading-relaxed">
              Skicka din ansökan eller spontanansökan via e-post till{" "}
              <a
                href="mailto:careers@noweste.com"
                className="font-semibold text-[#222222] underline underline-offset-2"
              >
                careers@noweste.com
              </a>{" "}
              och ange vilket område eller vilken roll du är intresserad av i
              ämnesraden.
            </p>
            <div className="border border-[#e5e5e5] bg-[#fafafa] p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#222222] mb-3">
                Bifoga gärna
              </h3>
              <ul className="space-y-2 text-sm text-[#555555]">
                <li>• CV eller sammanfattning av din erfarenhet och utbildning</li>
                <li>
                  • Kort personligt brev om vem du är och hur du vill bidra hos
                  Noweste
                </li>
                <li>
                  • Eventuell portfolio, GitHub-länk eller andra relevanta
                  arbetsprover
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 border border-[#222222] bg-[#222222] text-white p-6 sm:p-8 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">
              SPONTANANSÖKAN
            </p>
            <h3 className="text-xl font-bold">
              Intresserad av att jobba med oss?
            </h3>
            <p className="text-sm text-white/80 leading-relaxed">
              Vi hör alltid gärna från drivna personer som vill vara med och
              utveckla Noweste framåt.
            </p>
            <a
              href="mailto:careers@noweste.com?subject=Spontanans%C3%B6kan%20Noweste"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#222222] px-6 py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#f0f0f0] transition-colors w-full"
            >
              <Mail className="h-4 w-4" />
              careers@noweste.com
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
