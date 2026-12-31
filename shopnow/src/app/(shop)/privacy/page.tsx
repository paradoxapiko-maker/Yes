'use client';

import { Shield, Lock, Eye, Users, Database, Mail, FileText, AlertCircle } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Header Banner */}
      <div className="bg-white border-b border-[#e5e5e5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8 text-[#e8485a]" />
            <h1 className="text-2xl font-bold text-[#222]">Integritetspolicy</h1>
          </div>
          <p className="text-sm text-[#666]">
            Senast uppdaterad: {new Date().toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
          
          {/* Sidebar */}
          <aside className="lg:sticky lg:top-4 h-fit">
            <div className="bg-white border border-[#e5e5e5] rounded-lg p-6">
              <h3 className="font-semibold text-[#222] mb-4">Innehåll</h3>
              <nav className="space-y-2">
                <a href="#intro" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Introduktion
                </a>
                <a href="#personuppgiftsansvarig" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Personuppgiftsansvarig
                </a>
                <a href="#vilka-uppgifter" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Vilka uppgifter samlar vi in?
                </a>
                <a href="#hur-samlar" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Hur samlar vi in uppgifter?
                </a>
                <a href="#andam" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Ändamål och rättslig grund
                </a>
                <a href="#delning" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Delning av uppgifter
                </a>
                <a href="#tredjeland" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Överföring till tredjeland
                </a>
                <a href="#lagringstid" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Lagringstid
                </a>
                <a href="#dina-rattigheter" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Dina rättigheter
                </a>
                <a href="#cookies" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Cookies
                </a>
                <a href="#sakerhet" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Säkerhet
                </a>
                <a href="#barn" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Barn och unga
                </a>
                <a href="#andringar" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Ändringar
                </a>
                <a href="#kontakt" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Kontakta oss
                </a>
              </nav>
            </div>

            {/* Quick Info */}
            <div className="bg-[#fff5f6] border border-[#e8485a]/20 rounded-lg p-6 mt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#e8485a] flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-[#222] text-sm mb-2">Viktigt att veta</h4>
                  <p className="text-xs text-[#666] leading-relaxed">
                    Vi säljer aldrig dina personuppgifter till tredje part. 
                    Du har alltid rätt att få information om och radera dina uppgifter.
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Card */}
            <div className="bg-white border border-[#e5e5e5] rounded-lg p-6 mt-6">
              <h4 className="font-semibold text-[#222] mb-3">Dataskyddskontakt</h4>
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <Mail className="w-4 h-4 text-[#666] flex-shrink-0 mt-0.5" />
                  <a href="mailto:privacy@noweste.com" className="text-sm text-[#e8485a] hover:underline">
                    privacy@noweste.com
                  </a>
                </div>
                <p className="text-xs text-[#666]">
                  Kontakta oss om du har frågor om hur vi hanterar dina personuppgifter.
                </p>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main>
            
            {/* Introduction */}
            <section id="intro" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Shield className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Introduktion</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  På Noweste värnar vi om din integritet och skyddet av dina personuppgifter. 
                  Denna integritetspolicy förklarar hur vi samlar in, använder, delar och skyddar 
                  dina personuppgifter när du besöker vår webbplats och använder våra tjänster.
                </p>
                <p>
                  Vi behandlar dina personuppgifter i enlighet med Dataskyddsförordningen (GDPR) 
                  och annan tillämplig dataskyddslagstiftning. Genom att använda våra tjänster 
                  godkänner du behandlingen av dina personuppgifter enligt denna policy.
                </p>
                <p>
                  Vi rekommenderar att du läser igenom hela policyn för att förstå dina rättigheter 
                  och hur vi arbetar med dataskydd.
                </p>
              </div>
            </section>

            {/* Personuppgiftsansvarig */}
            <section id="personuppgiftsansvarig" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Users className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Personuppgiftsansvarig</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Personuppgiftsansvarig för behandlingen av dina personuppgifter är:
                </p>
                <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                  <p className="font-semibold text-[#222] mb-2">Noweste AB</p>
                  <p>Organisationsnummer: 559876-1234</p>
                  <p>Adress: Modevägen 123, 114 51 Stockholm, Sverige</p>
                  <p>E-post: <a href="mailto:privacy@noweste.com" className="text-[#e8485a] hover:underline">privacy@noweste.com</a></p>
                  <p>Telefon: 08-123 456 78</p>
                </div>
                <p>
                  Om du har frågor om hur vi behandlar dina personuppgifter eller vill utöva 
                  dina rättigheter, är du välkommen att kontakta oss på ovanstående kontaktuppgifter.
                </p>
              </div>
            </section>

            {/* Vilka uppgifter samlar vi in */}
            <section id="vilka-uppgifter" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Database className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Vilka uppgifter samlar vi in?</h2>
              </div>
              <div className="space-y-6 text-sm text-[#666] leading-relaxed">
                
                <div>
                  <h3 className="font-semibold text-[#222] mb-3">Uppgifter du lämnar till oss</h3>
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    <li><strong>Kontouppgifter:</strong> Namn, e-postadress, telefonnummer, lösenord</li>
                    <li><strong>Beställningsinformation:</strong> Leveransadress, fakturaadress, orderhistorik</li>
                    <li><strong>Betalningsuppgifter:</strong> Kortinformation (hanteras av betaltjänstleverantör), faktureringsadress</li>
                    <li><strong>Kommunikation:</strong> Meddelanden du skickar till vår kundservice</li>
                    <li><strong>Recensioner:</strong> Produktrecensioner och betyg du lämnar</li>
                    <li><strong>Nyhetsbrev:</strong> E-postadress för nyhetsbrev och erbjudanden</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-3">Uppgifter vi samlar in automatiskt</h3>
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    <li><strong>Teknisk information:</strong> IP-adress, webbläsartyp, operativsystem, enhet</li>
                    <li><strong>Användningsdata:</strong> Sidor du besöker, klick, tid på sidan, referral-källa</li>
                    <li><strong>Cookies:</strong> Information som lagras via cookies (se separat cookiepolicy)</li>
                    <li><strong>Platsdata:</strong> Ungefärlig plats baserad på IP-adress</li>
                    <li><strong>Varukorg:</strong> Produkter du lägger till eller tar bort från varukorgen</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-3">Uppgifter från tredje part</h3>
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    <li><strong>Sociala medier:</strong> Om du loggar in via Facebook eller Google</li>
                    <li><strong>Betaltjänster:</strong> Betalningsbekräftelser från Klarna, Swish m.fl.</li>
                    <li><strong>Fraktbolag:</strong> Spårningsinformation och leveransstatus</li>
                    <li><strong>Marknadsföringspartners:</strong> Kampanjresultat och effektivitetsmått</li>
                  </ul>
                </div>

              </div>
            </section>

            {/* Hur samlar vi in uppgifter */}
            <section id="hur-samlar" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Eye className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Hur samlar vi in uppgifter?</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>Vi samlar in personuppgifter på följande sätt:</p>
                <ul className="list-disc list-inside space-y-2 ml-2">
                  <li>När du skapar ett konto på vår webbplats</li>
                  <li>När du gör en beställning eller köp</li>
                  <li>När du kontaktar vår kundservice via e-post, telefon eller chatt</li>
                  <li>När du prenumererar på vårt nyhetsbrev</li>
                  <li>När du lämnar recensioner eller kommentarer</li>
                  <li>När du deltar i tävlingar, undersökningar eller kampanjer</li>
                  <li>När du besöker vår webbplats (automatisk insamling via cookies)</li>
                  <li>När du interagerar med våra marknadsföringsmeddelanden</li>
                  <li>Från tredjepartsleverantörer som betaltjänster och fraktbolag</li>
                </ul>
              </div>
            </section>

            {/* Ändamål och rättslig grund */}
            <section id="andam" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Ändamål och rättslig grund</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>Vi behandlar dina personuppgifter för följande ändamål:</p>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-[#fafafa]">
                        <th className="border border-[#e5e5e5] px-4 py-3 text-left font-semibold text-[#222]">Ändamål</th>
                        <th className="border border-[#e5e5e5] px-4 py-3 text-left font-semibold text-[#222]">Rättslig grund</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">
                          <strong className="text-[#222]">Fullfölja köpavtal</strong><br />
                          Behandla beställningar, leveranser, betalningar och returer
                        </td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Avtalsuppfyllelse</td>
                      </tr>
                      <tr className="bg-[#fafafa]/50">
                        <td className="border border-[#e5e5e5] px-4 py-3">
                          <strong className="text-[#222]">Kundservice</strong><br />
                          Svara på dina frågor och hantera klagomål
                        </td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Avtalsuppfyllelse / Berättigat intresse</td>
                      </tr>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">
                          <strong className="text-[#222]">Marknadsföring</strong><br />
                          Skicka nyhetsbrev, erbjudanden och personliga rekommendationer
                        </td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Samtycke / Berättigat intresse</td>
                      </tr>
                      <tr className="bg-[#fafafa]/50">
                        <td className="border border-[#e5e5e5] px-4 py-3">
                          <strong className="text-[#222]">Förbättra tjänsten</strong><br />
                          Analysera användarbeteende och optimera webbplatsen
                        </td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Berättigat intresse</td>
                      </tr>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">
                          <strong className="text-[#222]">Bedrägeriförebyggande</strong><br />
                          Upptäcka och förhindra bedrägerier och missbruk
                        </td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Berättigat intresse / Rättslig förpliktelse</td>
                      </tr>
                      <tr className="bg-[#fafafa]/50">
                        <td className="border border-[#e5e5e5] px-4 py-3">
                          <strong className="text-[#222]">Bokföring</strong><br />
                          Uppfylla bokföringspliktiga krav
                        </td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Rättslig förpliktelse</td>
                      </tr>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">
                          <strong className="text-[#222]">Rättsliga anspråk</strong><br />
                          Fastställa, göra gällande eller försvara rättsliga anspråk
                        </td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Berättigat intresse</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

              </div>
            </section>

            {/* Delning av uppgifter */}
            <section id="delning" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Users className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Delning av uppgifter</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Vi delar dina personuppgifter med följande kategorier av mottagare när det 
                  är nödvändigt för att tillhandahålla våra tjänster:
                </p>

                <div className="space-y-4">
                  <div className="border-l-4 border-[#e8485a] pl-4">
                    <h3 className="font-semibold text-[#222] mb-2">Leverantörer och tjänsteleverantörer</h3>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Fraktbolag (PostNord, DB Schenker, DHL)</li>
                      <li>Betaltjänster (Klarna, Swish, kreditkortsprocessorer)</li>
                      <li>IT-tjänster och hosting</li>
                      <li>Kundtjänstplattformar</li>
                      <li>E-postleverantörer för nyhetsbrev</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-[#e8485a] pl-4">
                    <h3 className="font-semibold text-[#222] mb-2">Marknadsföringspartners</h3>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Google Analytics och andra analysverktyg</li>
                      <li>Facebook, Instagram och andra sociala medier</li>
                      <li>Annonsplattformar (Google Ads, Facebook Ads)</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-[#e8485a] pl-4">
                    <h3 className="font-semibold text-[#222] mb-2">Myndigheter</h3>
                    <p>
                      Vi kan dela uppgifter med myndigheter när vi är skyldiga enligt lag, 
                      exempelvis Skatteverket, Polisen eller domstolar.
                    </p>
                  </div>

                  <div className="border-l-4 border-[#e8485a] pl-4">
                    <h3 className="font-semibold text-[#222] mb-2">Affärsöverlåtelser</h3>
                    <p>
                      Vid företagsförsäljning, fusion eller förvärv kan dina personuppgifter 
                      överföras till den nya ägaren.
                    </p>
                  </div>
                </div>

                <div className="bg-[#fff5f6] border border-[#e8485a]/20 rounded-lg p-4 mt-4">
                  <p className="font-semibold text-[#222] mb-2">Vi säljer aldrig dina uppgifter</p>
                  <p>
                    Noweste säljer eller hyr aldrig ut dina personuppgifter till tredje part 
                    för deras egna marknadsföringssyften.
                  </p>
                </div>
              </div>
            </section>

            {/* Överföring till tredjeland */}
            <section id="tredjeland" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Database className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Överföring till tredjeland</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  I vissa fall kan dina personuppgifter överföras till och behandlas i länder 
                  utanför EU/EES (tredjeland). Detta sker främst när vi använder tjänsteleverantörer 
                  som har servers eller verksamhet i andra länder.
                </p>
                <p>
                  När vi överför personuppgifter till tredjeland säkerställer vi alltid att 
                  överföringen sker i enlighet med GDPR genom:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-2">
                  <li><strong>EU-kommissionens standardavtalsklausuler:</strong> Juridiskt bindande avtal som kräver skydd motsvarande GDPR</li>
                  <li><strong>Adequacy decisions:</strong> Överföring till länder som EU-kommissionen bedömt har tillräckligt skydd</li>
                  <li><strong>Privacy Shield (för USA):</strong> För företag certifierade enligt Privacy Shield-ramverket</li>
                  <li><strong>Bindande företagsbestämmelser:</strong> För koncerninterna överföringar</li>
                </ul>
                <p>
                  Du har rätt att få en kopia av de skyddsåtgärder vi har vidtagit. Kontakta oss 
                  på <a href="mailto:privacy@noweste.com" className="text-[#e8485a] hover:underline">privacy@noweste.com</a> för mer information.
                </p>
              </div>
            </section>

            {/* Lagringstid */}
            <section id="lagringstid" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Database className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Lagringstid</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Vi sparar dina personuppgifter endast så länge som det är nödvändigt för att 
                  uppfylla de ändamål som beskrivs i denna policy:
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-[#fafafa]">
                        <th className="border border-[#e5e5e5] px-4 py-3 text-left font-semibold text-[#222]">Typ av uppgift</th>
                        <th className="border border-[#e5e5e5] px-4 py-3 text-left font-semibold text-[#222]">Lagringstid</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">Kontouppgifter</td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Tills du raderar ditt konto, sedan 30 dagar för säkerhetskopiering</td>
                      </tr>
                      <tr className="bg-[#fafafa]/50">
                        <td className="border border-[#e5e5e5] px-4 py-3">Orderhistorik</td>
                        <td className="border border-[#e5e5e5] px-4 py-3">3 år efter senaste köp (konsumentköplagen)</td>
                      </tr>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">Bokföringsmaterial</td>
                        <td className="border border-[#e5e5e5] px-4 py-3">7 år (bokföringslagen)</td>
                      </tr>
                      <tr className="bg-[#fafafa]/50">
                        <td className="border border-[#e5e5e5] px-4 py-3">Marknadsföring (nyhetsbrev)</td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Tills du avslutar prenumerationen</td>
                      </tr>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">Cookies och spårning</td>
                        <td className="border border-[#e5e5e5] px-4 py-3">13 månader (enligt Cookie-lagen)</td>
                      </tr>
                      <tr className="bg-[#fafafa]/50">
                        <td className="border border-[#e5e5e5] px-4 py-3">Kundtjänstkorrespondens</td>
                        <td className="border border-[#e5e5e5] px-4 py-3">3 år efter senaste kontakt</td>
                      </tr>
                      <tr>
                        <td className="border border-[#e5e5e5] px-4 py-3">Produktrecensioner</td>
                        <td className="border border-[#e5e5e5] px-4 py-3">Så länge produkten finns på webbplatsen</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="mt-4">
                  Efter att lagringstiden har löpt ut raderas eller anonymiseras dina personuppgifter. 
                  Anonymiserade uppgifter kan sparas för statistiska ändamål.
                </p>
              </div>
            </section>

            {/* Dina rättigheter */}
            <section id="dina-rattigheter" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Shield className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Dina rättigheter enligt GDPR</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Du har följande rättigheter när det gäller dina personuppgifter:
                </p>

                <div className="space-y-4">
                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">📋 Rätt till tillgång (registerutdrag)</h3>
                    <p>
                      Du har rätt att få bekräftelse på om vi behandlar personuppgifter om dig 
                      och i så fall få en kopia av dessa uppgifter.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">✏️ Rätt till rättelse</h3>
                    <p>
                      Du har rätt att begära att felaktiga eller ofullständiga uppgifter om dig 
                      rättas eller kompletteras. Du kan själv uppdatera många uppgifter i ditt konto.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">🗑️ Rätt till radering ("rätten att bli glömd")</h3>
                    <p>
                      Du har rätt att begära att vi raderar dina personuppgifter om de inte längre 
                      är nödvändiga, om du återkallar ditt samtycke, eller om det inte finns någon 
                      rättslig grund för behandlingen. Observera att vi kan ha lagstadgad skyldighet 
                      att spara vissa uppgifter (exempelvis bokföringspliktiga uppgifter i 7 år).
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">🔒 Rätt till begränsning</h3>
                    <p>
                      Du har rätt att begära att behandlingen av dina personuppgifter begränsas 
                      under vissa omständigheter, exempelvis om du bestrider riktigheten av uppgifterna.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">📦 Rätt till dataportabilitet</h3>
                    <p>
                      Du har rätt att få ut dina personuppgifter i ett strukturerat, allmänt använt 
                      och maskinläsbart format och att överföra dessa till en annan personuppgiftsansvarig.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">🚫 Rätt att göra invändningar</h3>
                    <p>
                      Du har rätt att när som helst invända mot behandling av dina personuppgifter 
                      som baseras på berättigat intresse eller för direktmarknadsföring.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">↩️ Rätt att återkalla samtycke</h3>
                    <p>
                      Om behandlingen baseras på ditt samtycke har du rätt att när som helst 
                      återkalla detta. Återkallelsen påverkar inte lagligheten av behandlingen 
                      innan återkallelsen.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <h3 className="font-semibold text-[#222] mb-2">⚖️ Rätt att lämna klagomål</h3>
                    <p>
                      Du har rätt att lämna klagomål till Integritetsskyddsmyndigheten (IMY) om 
                      du anser att vi behandlar dina personuppgifter i strid med dataskyddslagstiftningen.
                    </p>
                  </div>
                </div>

                <div className="bg-[#fff5f6] border border-[#e8485a]/20 rounded-lg p-4 mt-6">
                  <p className="font-semibold text-[#222] mb-2">Hur utövar du dina rättigheter?</p>
                  <p>
                    För att utöva någon av dina rättigheter, kontakta oss på{' '}
                    <a href="mailto:privacy@noweste.com" className="text-[#e8485a] hover:underline">privacy@noweste.com</a>
                    {' '}eller logga in på ditt konto för att själv hantera dina uppgifter. 
                    Vi svarar på din begäran inom 30 dagar.
                  </p>
                </div>
              </div>
            </section>

            {/* Cookies */}
            <section id="cookies" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Eye className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Cookies</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Vi använder cookies och liknande spårningsteknologier för att förbättra din 
                  upplevelse på vår webbplats, analysera användning och personalisera innehåll.
                </p>

                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-[#222] mb-2">Nödvändiga cookies</h3>
                    <p>
                      Dessa cookies är nödvändiga för att webbplatsen ska fungera och kan inte 
                      stängas av. De används för att komma ihåg dina inställningar, hålla dig 
                      inloggad och hantera din varukorg.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#222] mb-2">Funktionella cookies</h3>
                    <p>
                      Dessa cookies gör det möjligt för webbplatsen att komma ihåg val du gör 
                      (som språk, region eller användarnamn) och tillhandahålla förbättrade, 
                      mer personliga funktioner.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#222] mb-2">Analys- och prestandacookies</h3>
                    <p>
                      Dessa cookies hjälper oss att förstå hur besökare interagerar med webbplatsen 
                      genom att samla in och rapportera information anonymt. Vi använder Google Analytics.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#222] mb-2">Marknadsföringscookies</h3>
                    <p>
                      Dessa cookies används för att spåra besökare på webbplatser och visa annonser 
                      som är relevanta och engagerande för dig. Vi använder Facebook Pixel, Google Ads 
                      och liknande teknologier.
                    </p>
                  </div>
                </div>

                <p className="mt-4">
                  Du kan hantera dina cookie-inställningar via vår cookie-banner eller i din webbläsares 
                  inställningar. Observera att om du blockerar vissa cookies kan vissa delar av webbplatsen 
                  sluta fungera korrekt.
                </p>

                <p>
                  Läs vår fullständiga{' '}
                  <a href="/cookies" className="text-[#e8485a] hover:underline">Cookiepolicy</a>
                  {' '}för mer detaljerad information.
                </p>
              </div>
            </section>

            {/* Säkerhet */}
            <section id="sakerhet" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Lock className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Säkerhet</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Vi tar säkerheten för dina personuppgifter på största allvar och har implementerat 
                  lämpliga tekniska och organisatoriska säkerhetsåtgärder för att skydda dina 
                  personuppgifter mot obehörig åtkomst, förlust, förstöring eller ändring.
                </p>

                <div className="space-y-3">
                  <div className="border-l-4 border-[#e8485a] pl-4">
                    <h3 className="font-semibold text-[#222] mb-2">Tekniska säkerhetsåtgärder</h3>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>SSL/TLS-kryptering för all dataöverföring (HTTPS)</li>
                      <li>Krypterade databaslagring</li>
                      <li>Regelbundna säkerhetskopior</li>
                      <li>Brandväggar och intrångsskydd</li>
                      <li>Säker autentisering med hashade lösenord</li>
                      <li>Två-faktorsautentisering tillgänglig för konton</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-[#e8485a] pl-4">
                    <h3 className="font-semibold text-[#222] mb-2">Organisatoriska säkerhetsåtgärder</h3>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Begränsad åtkomst till personuppgifter (need-to-know-princip)</li>
                      <li>Utbildning av personal i dataskydd och säkerhet</li>
                      <li>Konfidentialitetsavtal med anställda och leverantörer</li>
                      <li>Regelbundna säkerhetsgranskningar och penetrationstester</li>
                      <li>Incidenthanteringsplan för databrott</li>
                    </ul>
                  </div>
                </div>

                <div className="bg-[#fff5f6] border border-[#e8485a]/20 rounded-lg p-4 mt-4">
                  <p className="font-semibold text-[#222] mb-2">Rapportera säkerhetsbrister</p>
                  <p>
                    Om du upptäcker en säkerhetsbrist eller misstänker att ditt konto har äventyrats, 
                    kontakta oss omedelbart på{' '}
                    <a href="mailto:security@noweste.com" className="text-[#e8485a] hover:underline">security@noweste.com</a>
                  </p>
                </div>

                <p className="mt-4">
                  Trots våra säkerhetsåtgärder kan ingen dataöverföring över internet eller elektronisk 
                  lagring garanteras vara 100% säker. Vi uppmuntrar dig att använda ett starkt lösenord 
                  och att inte dela dina inloggningsuppgifter med andra.
                </p>
              </div>
            </section>

            {/* Barn och unga */}
            <section id="barn" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Users className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Barn och unga</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Vår webbplats och våra tjänster riktar sig till personer som är minst 16 år gamla. 
                  Vi samlar inte medvetet in personuppgifter från barn under 16 år utan förälders 
                  eller vårdnadshavares samtycke.
                </p>
                <p>
                  Om du är under 16 år måste du ha tillstånd från din förälder eller vårdnadshavare 
                  innan du skapar ett konto, gör ett köp eller lämnar personuppgifter till oss.
                </p>
                <p>
                  Om vi blir medvetna om att vi har samlat in personuppgifter från ett barn under 16 år 
                  utan förälders samtycke kommer vi att radera dessa uppgifter så snart som möjligt.
                </p>
                <p>
                  Om du är en förälder eller vårdnadshavare och tror att ditt barn har lämnat 
                  personuppgifter till oss, kontakta oss på{' '}
                  <a href="mailto:privacy@noweste.com" className="text-[#e8485a] hover:underline">privacy@noweste.com</a>
                  {' '}så att vi kan vidta lämpliga åtgärder.
                </p>
              </div>
            </section>

            {/* Ändringar */}
            <section id="andringar" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Ändringar i integritetspolicyn</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Vi kan komma att uppdatera denna integritetspolicy från tid till annan för att 
                  återspegla förändringar i vår verksamhet, ny lagstiftning eller bästa praxis 
                  inom dataskydd.
                </p>
                <p>
                  När vi gör väsentliga ändringar i policyn kommer vi att meddela dig genom:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-2">
                  <li>Ett meddelande på vår webbplats</li>
                  <li>E-post till din registrerade e-postadress</li>
                  <li>En uppdaterad "Senast uppdaterad"-datum högst upp på denna sida</li>
                </ul>
                <p>
                  Vi rekommenderar att du regelbundet granskar denna policy för att hålla dig 
                  informerad om hur vi skyddar dina personuppgifter.
                </p>
                <p>
                  Din fortsatta användning av våra tjänster efter att ändringar har publicerats 
                  innebär att du accepterar den uppdaterade policyn.
                </p>
              </div>
            </section>

            {/* Kontakt */}
            <section id="kontakt" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Mail className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Kontakta oss</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Om du har frågor, funderingar eller önskemål om denna integritetspolicy eller 
                  hur vi behandlar dina personuppgifter, är du välkommen att kontakta oss:
                </p>

                <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-6 space-y-4">
                  <div>
                    <p className="font-semibold text-[#222] mb-1">E-post</p>
                    <a href="mailto:privacy@noweste.com" className="text-[#e8485a] hover:underline">
                      privacy@noweste.com
                    </a>
                  </div>

                  <div>
                    <p className="font-semibold text-[#222] mb-1">Telefon</p>
                    <p>08-123 456 78</p>
                    <p className="text-xs mt-1">Mån-Fre 09:00-17:00</p>
                  </div>

                  <div>
                    <p className="font-semibold text-[#222] mb-1">Postadress</p>
                    <p>Noweste AB</p>
                    <p>Dataskydd/Integritetsfrågor</p>
                    <p>Modevägen 123</p>
                    <p>114 51 Stockholm</p>
                    <p>Sverige</p>
                  </div>

                  <div>
                    <p className="font-semibold text-[#222] mb-1">Organisationsnummer</p>
                    <p>559876-1234</p>
                  </div>
                </div>

                <div className="bg-[#fff5f6] border border-[#e8485a]/20 rounded-lg p-4 mt-6">
                  <p className="font-semibold text-[#222] mb-2">Klagomål till tillsynsmyndighet</p>
                  <p className="mb-3">
                    Om du inte är nöjd med hur vi hanterar dina personuppgifter har du rätt att 
                    lämna klagomål till Integritetsskyddsmyndigheten (IMY):
                  </p>
                  <div className="space-y-1">
                    <p className="font-medium text-[#222]">Integritetsskyddsmyndigheten (IMY)</p>
                    <p>Box 8114, 104 20 Stockholm</p>
                    <p>Telefon: 08-657 61 00</p>
                    <p>
                      Webbplats:{' '}
                      <a href="https://www.imy.se" target="_blank" rel="noopener noreferrer" className="text-[#e8485a] hover:underline">
                        www.imy.se
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}
