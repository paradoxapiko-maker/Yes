import Link from "next/link";
import { FileText, Scale, Shield, Package, CreditCard, RefreshCw, AlertTriangle, ArrowRight } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Användarvillkor | Noweste",
  description: "Läs våra användarvillkor för köp och användning av Noweste e-handelsplattform.",
};

export default function TermsPage() {
  const lastUpdated = "2024-01-15";

  return (
    <div className="min-h-screen bg-[#fafafa]">
      
      {/* Hero - Simple Banner */}
      <div className="bg-white border-b border-[#e5e5e5]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
          <h1 className="text-2xl font-bold text-[#222]">Användarvillkor</h1>
          <p className="text-sm text-[#666] mt-2">
            Senast uppdaterad: {new Date(lastUpdated).toLocaleDateString("sv-SE", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
        <div className="grid lg:grid-cols-[300px_1fr] gap-6">
          
          {/* Sidebar */}
          <aside className="lg:sticky lg:top-4 h-fit">
            <nav className="bg-white rounded-lg border border-[#e5e5e5] overflow-hidden">
              <div className="p-4 border-b border-[#e5e5e5]">
                <h2 className="font-bold text-[#222]">Innehåll</h2>
              </div>
              <ul className="divide-y divide-[#e5e5e5]">
                {[
                  { label: "Allmänna villkor", href: "#general" },
                  { label: "Avtal & Registrering", href: "#registration" },
                  { label: "Beställningar", href: "#orders" },
                  { label: "Priser & Betalning", href: "#payment" },
                  { label: "Leverans", href: "#delivery" },
                  { label: "Ångerrätt", href: "#withdrawal" },
                  { label: "Garanti & Reklamation", href: "#warranty" },
                  { label: "Ansvarsbegränsning", href: "#liability" },
                  { label: "Personuppgifter", href: "#privacy" },
                  { label: "Tvister", href: "#disputes" },
                ].map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="flex items-center justify-between px-4 py-3 text-sm text-[#666] hover:text-[#e8485a] hover:bg-[#fafafa] transition-colors"
                    >
                      {item.label}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Quick Links */}
            <div className="mt-4 bg-white rounded-lg border border-[#e5e5e5] p-4">
              <h3 className="font-bold text-[#222] mb-4">Relaterade dokument</h3>
              <div className="space-y-2">
                <Link href="/privacy" className="block text-sm text-[#e8485a] hover:underline">
                  → Integritetspolicy
                </Link>
                <Link href="/cookies" className="block text-sm text-[#e8485a] hover:underline">
                  → Cookiepolicy
                </Link>
                <Link href="/returns" className="block text-sm text-[#e8485a] hover:underline">
                  → Retur & Reklamation
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="space-y-6">
            
            {/* Introduction */}
            <section className="bg-white rounded-lg border border-[#e5e5e5] p-6">
              <div className="flex items-start gap-3 mb-4">
                <FileText className="h-6 w-6 text-[#e8485a] flex-shrink-0 mt-1" />
                <div>
                  <h2 className="text-xl font-bold text-[#222] mb-2">Välkommen till Noweste</h2>
                  <p className="text-sm text-[#666] leading-relaxed">
                    Dessa användarvillkor ("Villkoren") reglerar din användning av Nowestes e-handelsplattform 
                    och köp av produkter. Genom att använda vår webbplats och göra en beställning accepterar 
                    du dessa villkor.
                  </p>
                </div>
              </div>
              
              <div className="bg-[#fff7e6] border border-[#ffd966] rounded-lg p-4">
                <p className="text-sm text-[#666]">
                  <strong className="text-[#222]">Viktigt:</strong> Läs noga igenom dessa villkor innan du 
                  gör en beställning. Om du inte accepterar villkoren ska du inte använda vår tjänst eller 
                  göra några köp.
                </p>
              </div>
            </section>

            {/* General Terms */}
            <section id="general" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">1. Allmänna villkor</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">1.1 Parter</h3>
                  <p>
                    Dessa villkor utgör ett avtal mellan dig som kund ("Köparen") och Noweste AB, org.nr 
                    123456-7890, Drottninggatan 1, 111 51 Stockholm ("Säljaren" eller "Noweste").
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">1.2 Tillämpning</h3>
                  <p>
                    Dessa villkor gäller för alla köp som görs via Nowestes webbplats (www.noweste.com). 
                    Villkoren kompletteras av svensk lag, särskilt konsumentköplagen (1990:932) och 
                    distansavtalslagen (2005:59).
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">1.3 Ändringar av villkor</h3>
                  <p>
                    Noweste förbehåller sig rätten att när som helst ändra dessa villkor. Ändrade villkor 
                    börjar gälla vid publicering på webbplatsen. För redan genomförda köp gäller de villkor 
                    som var aktuella vid köptillfället.
                  </p>
                </div>
              </div>
            </section>

            {/* Registration */}
            <section id="registration" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">2. Avtal & Registrering</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">2.1 Användarkonto</h3>
                  <p>
                    För att kunna göra köp kan du välja att skapa ett användarkonto. Vid registrering ska 
                    du lämna korrekta och fullständiga uppgifter. Du ansvarar för att hålla dina 
                    inloggningsuppgifter säkra och för all aktivitet som sker via ditt konto.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">2.2 Ålderskrav</h3>
                  <p>
                    För att handla på Noweste måste du vara minst 18 år gammal eller ha vårdnadshavares 
                    tillstånd. Genom att göra en beställning intygar du att du uppfyller detta ålderskrav.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">2.3 Rätt att neka tjänsten</h3>
                  <p>
                    Noweste förbehåller sig rätten att neka eller avsluta en användares tillgång till 
                    tjänsten vid misstanke om missbruk, bedrägeri eller brott mot dessa villkor.
                  </p>
                </div>
              </div>
            </section>

            {/* Orders */}
            <section id="orders" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">3. Beställningar</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">3.1 Beställningsprocess</h3>
                  <p>
                    När du lägger en beställning utgör detta ett bindande erbjudande om köp. Beställningen 
                    är bindande när du har genomfört betalningen och fått en orderbekräftelse via e-post. 
                    Orderbekräftelsen utgör kvitto på ditt köp.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">3.2 Produktinformation</h3>
                  <p>
                    Vi strävar efter att ge så korrekta produktbeskrivningar och bilder som möjligt. 
                    Färger kan dock variera beroende på din skärm. Eventuella fel i produktbeskrivningar 
                    berättigar inte automatiskt till prisavdrag eller hävning av köp, men ger rätt till 
                    reklamation enligt konsumentköplagen.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">3.3 Tillgänglighet</h3>
                  <p>
                    Alla produkter säljs i mån av tillgång. Om en produkt inte finns i lager efter att 
                    beställning lagts kontaktar vi dig för att erbjuda alternativ eller återbetalning.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">3.4 Avbokning</h3>
                  <p>
                    Du kan avboka din beställning kostnadsfritt fram till dess att den har skickats. 
                    Kontakta vår kundservice på support@noweste.com för avbokning. Efter att paketet 
                    skickats gäller ångerrätten enligt punkt 6.
                  </p>
                </div>
              </div>
            </section>

            {/* Payment */}
            <section id="payment" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">4. Priser & Betalning</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">4.1 Priser</h3>
                  <p>
                    Alla priser på webbplatsen anges i svenska kronor (SEK) och inkluderar lagstadgad 
                    moms (25% eller 12% beroende på produktkategori). Fraktkostnader tillkommer och 
                    anges tydligt före slutförande av köp.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">4.2 Prisändringar</h3>
                  <p>
                    Vi förbehåller oss rätten att ändra priser utan förvarning. Priset som gäller är 
                    det som visas vid köptillfället. Eventuella felaktiga priser som beror på tekniska 
                    fel berättigar inte till köp till det felaktiga priset.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">4.3 Betalningsmetoder</h3>
                  <p>
                    Vi accepterar följande betalmetoder: Visa, Mastercard, Swish och Klarna. All 
                    betalningsinformation krypteras med SSL-teknik. Vi sparar inte dina kortuppgifter.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">4.4 Betalning</h3>
                  <p>
                    Betalning ska ske i samband med beställning. Vid kortbetalning reserveras beloppet 
                    direkt och dras när varan skickas. Vid Klarna-betalning gäller Klarnas villkor. 
                    Om betalning inte kan genomföras avbryts beställningen.
                  </p>
                </div>
              </div>
            </section>

            {/* Delivery */}
            <section id="delivery" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">5. Leverans</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">5.1 Leveransområde</h3>
                  <p>
                    Vi levererar för närvarande endast inom Sverige. Leverans sker till den adress du 
                    angett vid beställning eller till valt utlämningsställe.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">5.2 Leveranstid</h3>
                  <p>
                    Normal leveranstid är 2-4 vardagar för PostNord utlämningsställe, 1-3 vardagar för 
                    DB Schenker hemleverans. Exakt leveranstid anges vid kassan. Leveranstiden räknas 
                    från det att beställningen bekräftats och betalning registrerats.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">5.3 Försenad leverans</h3>
                  <p>
                    Om leveransen försenas utöver angiven leveranstid ska du kontakta oss. Vid väsentlig 
                    försening har du rätt att häva köpet och få pengarna tillbaka enligt konsumentköplagen.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">5.4 Riskövergång</h3>
                  <p>
                    Risken för varan övergår till dig när du eller den du utsett tagit emot varan. 
                    För paket som inte hämtas ut inom 14 dagar returneras de till oss och du debiteras 
                    för returfrakt.
                  </p>
                </div>
              </div>
            </section>

            {/* Withdrawal */}
            <section id="withdrawal" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">6. Ångerrätt</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">6.1 Öppet köp</h3>
                  <p>
                    Enligt distansavtalslagen har du 30 dagars ångerrätt från det att du mottagit varan. 
                    För att utnyttja ångerrätten måste du meddela oss om detta och returnera varan i 
                    väsentligen oförändrat skick.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">6.2 Returprocess</h3>
                  <p>
                    Retur ska anmälas via ditt konto eller vår kundservice. Du får då en retursedel som 
                    ska medfölja paketet. Varan ska returneras i originalförpackning med alla delar och 
                    etiketter intakta. Vi står för returfrakt.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">6.3 Undantag från ångerrätt</h3>
                  <p>
                    Ångerrätten gäller inte för hygienartiklar som öppnats, personanpassade varor, 
                    förseglad ljudupptagning eller datorprogram som har öppnats, eller lösnummer av 
                    tidningar och tidskrifter.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">6.4 Återbetalning</h3>
                  <p>
                    När vi mottagit och godkänt returen återbetalas pengarna inom 5-7 arbetsdagar till 
                    samma betalmetod som användes vid köpet. Eventuell fraktkostnad återbetalas ej vid 
                    ångerrätt.
                  </p>
                </div>
              </div>
            </section>

            {/* Warranty */}
            <section id="warranty" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">7. Garanti & Reklamation</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">7.1 Garanti</h3>
                  <p>
                    Enligt konsumentköplagen har du rätt att reklamera fel på produkten i 3 år från köpet. 
                    För att få reklamationen godkänd måste felet ha funnits vid leverans och du måste kunna 
                    visa att felet inte beror på felaktig användning.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">7.2 Reklamationsprocess</h3>
                  <p>
                    Vid reklamation ska du kontakta vår kundservice på support@noweste.com med beskrivning 
                    och bilder på felet samt ordernummer. Vi står för alla kostnader vid godkänd reklamation.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">7.3 Åtgärder vid fel</h3>
                  <p>
                    Vid godkänd reklamation har du rätt till: 1) Avhjälpande (reparation), 2) Omleverans 
                    (ny vara), 3) Prisavdrag, eller 4) Hävning (pengarna tillbaka). Valet mellan dessa 
                    alternativ sker enligt konsumentköplagens bestämmelser.
                  </p>
                </div>
              </div>
            </section>

            {/* Liability */}
            <section id="liability" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">8. Ansvarsbegränsning</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">8.1 Force majeure</h3>
                  <p>
                    Noweste ansvarar inte för förseningar eller utebliven leverans som beror på 
                    omständigheter utanför vår kontroll, såsom naturkatastrofer, krig, strejk, 
                    myndighetsbeslut eller liknande.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">8.2 Ansvarsbegränsning</h3>
                  <p>
                    Nowestes ansvar är begränsat till direkta skador som uppstått på grund av vårt 
                    avtalsbrott eller vår vårdslöshet. Vi ansvarar inte för indirekta skador såsom 
                    förlorad vinst eller annan indirekt förlust.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">8.3 Tredjepartslänkar</h3>
                  <p>
                    Vår webbplats kan innehålla länkar till tredjepartssajter. Noweste ansvarar inte 
                    för innehållet på dessa sajter eller för eventuella skador som uppstår vid användning 
                    av dem.
                  </p>
                </div>
              </div>
            </section>

            {/* Privacy */}
            <section id="privacy" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">9. Personuppgifter</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">9.1 Behandling av personuppgifter</h3>
                  <p>
                    Noweste behandlar dina personuppgifter i enlighet med GDPR och vår integritetspolicy. 
                    De uppgifter du lämnar vid beställning används för att fullfölja avtalet och förbättra 
                    vår service.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">9.2 Dina rättigheter</h3>
                  <p>
                    Du har rätt att få information om vilka uppgifter vi har om dig, rätt till rättelse, 
                    radering och dataportabilitet. För mer information, se vår{" "}
                    <Link href="/privacy" className="text-[#e8485a] hover:underline">
                      integritetspolicy
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </section>

            {/* Disputes */}
            <section id="disputes" className="bg-white rounded-lg border border-[#e5e5e5] p-6 scroll-mt-4">
              <h2 className="text-xl font-bold text-[#222] mb-4">10. Tvister</h2>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#222] mb-2">10.1 Tillämplig lag</h3>
                  <p>
                    Dessa villkor och alla tvister som uppstår i anslutning till dem regleras av svensk 
                    rätt, med undantag för dess lagvalsregler.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">10.2 Tvistlösning</h3>
                  <p>
                    Vid tvister ska vi i första hand försöka lösa dessa i samförstånd. Om vi inte når en 
                    överenskommelse kan du vända dig till Allmänna reklamationsnämnden (ARN) för en 
                    rekommendation om hur tvisten ska lösas.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">10.3 Allmänna reklamationsnämnden</h3>
                  <div className="bg-[#fafafa] rounded-lg p-4 mt-2">
                    <p className="mb-2">
                      <strong className="text-[#222]">Allmänna reklamationsnämnden (ARN)</strong>
                    </p>
                    <p>Box 174, 101 23 Stockholm</p>
                    <p>Telefon: 08-508 860 00</p>
                    <p>Webbplats: www.arn.se</p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-2">10.4 EU:s tvistlösningsplattform</h3>
                  <p>
                    EU-kommissionen tillhandahåller en plattform för tvistlösning online (ODR) som du 
                    hittar på{" "}
                    <a 
                      href="https://ec.europa.eu/consumers/odr" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[#e8485a] hover:underline"
                    >
                      ec.europa.eu/consumers/odr
                    </a>
                    .
                  </p>
                </div>
              </div>
            </section>

            {/* Contact Information */}
            <section className="bg-white rounded-lg border border-[#e5e5e5] p-6">
              <h2 className="text-xl font-bold text-[#222] mb-4">Kontaktuppgifter</h2>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-semibold text-[#222]">Noweste AB</p>
                  <p className="text-[#666]">Organisationsnummer: 123456-7890</p>
                  <p className="text-[#666]">Drottninggatan 1, 111 51 Stockholm</p>
                </div>
                <div className="border-t border-[#e5e5e5] pt-3">
                  <p className="text-[#666]">E-post: support@noweste.com</p>
                  <p className="text-[#666]">Telefon: 010-123 45 67</p>
                  <p className="text-[#666]">Webbplats: www.noweste.com</p>
                </div>
              </div>
            </section>

            {/* Help CTA */}
            <section className="bg-gradient-to-r from-[#e8485a] to-[#d43d4f] rounded-lg p-8 text-white">
              <h3 className="text-xl font-bold mb-2">Frågor om villkoren?</h3>
              <p className="text-sm text-white/90 mb-6">
                Kontakta vår kundservice om du har frågor eller behöver förtydligande
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-[#e8485a] rounded-lg font-semibold hover:bg-white/90 transition-colors text-sm"
                >
                  Kontakta oss
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/faq"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white/10 backdrop-blur-sm text-white rounded-lg font-semibold hover:bg-white/20 transition-colors border border-white/20 text-sm"
                >
                  Till FAQ
                </Link>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}
