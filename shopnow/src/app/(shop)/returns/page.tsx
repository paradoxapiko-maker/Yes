import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Mail,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Retur och reklamation",
  description:
    "Information om Nowestes ångerrätt, 30 dagars öppet köp, returprocess, återbetalningar och 3 års reklamationsrätt enligt konsumentköplagen.",
};

const TOC_ITEMS = [
  { label: "1. Ångerrätt & 30 dagars öppet köp", href: "#overview" },
  { label: "2. Så här returnerar du", href: "#process" },
  { label: "3. Returvillkor", href: "#conditions" },
  { label: "4. Återbetalning", href: "#refund" },
  { label: "5. Reklamation & tvistlösning", href: "#complaint" },
  { label: "6. Vanliga frågor", href: "#faq" },
];

const RETURN_STEPS = [
  {
    step: "1",
    title: "Anmäl din retur",
    description:
      "Logga in på ditt konto och gå till Mina beställningar, eller kontakta kundservice på support@noweste.com med ditt ordernummer och vilka varor du vill returnera.",
  },
  {
    step: "2",
    title: "Ta emot retursedel",
    description:
      "Du får en förbetald retursedel och returinstruktioner via e-post. Lägg med orderinformation i paketet så att vi kan identifiera din retur.",
  },
  {
    step: "3",
    title: "Packa varan väl",
    description:
      "Packa varan oanvänd i originalförpackning (om möjligt) med alla etiketter kvar och fäst fraktsedeln på utsidan av paketet.",
  },
  {
    step: "4",
    title: "Lämna in hos ombud",
    description:
      "Lämna in paketet hos angivet postombud eller utlämningsställe. Spara alltid inlämningskvittot tills returen och återbetalningen är slutförd.",
  },
  {
    step: "5",
    title: "Mottagning & återbetalning",
    description:
      "När vi mottagit och godkänt din retur får du en bekräftelse via e-post och återbetalningen påbörjas till samma betalningsmetod som användes vid köpet.",
  },
];

const REFUND_TABLE = [
  {
    method: "Kortbetalning (Visa / Mastercard)",
    nu75Time: "Efter mottagen & godkänd retur",
    bankTime: "Normalt 5–7 arbetsdagar (beroende på bank)",
  },
  {
    method: "Swish",
    nu75Time: "Efter mottagen & godkänd retur",
    bankTime: "Normalt 3–5 arbetsdagar",
  },
  {
    method: "Klarna",
    nu75Time: "Efter mottagen & godkänd retur",
    bankTime: "Normalt 5–10 arbetsdagar enligt Klarnas villkor",
  },
  {
    method: "Apple Pay (via Stripe)",
    nu75Time: "Efter mottagen & godkänd retur",
    bankTime: "Normalt 5–7 arbetsdagar (beroende på kortutgivare)",
  },
];

const RETURN_FAQ = [
  {
    q: "Vem betalar för returfrakten?",
    a: "Vid retur inom ramen för vår returpolicy står Noweste för returfrakten med förbetald retursedel. Vid godkänd reklamation står Noweste för samtliga kostnader.",
  },
  {
    q: "Kan jag byta en vara mot en annan storlek eller färg?",
    a: "Vi erbjuder för närvarande inte direktbyten. Returnera den ursprungliga varan och lägg en ny beställning på önskad storlek eller färg.",
  },
  {
    q: "När syns återbetalningen på mitt konto?",
    a: "Återbetalningen initieras så snart din retur har mottagits och godkänts. Beroende på betalningsmetod och din bank syns beloppet normalt inom 3–10 arbetsdagar.",
  },
  {
    q: "Hur vet jag att Noweste har mottagit min retur?",
    a: "Du får en e-postbekräftelse så snart vi har mottagit och behandlat din retur.",
  },
  {
    q: "Vad gör jag om jag fått en trasig eller felaktig vara?",
    a: "Kontakta vår kundservice på support@noweste.com så snart du upptäcker felet. Bifoga ordernummer, en kort beskrivning och gärna foton på felet så hanterar vi din reklamation.",
  },
];

export default function ReturnsPage() {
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
              Retur och reklamation
            </span>
          </nav>
        </div>
      </div>

      {/* Main Single-Column Policy Document (SHEIN Return-Policy + Refund structure) */}
      <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* Centered Header */}
        <header className="text-center border-b border-[#e5e5e5] pb-8">
          <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#222222]">
            Ångerrätt, retur och reklamation
          </h1>
          <p className="mt-2.5 text-sm text-[#666666] max-w-[680px] mx-auto">
            Här hittar du fullständig information om din ångerrätt, 30 dagars
            öppet köp, hur en retur går till, återbetalningar samt reklamation
            hos Noweste.
          </p>

          {/* Key Highlights Bar */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="border border-[#e5e5e5] bg-[#fafafa] p-4 flex items-center gap-3">
              <Clock className="h-5 w-5 text-[#222222] shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase text-[#222222]">
                  30 dagars öppet köp
                </p>
                <p className="text-xs text-[#666666]">
                  Från att du mottagit din leverans
                </p>
              </div>
            </div>
            <div className="border border-[#e5e5e5] bg-[#fafafa] p-4 flex items-center gap-3">
              <RefreshCw className="h-5 w-5 text-[#222222] shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase text-[#222222]">
                  Gratis returfrakt
                </p>
                <p className="text-xs text-[#666666]">
                  Förbetald retursedel vid retur
                </p>
              </div>
            </div>
            <div className="border border-[#e5e5e5] bg-[#fafafa] p-4 flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-[#222222] shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase text-[#222222]">
                  3 års reklamationsrätt
                </p>
                <p className="text-xs text-[#666666]">
                  Enligt svensk konsumentköplag
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Table of Contents (SHEIN policy TOC) */}
        <nav
          aria-label="Innehållsförteckning"
          className="border border-[#e5e5e5] bg-[#fafafa] p-5"
        >
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#222222] mb-3">
            Innehåll
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm">
            {TOC_ITEMS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="text-[#555555] hover:text-[#222222] hover:underline underline-offset-2 transition-colors"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Section 1: Overview (Two-track statutory + commercial) */}
        <section id="overview" className="scroll-mt-6 space-y-4">
          <h2 className="text-xl font-bold text-[#222222] border-b border-[#e5e5e5] pb-2.5">
            1. Ångerrätt &amp; 30 dagars öppet köp
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#e5e5e5] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#666666] mb-1.5">
                Lagstadgad rättighet
              </p>
              <h3 className="text-base font-bold text-[#222222] mb-2">
                14 dagars ångerrätt
              </h3>
              <p className="text-sm text-[#666666] leading-relaxed">
                Enligt distansavtalslagen har du alltid rätt att ångra ditt köp
                inom 14 dagar från den dag du mottagit varan. Du meddelar oss om
                att du vill utnyttja ångerrätten och skickar tillbaka varan i
                väsentligen oförändrat skick.
              </p>
            </div>

            <div className="border border-[#222222] bg-[#fafafa] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#007d49] mb-1.5">
                Nowestes returpolicy
              </p>
              <h3 className="text-base font-bold text-[#222222] mb-2">
                30 dagars öppet köp
              </h3>
              <p className="text-sm text-[#666666] leading-relaxed">
                Utöver din lagstadgade ångerrätt erbjuder Noweste 30 dagars öppet
                köp från mottagen leverans. Varan ska vara oanvänd, i
                originalskick med alla etiketter kvar och gärna i
                originalförpackning.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Return Process + STARTA RETUR CTA */}
        <section id="process" className="scroll-mt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e5e5e5] pb-3">
            <h2 className="text-xl font-bold text-[#222222]">
              2. Så här returnerar du
            </h2>
            <Link
              href="/orders"
              className="inline-flex items-center justify-center bg-[#222222] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors w-full sm:w-auto"
            >
              Starta retur
            </Link>
          </div>

          <ol className="space-y-4">
            {RETURN_STEPS.map((item) => (
              <li
                key={item.step}
                className="flex items-start gap-4 border border-[#e5e5e5] p-4 sm:p-5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#222222] text-white text-xs font-bold">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#222222] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#666666] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="flex items-start gap-3 border border-[#e5e5e5] bg-[#fafafa] p-4 text-xs sm:text-sm text-[#555555]">
            <AlertCircle className="h-4 w-4 text-[#222222] shrink-0 mt-0.5" />
            <p>
              <strong className="text-[#222222]">Tips:</strong> Spara alltid
              inlämningskvittot från ombudet tills vi har bekräftat att din
              retur mottagits och återbetalningen genomförts.
            </p>
          </div>
        </section>

        {/* Section 3: Return Conditions */}
        <section id="conditions" className="scroll-mt-6 space-y-4">
          <h2 className="text-xl font-bold text-[#222222] border-b border-[#e5e5e5] pb-2.5">
            3. Returvillkor
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#e5e5e5] p-5">
              <h3 className="text-sm font-bold text-[#222222] mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#007d49]" />
                Varor som kan returneras
              </h3>
              <ul className="space-y-2 text-sm text-[#666666]">
                <li>• Oanvända varor i originalskick</li>
                <li>• Produkter med samtliga etiketter och prislappar kvar</li>
                <li>• Varor i originalförpackning (om möjligt)</li>
                <li>• Returer som anmäls inom 30 dagar från leverans</li>
              </ul>
            </div>

            <div className="border border-[#e5e5e5] p-5">
              <h3 className="text-sm font-bold text-[#222222] mb-3 flex items-center gap-2">
                <XCircle className="h-4 w-4 text-[#cc2936]" />
                Undantag från returrätt
              </h3>
              <ul className="space-y-2 text-sm text-[#666666]">
                <li>
                  • Öppnade hygienartiklar (t.ex. underkläder och baddräkter)
                </li>
                <li>• Öppnade smycken och örhängen</li>
                <li>• Personanpassade eller specialbeställda varor</li>
                <li>• Presentkort och digitala produkter</li>
                <li>• Varor som skadats eller smutsats ner vid användning</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 4: Refund Table (SHEIN refund-a-1614 solid black header table) */}
        <section id="refund" className="scroll-mt-6 space-y-4">
          <h2 className="text-xl font-bold text-[#222222] border-b border-[#e5e5e5] pb-2.5">
            4. Återbetalning
          </h2>
          <p className="text-sm text-[#666666] leading-relaxed">
            Så snart din retur har kommit in till oss och kontrollerats
            återbetalas beloppet automatiskt till samma betalningsmetod som
            användes vid köptillfället.
          </p>

          <div className="overflow-x-auto border border-[#e5e5e5]">
            <table className="w-full min-w-[540px] border-collapse text-sm">
              <thead>
                <tr className="bg-[#222222] text-white text-left">
                  <th className="py-3.5 px-4 font-bold border-r border-white/15">
                    Betalningsmetod
                  </th>
                  <th className="py-3.5 px-4 font-bold border-r border-white/15">
                    Noweste hantering
                  </th>
                  <th className="py-3.5 px-4 font-bold">
                    Beräknad återbetalningstid
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e5]">
                {REFUND_TABLE.map((row) => (
                  <tr key={row.method} className="bg-white">
                    <td className="py-3.5 px-4 font-semibold text-[#222222] border-r border-[#e5e5e5]">
                      {row.method}
                    </td>
                    <td className="py-3.5 px-4 text-[#666666] border-r border-[#e5e5e5]">
                      {row.nu75Time}
                    </td>
                    <td className="py-3.5 px-4 text-[#222222]">
                      {row.bankTime}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-[#666666] leading-relaxed">
            * Återbetalningstiden räknas från det att vi har mottagit och
            godkänt din retur. Handläggningstiden hos respektive bank eller
            betaltjänst kan påverka när beloppet syns på ditt konto.
          </p>
        </section>

        {/* Section 5: Reklamation & ARN */}
        <section id="complaint" className="scroll-mt-6 space-y-4">
          <h2 className="text-xl font-bold text-[#222222] border-b border-[#e5e5e5] pb-2.5">
            5. Reklamation &amp; tvistlösning
          </h2>
          <p className="text-sm text-[#555555] leading-relaxed">
            Om du har mottagit en vara som är felaktig eller skadad har du rätt
            att reklamera den i 3 år från köptillfället enligt svensk
            konsumentköplag. Reklamation bör göras inom skälig tid efter att du
            upptäckt felet.
          </p>

          <div className="border border-[#e5e5e5] bg-[#fafafa] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#222222]">
              Så gör du en reklamation:
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#555555]">
              <li>
                Skicka e-post till{" "}
                <a
                  href="mailto:support@noweste.com"
                  className="font-semibold text-[#222222] underline underline-offset-2"
                >
                  support@noweste.com
                </a>{" "}
                och ange ditt ordernummer.
              </li>
              <li>
                Beskriv felet eller skadan och bifoga gärna tydliga bilder på
                produkten (och emballaget vid transportskada).
              </li>
              <li>
                Vi återkommer med besked om hur vi går vidare. Vid godkänd
                reklamation står Noweste för alla kostnader och du har rätt till
                avhjälpande, omleverans, prisavdrag eller hävning enligt
                konsumentköplagen.
              </li>
            </ol>
          </div>

          <p className="text-xs sm:text-sm text-[#666666] leading-relaxed">
            <strong className="text-[#222222]">Tvistlösning:</strong> Vid en
            eventuell tvist som vi inte lyckas lösa tillsammans kan du vända dig
            till{" "}
            <a
              href="https://www.arn.se"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#222222] underline underline-offset-2"
            >
              Allmänna reklamationsnämnden (ARN)
            </a>{" "}
            eller EU-kommissionens plattform för tvistlösning online (
            <a
              href="https://ec.europa.eu/consumers/odr"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#222222] underline underline-offset-2"
            >
              ec.europa.eu/consumers/odr
            </a>
            ).
          </p>
        </section>

        {/* Section 6: FAQ */}
        <section id="faq" className="scroll-mt-6 space-y-4">
          <h2 className="text-xl font-bold text-[#222222] border-b border-[#e5e5e5] pb-2.5">
            6. Vanliga frågor om returer
          </h2>
          <div className="divide-y divide-[#e5e5e5] border-b border-[#e5e5e5]">
            {RETURN_FAQ.map((item) => (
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
          <div>
            <h2 className="text-base font-bold text-[#222222]">
              Behöver du hjälp med en retur eller reklamation?
            </h2>
            <p className="text-xs sm:text-sm text-[#666666] mt-1">
              Kontakta vår kundservice så hjälper vi dig vidare.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <a
              href="mailto:support@noweste.com"
              className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors flex-1 sm:flex-none"
            >
              <Mail className="h-4 w-4" />
              support@noweste.com
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center border border-[#222222] bg-white text-[#222222] px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-[#fafafa] transition-colors flex-1 sm:flex-none"
            >
              Kontakta oss
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
