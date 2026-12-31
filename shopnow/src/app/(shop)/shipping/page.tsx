import Link from "next/link";
import {
  Check,
  ChevronRight,
  Clock,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Fraktinformation",
  description:
    "Information om Nowestes leveransalternativ, leveranstider, fraktpriser och spårning inom Sverige. Fri standardfrakt vid beställning över 390 kr.",
};

const SHIPPING_METHODS = [
  {
    name: "Standardfrakt",
    subtitle: "Spårbar leverans till ombud eller brevlåda",
    deliveryTime: "2–4 arbetsdagar",
    tiers: [
      { condition: "Beställning under 390 kr", price: "49 kr", highlight: false },
      { condition: "Beställning från 390 kr", price: "GRATIS", highlight: true },
    ],
  },
  {
    name: "Expressfrakt",
    subtitle: "Prioriterad hantering och snabb leverans",
    deliveryTime: "1–2 arbetsdagar",
    tiers: [
      { condition: "Alla beställningar", price: "129 kr", highlight: false },
    ],
  },
];

const DELIVERY_PARTNERS = [
  { name: "PostNord", logo: "/postnord-logo.svg" },
  { name: "DB Schenker", logo: "/dbschenker-logo.svg" },
  { name: "DHL", logo: "/dhl-logo.svg" },
  { name: "Early Bird", logo: "/earlybird-logo.svg" },
];

const TRACKING_STEPS = [
  {
    step: "1",
    title: "Orderbekräftelse",
    description:
      "Direkt efter genomförd betalning får du en orderbekräftelse via e-post med ditt ordernummer.",
  },
  {
    step: "2",
    title: "Ordern packas och skickas",
    description:
      "Din beställning hanteras och överlämnas till valt fraktbolag. Du kan följa statusen direkt under Mina beställningar.",
  },
  {
    step: "3",
    title: "Avisering & spårning",
    description:
      "Alla leveranser är spårbara. Du får avisering när paketet är på väg och när det finns att hämta ut eller levereras.",
  },
  {
    step: "4",
    title: "Utlämning eller hemleverans",
    description:
      "Hämta ut paketet hos ombud med giltig legitimation eller ta emot leveransen vid angiven adress.",
  },
];

const SHIPPING_FAQ = [
  {
    q: "När får jag fri frakt?",
    a: "Du får fri standardfrakt när ditt ordervärde uppgår till minst 390 kr. Fri frakt aktiveras automatiskt i kassan.",
  },
  {
    q: "Hur spårar jag min beställning?",
    a: "Logga in på ditt konto och gå till Mina beställningar för att se aktuell order- och leveransstatus. Du får även uppdateringar via e-post.",
  },
  {
    q: "Kan jag ändra leveransadress efter att jag lagt min beställning?",
    a: "Kontakta kundservice på support@noweste.com så snart som möjligt med ditt ordernummer. Så länge beställningen inte har skickats kan vi hjälpa dig att uppdatera adressen.",
  },
  {
    q: "Hur länge ligger mitt paket kvar hos ombud?",
    a: "Paket som levereras till ombud ligger normalt kvar i 14 dagar. Om paketet inte hämtas ut returneras det till oss.",
  },
  {
    q: "Levererar Noweste utanför Sverige?",
    a: "För närvarande levererar Noweste inom Sverige. Aktuella leveransalternativ och fraktkostnader visas alltid i kassan innan du slutför ditt köp.",
  },
  {
    q: "Vad gör jag om min leverans är försenad eller skadad?",
    a: "Kontrollera först spårningsstatus under Mina beställningar. Om paketet är försenat eller skadat, kontakta vår kundservice på support@noweste.com med ditt ordernummer så hjälper vi dig.",
  },
];

export default function ShippingPage() {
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
              Fraktinformation
            </span>
          </nav>
        </div>
      </div>

      {/* Main Single-Column Policy Layout (SHEIN Shipping-Info-a-280 structure) */}
      <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Centered Header */}
        <header className="text-center border-b border-[#e5e5e5] pb-8">
          <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#222222]">
            Fraktinformation
          </h1>
          <p className="mt-2.5 text-sm text-[#666666]">
            Leveransalternativ, beräknade leveranstider och fraktvillkor för
            beställningar hos Noweste
          </p>
          <p className="mt-2 text-xs font-semibold text-[#007d49]">
            Fri standardfrakt vid beställning från 390 kr · Spårbar leverans
            ingår alltid
          </p>
        </header>

        {/* Country / Region Bar (SHEIN Plats bar) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border border-[#e5e5e5] bg-[#fafafa] px-5 py-3.5 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#222222]" />
            <span className="text-[#666666]">Leveransland:</span>
            <span className="font-bold text-[#222222]">Sverige</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#666666]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#007d49]" />
              Alla priser inkl. moms
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#222222]" />
              Spårbar frakt
            </span>
          </div>
        </div>

        {/* 3-Column Shipping Rate Table (SHEIN exact table pattern) */}
        <section>
          <h2 className="text-lg font-bold text-[#222222] mb-4">
            Leveransmetoder och kostnader
          </h2>

          <div className="overflow-x-auto border border-[#e5e5e5]">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-left">
                  <th className="py-3.5 px-4 font-bold text-[#222222] border-r border-[#e5e5e5]">
                    Leveransmetod
                  </th>
                  <th className="py-3.5 px-4 font-bold text-[#222222] border-r border-[#e5e5e5]">
                    Beräknad leveranstid
                  </th>
                  <th className="py-3.5 px-4 font-bold text-[#222222]">
                    Kostnad
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e5]">
                {SHIPPING_METHODS.map((method) => (
                  <tr key={method.name} className="align-top">
                    <td className="py-4 px-4 border-r border-[#e5e5e5]">
                      <p className="font-bold text-[#222222]">{method.name}</p>
                      <p className="text-xs text-[#666666] mt-1">
                        {method.subtitle}
                      </p>
                    </td>
                    <td className="py-4 px-4 border-r border-[#e5e5e5] text-[#444444]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#222222]">
                        <Clock className="h-3.5 w-3.5 text-[#666666]" />
                        {method.deliveryTime}
                      </span>
                      <p className="text-xs text-[#666666] mt-1">
                        Räknas i helgfria vardagar
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        {method.tiers.map((tier) => (
                          <div
                            key={tier.condition}
                            className="flex items-center justify-between gap-4 text-xs sm:text-sm"
                          >
                            <span className="text-[#666666]">
                              {tier.condition}
                            </span>
                            <span
                              className={
                                tier.highlight
                                  ? "font-bold text-[#007d49]"
                                  : "font-semibold text-[#222222]"
                              }
                            >
                              {tier.price}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-xs text-[#666666] leading-relaxed">
            * Beräknad leveranstid och exakt fraktkostnad visas alltid i kassan
            innan du bekräftar din beställning. Leveranstider avser helgfria
            vardagar (måndag–fredag). Vid hög belastning, kampanjperioder eller
            leverans till avlägsna postnummer kan leveranstiden avvika något.
          </p>
        </section>

        {/* Delivery Partners */}
        <section className="border border-[#e5e5e5] bg-[#fafafa] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#222222] mb-1">
                Våra leveranspartners
              </h2>
              <p className="text-xs sm:text-sm text-[#666666]">
                Vi samarbetar med etablerade transportörer för trygga och
                spårbara leveranser inom Sverige.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {DELIVERY_PARTNERS.map((partner) => (
                <span
                  key={partner.name}
                  className="inline-flex items-center justify-center border border-[#e5e5e5] bg-white px-3.5 py-2 text-xs font-semibold text-[#222222]"
                >
                  {partner.name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Tracking & Order Flow */}
        <section>
          <h2 className="text-lg font-bold text-[#222222] mb-5">
            Så fungerar leveransen och spårningen
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TRACKING_STEPS.map((item) => (
              <div
                key={item.step}
                className="border border-[#e5e5e5] bg-white p-5"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center bg-[#222222] text-white text-xs font-bold mb-3">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-[#222222] mb-1.5">
                  {item.title}
                </h3>
                <p className="text-xs text-[#666666] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border border-[#e5e5e5] bg-[#fafafa] p-4 text-sm">
            <div className="flex items-center gap-2.5 text-[#444444]">
              <Package className="h-4 w-4 text-[#222222] shrink-0" />
              <span>
                Vill du se aktuell status på en pågående leverans? Gå direkt
                till dina beställningar.
              </span>
            </div>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1.5 bg-[#222222] text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors shrink-0"
            >
              Mina beställningar
            </Link>
          </div>
        </section>

        {/* Policy Details */}
        <section className="space-y-4 border-t border-[#e5e5e5] pt-8 text-sm text-[#555555] leading-relaxed">
          <h2 className="text-lg font-bold text-[#222222]">
            Viktiga frakt- och leveransvillkor
          </h2>
          <div className="space-y-3">
            <p>
              <strong className="text-[#222222]">Leveransområde:</strong> Noweste
              levererar inom Sverige till den leveransadress eller det
              utlämningsställe som anges vid beställningen.
            </p>
            <p>
              <strong className="text-[#222222]">
                Kontrollera leveransuppgifter:
              </strong>{" "}
              Se till att namn, adress, postnummer, e-post och mobilnummer
              stämmer vid kassan så att aviseringar och leverans når fram utan
              fördröjning.
            </p>
            <p>
              <strong className="text-[#222222]">Ej uthämtade paket:</strong>{" "}
              Paket hos ombud ligger normalt kvar i 14 dagar. Om paketet inte
              hämtas ut i tid skickas det tillbaka till oss. Se våra{" "}
              <Link
                href="/terms"
                className="text-[#222222] underline underline-offset-2 hover:opacity-70"
              >
                användarvillkor
              </Link>{" "}
              och{" "}
              <Link
                href="/returns"
                className="text-[#222222] underline underline-offset-2 hover:opacity-70"
              >
                retur- och reklamationsvillkor
              </Link>{" "}
              för fullständiga detaljer.
            </p>
            <p>
              <strong className="text-[#222222]">Transportskador:</strong> Om
              paketet eller innehållet är skadat vid leverans, dokumentera
              skadan med foto och kontakta vår kundservice snarast möjligt.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-[#e5e5e5] pt-8">
          <h2 className="text-lg font-bold text-[#222222] mb-4">
            Vanliga frågor om frakt
          </h2>
          <div className="border-t border-[#e5e5e5] divide-y divide-[#e5e5e5]">
            {SHIPPING_FAQ.map((item) => (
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

        {/* Support Footer Strip */}
        <section className="border border-[#e5e5e5] bg-[#f6f6f6] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Truck className="h-5 w-5 text-[#222222] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-[#222222]">
                Har du frågor om din leverans?
              </h2>
              <p className="text-xs sm:text-sm text-[#666666] mt-1">
                Vår kundservice hjälper dig gärna med leverans- och
                spårningsfrågor.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center bg-[#222222] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors flex-1 sm:flex-none"
            >
              Kontakta oss
            </Link>
            <Link
              href="/returns"
              className="inline-flex items-center justify-center border border-[#222222] bg-white text-[#222222] px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-[#fafafa] transition-colors flex-1 sm:flex-none"
            >
              Retur &amp; reklamation
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
