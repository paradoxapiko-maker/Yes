'use client';

import { useState } from 'react';
import { Cookie, Settings, Shield, Eye, TrendingUp, Target, Info, ExternalLink, CheckCircle, XCircle } from 'lucide-react';

export default function CookiesPage() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const cookieCategories = [
    {
      id: 'necessary',
      name: 'Nödvändiga cookies',
      icon: Shield,
      required: true,
      description: 'Dessa cookies är nödvändiga för att webbplatsen ska fungera och kan inte stängas av.',
      cookies: [
        {
          name: 'session_id',
          purpose: 'Håller dig inloggad under ditt besök',
          duration: 'Session (raderas när du stänger webbläsaren)',
          provider: 'Noweste'
        },
        {
          name: 'cart_token',
          purpose: 'Sparar produkter i din varukorg',
          duration: '30 dagar',
          provider: 'Noweste'
        },
        {
          name: 'csrf_token',
          purpose: 'Säkerhet mot cross-site request forgery-attacker',
          duration: 'Session',
          provider: 'Noweste'
        },
        {
          name: 'cookie_consent',
          purpose: 'Sparar dina cookie-inställningar',
          duration: '12 månader',
          provider: 'Noweste'
        }
      ]
    },
    {
      id: 'functional',
      name: 'Funktionella cookies',
      icon: Settings,
      required: false,
      description: 'Dessa cookies möjliggör förbättrad funktionalitet och personalisering.',
      cookies: [
        {
          name: 'language_pref',
          purpose: 'Kommer ihåg ditt språkval',
          duration: '12 månader',
          provider: 'Noweste'
        },
        {
          name: 'currency_pref',
          purpose: 'Kommer ihåg din valutainställning',
          duration: '12 månader',
          provider: 'Noweste'
        },
        {
          name: 'recently_viewed',
          purpose: 'Sparar produkter du nyligen tittat på',
          duration: '30 dagar',
          provider: 'Noweste'
        },
        {
          name: 'wishlist_items',
          purpose: 'Sparar produkter på din önskelista',
          duration: '90 dagar',
          provider: 'Noweste'
        }
      ]
    },
    {
      id: 'analytics',
      name: 'Analys & prestanda',
      icon: TrendingUp,
      required: false,
      description: 'Dessa cookies hjälper oss förstå hur besökare använder webbplatsen.',
      cookies: [
        {
          name: '_ga',
          purpose: 'Används för att särskilja användare (Google Analytics)',
          duration: '2 år',
          provider: 'Google'
        },
        {
          name: '_gid',
          purpose: 'Används för att särskilja användare (Google Analytics)',
          duration: '24 timmar',
          provider: 'Google'
        },
        {
          name: '_gat',
          purpose: 'Används för att begränsa förfrågningar (Google Analytics)',
          duration: '1 minut',
          provider: 'Google'
        },
        {
          name: 'hotjar_session',
          purpose: 'Analyserar användarbeteende och heatmaps',
          duration: '30 minuter',
          provider: 'Hotjar'
        }
      ]
    },
    {
      id: 'marketing',
      name: 'Marknadsföring',
      icon: Target,
      required: false,
      description: 'Dessa cookies används för att visa relevanta annonser.',
      cookies: [
        {
          name: '_fbp',
          purpose: 'Spårar besökare för Facebook-annonser',
          duration: '3 månader',
          provider: 'Facebook'
        },
        {
          name: 'fr',
          purpose: 'Facebook remarketing och annonsmätning',
          duration: '3 månader',
          provider: 'Facebook'
        },
        {
          name: 'IDE',
          purpose: 'Google DoubleClick för annonsvisning',
          duration: '13 månader',
          provider: 'Google'
        },
        {
          name: '_gcl_au',
          purpose: 'Google AdSense för konverteringsspårning',
          duration: '3 månader',
          provider: 'Google'
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Header Banner */}
      <div className="bg-white border-b border-[#e5e5e5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-2">
            <Cookie className="w-8 h-8 text-[#e8485a]" />
            <h1 className="text-2xl font-bold text-[#222]">Cookiepolicy</h1>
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
                <a href="#vad-ar-cookies" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Vad är cookies?
                </a>
                <a href="#varfor-anvander" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Varför använder vi cookies?
                </a>
                <a href="#cookie-typer" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Typer av cookies
                </a>
                <a href="#cookies-lista" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Cookies vi använder
                </a>
                <a href="#tredjepartscookies" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Tredjepartscookies
                </a>
                <a href="#hantera-cookies" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Hantera cookies
                </a>
                <a href="#webbläsarinställningar" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Webbläsarinställningar
                </a>
                <a href="#kontakt" className="block text-sm text-[#666] hover:text-[#e8485a] transition-colors">
                  Kontakta oss
                </a>
              </nav>
            </div>

            {/* Cookie Settings Card */}
            <div className="bg-gradient-to-br from-[#e8485a] to-[#d43750] text-white rounded-lg p-6 mt-6">
              <Settings className="w-8 h-8 mb-3" />
              <h4 className="font-semibold mb-2">Hantera inställningar</h4>
              <p className="text-sm mb-4 opacity-90">
                Du kan när som helst ändra dina cookie-inställningar.
              </p>
              <button className="w-full bg-white text-[#e8485a] rounded-lg px-4 py-2 font-semibold hover:bg-gray-50 transition-colors">
                Cookie-inställningar
              </button>
            </div>

            {/* Quick Stats */}
            <div className="bg-white border border-[#e5e5e5] rounded-lg p-6 mt-6">
              <h4 className="font-semibold text-[#222] mb-3">Snabbfakta</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#666]">Cookietyper</span>
                  <span className="font-semibold text-[#222]">4</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#666]">Leverantörer</span>
                  <span className="font-semibold text-[#222]">5</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#666]">Max lagringstid</span>
                  <span className="font-semibold text-[#222]">2 år</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main>
            
            {/* Vad är cookies */}
            <section id="vad-ar-cookies" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Info className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Vad är cookies?</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Cookies är små textfiler som lagras på din dator, surfplatta eller mobiltelefon när 
                  du besöker en webbplats. De används för att göra webbplatser mer funktionella och 
                  effektiva samt för att ge information till webbplatsens ägare.
                </p>
                <p>
                  En cookie innehåller vanligtvis namn på den webbplats som cookien kommer från, 
                  hur länge cookien kommer att finnas kvar på din enhet och ett värde, som vanligtvis 
                  är ett slumpmässigt genererat unikt nummer.
                </p>
                <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                  <h3 className="font-semibold text-[#222] mb-2">Cookies hjälper till att:</h3>
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li>Hålla dig inloggad när du navigerar mellan sidor</li>
                    <li>Komma ihåg dina inställningar och preferenser</li>
                    <li>Spara produkter i din varukorg</li>
                    <li>Analysera hur du använder webbplatsen</li>
                    <li>Visa relevanta annonser baserat på dina intressen</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Varför använder vi cookies */}
            <section id="varfor-anvander" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Eye className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Varför använder vi cookies?</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Noweste använder cookies för att ge dig en bättre och mer personlig upplevelse 
                  när du besöker vår webbplats. Vi använder cookies för följande ändamål:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-[#e8485a]" />
                      <h3 className="font-semibold text-[#222]">Webbplatsens funktion</h3>
                    </div>
                    <p>
                      För att webbplatsen ska fungera korrekt, som att hålla dig inloggad och 
                      komma ihåg vad du har i varukorgen.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-[#e8485a]" />
                      <h3 className="font-semibold text-[#222]">Personalisering</h3>
                    </div>
                    <p>
                      För att anpassa innehållet efter dina preferenser, som språk, valuta 
                      och produktrekommendationer.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-[#e8485a]" />
                      <h3 className="font-semibold text-[#222]">Analys & förbättring</h3>
                    </div>
                    <p>
                      För att förstå hur du använder vår webbplats och identifiera områden 
                      som kan förbättras.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-[#e8485a]" />
                      <h3 className="font-semibold text-[#222]">Marknadsföring</h3>
                    </div>
                    <p>
                      För att visa dig relevanta annonser och erbjudanden baserat på dina 
                      intressen och shoppingbeteende.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Typer av cookies */}
            <section id="cookie-typer" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Cookie className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Typer av cookies</h2>
              </div>
              <div className="space-y-6 text-sm text-[#666] leading-relaxed">
                
                <div>
                  <h3 className="font-semibold text-[#222] mb-3 text-base">Efter livslängd</h3>
                  <div className="space-y-3">
                    <div className="border-l-4 border-[#e8485a] pl-4">
                      <h4 className="font-semibold text-[#222] mb-1">Sessionscookies</h4>
                      <p>
                        Tillfälliga cookies som raderas när du stänger webbläsaren. De används för 
                        att komma ihåg information när du navigerar mellan sidor under ditt besök.
                      </p>
                    </div>

                    <div className="border-l-4 border-[#e8485a] pl-4">
                      <h4 className="font-semibold text-[#222] mb-1">Permanenta cookies</h4>
                      <p>
                        Cookies som sparas på din enhet under en bestämd tid eller tills du raderar dem. 
                        De används för att komma ihåg dina inställningar mellan besök.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-[#222] mb-3 text-base">Efter ursprung</h3>
                  <div className="space-y-3">
                    <div className="border-l-4 border-[#e8485a] pl-4">
                      <h4 className="font-semibold text-[#222] mb-1">Förstapartscookies</h4>
                      <p>
                        Cookies som sätts direkt av vår webbplats (noweste.com). Vi har full kontroll 
                        över dessa cookies och hur de används.
                      </p>
                    </div>

                    <div className="border-l-4 border-[#e8485a] pl-4">
                      <h4 className="font-semibold text-[#222] mb-1">Tredjepartscookies</h4>
                      <p>
                        Cookies som sätts av andra webbplatser eller tjänster som vi använder, 
                        som Google Analytics eller Facebook. Dessa omfattas av leverantörernas egna 
                        integritetspolicyer.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </section>

            {/* Cookies vi använder */}
            <section id="cookies-lista" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Shield className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Cookies vi använder</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p className="mb-6">
                  Nedan hittar du en detaljerad lista över alla cookies som används på vår webbplats, 
                  kategoriserade efter ändamål. Klicka på varje kategori för att se mer information.
                </p>

                <div className="space-y-4">
                  {cookieCategories.map((category) => {
                    const Icon = category.icon;
                    const isActive = activeCategory === category.id;
                    
                    return (
                      <div key={category.id} className="border border-[#e5e5e5] rounded-lg overflow-hidden">
                        <button
                          onClick={() => setActiveCategory(isActive ? null : category.id)}
                          className="w-full flex items-center justify-between p-5 bg-[#fafafa] hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <Icon className="w-5 h-5 text-[#e8485a]" />
                            <div className="text-left">
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold text-[#222]">{category.name}</h3>
                                {category.required && (
                                  <span className="text-xs bg-[#e8485a] text-white px-2 py-0.5 rounded">
                                    Obligatorisk
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#666] mt-1">{category.cookies.length} cookies</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {category.required ? (
                              <span className="text-xs text-[#666]">Alltid aktiv</span>
                            ) : (
                              <div className="w-10 h-5 bg-[#e5e5e5] rounded-full relative">
                                <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm"></div>
                              </div>
                            )}
                            <span className="text-[#666]">{isActive ? '−' : '+'}</span>
                          </div>
                        </button>

                        {isActive && (
                          <div className="p-5 bg-white border-t border-[#e5e5e5]">
                            <p className="text-sm text-[#666] mb-4">{category.description}</p>
                            
                            <div className="space-y-4">
                              {category.cookies.map((cookie, idx) => (
                                <div key={idx} className="bg-[#fafafa] rounded-lg p-4">
                                  <div className="flex items-start justify-between mb-2">
                                    <code className="text-sm font-mono text-[#222] bg-white px-2 py-1 rounded border border-[#e5e5e5]">
                                      {cookie.name}
                                    </code>
                                    <span className="text-xs text-[#666]">{cookie.provider}</span>
                                  </div>
                                  <p className="text-sm text-[#666] mb-2">{cookie.purpose}</p>
                                  <div className="flex items-center gap-2 text-xs text-[#666]">
                                    <span className="font-semibold">Lagringstid:</span>
                                    <span>{cookie.duration}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Tredjepartscookies */}
            <section id="tredjepartscookies" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <ExternalLink className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Tredjepartscookies och partners</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Vi använder tjänster från tredje part som kan sätta egna cookies på din enhet. 
                  Dessa företag har sina egna integritetspolicyer som styr hur de samlar in och 
                  använder information.
                </p>

                <div className="space-y-4 mt-6">
                  <div className="border border-[#e5e5e5] rounded-lg p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-[#222] mb-1">Google Analytics</h3>
                        <p className="text-xs text-[#666]">Webbanalys och besöksstatistik</p>
                      </div>
                      <span className="text-xs bg-[#fafafa] text-[#666] px-2 py-1 rounded border border-[#e5e5e5]">
                        Analys
                      </span>
                    </div>
                    <p className="mb-3">
                      Vi använder Google Analytics för att analysera hur besökare använder vår webbplats. 
                      Google Analytics samlar in information anonymt och rapporterar trender utan att 
                      identifiera enskilda användare.
                    </p>
                    <a 
                      href="https://policies.google.com/privacy" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[#e8485a] hover:underline inline-flex items-center gap-1"
                    >
                      Läs Googles integritetspolicy
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="border border-[#e5e5e5] rounded-lg p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-[#222] mb-1">Facebook Pixel</h3>
                        <p className="text-xs text-[#666]">Marknadsföring och remarketing</p>
                      </div>
                      <span className="text-xs bg-[#fafafa] text-[#666] px-2 py-1 rounded border border-[#e5e5e5]">
                        Marknadsföring
                      </span>
                    </div>
                    <p className="mb-3">
                      Facebook Pixel hjälper oss att mäta effektiviteten av vår marknadsföring genom 
                      att förstå vilka åtgärder besökare tar på vår webbplats. Vi använder det också 
                      för att visa relevanta annonser på Facebook och Instagram.
                    </p>
                    <a 
                      href="https://www.facebook.com/privacy/explanation" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[#e8485a] hover:underline inline-flex items-center gap-1"
                    >
                      Läs Facebooks integritetspolicy
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="border border-[#e5e5e5] rounded-lg p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-[#222] mb-1">Hotjar</h3>
                        <p className="text-xs text-[#666]">Användarupplevelse och feedback</p>
                      </div>
                      <span className="text-xs bg-[#fafafa] text-[#666] px-2 py-1 rounded border border-[#e5e5e5]">
                        Analys
                      </span>
                    </div>
                    <p className="mb-3">
                      Hotjar hjälper oss att förstå användarupplevelsen genom heatmaps, sessionsinspelade 
                      besök och feedback. All information samlas in anonymt.
                    </p>
                    <a 
                      href="https://www.hotjar.com/legal/policies/privacy/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[#e8485a] hover:underline inline-flex items-center gap-1"
                    >
                      Läs Hotjars integritetspolicy
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="border border-[#e5e5e5] rounded-lg p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-[#222] mb-1">Google Ads</h3>
                        <p className="text-xs text-[#666]">Annonskampanjer och konvertering</p>
                      </div>
                      <span className="text-xs bg-[#fafafa] text-[#666] px-2 py-1 rounded border border-[#e5e5e5]">
                        Marknadsföring
                      </span>
                    </div>
                    <p className="mb-3">
                      Google Ads hjälper oss att mäta och optimera våra annonskampanjer genom 
                      konverteringsspårning och remarketing.
                    </p>
                    <a 
                      href="https://policies.google.com/technologies/ads" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[#e8485a] hover:underline inline-flex items-center gap-1"
                    >
                      Läs om Googles annonsering
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* Hantera cookies */}
            <section id="hantera-cookies" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Settings className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Hur hanterar jag cookies?</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Du har full kontroll över vilka cookies du accepterar. Här är några sätt att 
                  hantera dina cookie-inställningar:
                </p>

                <div className="bg-gradient-to-br from-[#e8485a] to-[#d43750] text-white rounded-lg p-6">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Via vår cookie-banner
                  </h3>
                  <p className="mb-4 opacity-90">
                    När du besöker vår webbplats för första gången visas en cookie-banner där du kan 
                    välja vilka kategorier av cookies du vill acceptera. Du kan när som helst ändra 
                    dina val genom att klicka på knappen nedan.
                  </p>
                  <button className="bg-white text-[#e8485a] rounded-lg px-6 py-2 font-semibold hover:bg-gray-50 transition-colors">
                    Öppna cookie-inställningar
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-[#e8485a]" />
                      <h3 className="font-semibold text-[#222]">Acceptera alla</h3>
                    </div>
                    <p className="text-xs">
                      Acceptera alla cookies för bästa användarupplevelse och personalisering.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Settings className="w-5 h-5 text-[#e8485a]" />
                      <h3 className="font-semibold text-[#222]">Anpassa</h3>
                    </div>
                    <p className="text-xs">
                      Välj själv vilka kategorier av cookies du vill aktivera.
                    </p>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="w-5 h-5 text-[#e8485a]" />
                      <h3 className="font-semibold text-[#222]">Endast nödvändiga</h3>
                    </div>
                    <p className="text-xs">
                      Acceptera endast cookies som är nödvändiga för webbplatsens grundläggande funktion.
                    </p>
                  </div>
                </div>

                <div className="bg-[#fff5f6] border border-[#e8485a]/20 rounded-lg p-4 mt-6">
                  <p className="font-semibold text-[#222] mb-2">Observera</p>
                  <p>
                    Om du väljer att blockera vissa cookies kan vissa funktioner på webbplatsen 
                    sluta fungera korrekt. Exempelvis kan du inte lägga till produkter i varukorgen 
                    eller hålla dig inloggad om du blockerar nödvändiga cookies.
                  </p>
                </div>
              </div>
            </section>

            {/* Webbläsarinställningar */}
            <section id="webbläsarinställningar" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Settings className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Hantera cookies i din webbläsare</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Du kan också hantera eller radera cookies direkt i din webbläsares inställningar. 
                  Nedan finns länkar till instruktioner för de vanligaste webbläsarna:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <a 
                    href="https://support.google.com/chrome/answer/95647" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="border border-[#e5e5e5] rounded-lg p-4 hover:border-[#e8485a] transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-[#222] group-hover:text-[#e8485a]">
                          Google Chrome
                        </h3>
                        <p className="text-xs text-[#666] mt-1">
                          Hantera cookies i Chrome
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#666]" />
                    </div>
                  </a>

                  <a 
                    href="https://support.mozilla.org/sv/kb/kakor" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="border border-[#e5e5e5] rounded-lg p-4 hover:border-[#e8485a] transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-[#222] group-hover:text-[#e8485a]">
                          Mozilla Firefox
                        </h3>
                        <p className="text-xs text-[#666] mt-1">
                          Hantera cookies i Firefox
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#666]" />
                    </div>
                  </a>

                  <a 
                    href="https://support.apple.com/sv-se/guide/safari/sfri11471/mac" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="border border-[#e5e5e5] rounded-lg p-4 hover:border-[#e8485a] transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-[#222] group-hover:text-[#e8485a]">
                          Safari
                        </h3>
                        <p className="text-xs text-[#666] mt-1">
                          Hantera cookies i Safari
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#666]" />
                    </div>
                  </a>

                  <a 
                    href="https://support.microsoft.com/sv-se/microsoft-edge/ta-bort-cookies-i-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="border border-[#e5e5e5] rounded-lg p-4 hover:border-[#e8485a] transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-[#222] group-hover:text-[#e8485a]">
                          Microsoft Edge
                        </h3>
                        <p className="text-xs text-[#666] mt-1">
                          Hantera cookies i Edge
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#666]" />
                    </div>
                  </a>
                </div>

                <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-4 mt-4">
                  <h3 className="font-semibold text-[#222] mb-2">Mobila enheter</h3>
                  <p className="mb-2">
                    För mobila enheter finns cookie-inställningar vanligtvis i webbläsarens inställningar:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li><strong>iPhone/iPad (Safari):</strong> Inställningar → Safari → Blockera cookies</li>
                    <li><strong>Android (Chrome):</strong> Chrome-appen → Inställningar → Webbplatsinställningar → Cookies</li>
                  </ul>
                </div>

                <div className="bg-[#fff5f6] border border-[#e8485a]/20 rounded-lg p-4 mt-4">
                  <p className="font-semibold text-[#222] mb-2">Do Not Track</p>
                  <p>
                    Vissa webbläsare har en "Do Not Track" (DNT)-funktion som skickar en signal till 
                    webbplatser att du inte vill bli spårad. Noweste respekterar DNT-signaler och 
                    anpassar vår användning av spårningscookies därefter.
                  </p>
                </div>
              </div>
            </section>

            {/* Kontakt */}
            <section id="kontakt" className="bg-white border border-[#e5e5e5] rounded-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Info className="w-6 h-6 text-[#e8485a]" />
                <h2 className="text-xl font-semibold text-[#222]">Frågor om cookies?</h2>
              </div>
              <div className="space-y-4 text-sm text-[#666] leading-relaxed">
                <p>
                  Om du har frågor om vår användning av cookies eller vill veta mer om hur vi 
                  skyddar din integritet, är du välkommen att kontakta oss:
                </p>

                <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-lg p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="font-semibold text-[#222] mb-2">E-post</p>
                      <a href="mailto:privacy@noweste.com" className="text-[#e8485a] hover:underline">
                        privacy@noweste.com
                      </a>
                    </div>

                    <div>
                      <p className="font-semibold text-[#222] mb-2">Telefon</p>
                      <p>08-123 456 78</p>
                      <p className="text-xs mt-1">Mån-Fre 09:00-17:00</p>
                    </div>

                    <div className="md:col-span-2">
                      <p className="font-semibold text-[#222] mb-2">Postadress</p>
                      <p>Noweste AB</p>
                      <p>Dataskydd/Cookie-frågor</p>
                      <p>Modevägen 123</p>
                      <p>114 51 Stockholm, Sverige</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-6">
                  <a 
                    href="/privacy" 
                    className="inline-flex items-center justify-center gap-2 border border-[#e5e5e5] rounded-lg px-6 py-3 hover:border-[#e8485a] hover:text-[#e8485a] transition-colors"
                  >
                    <Shield className="w-4 h-4" />
                    Läs vår integritetspolicy
                  </a>
                  <a 
                    href="/contact" 
                    className="inline-flex items-center justify-center gap-2 bg-[#e8485a] text-white rounded-lg px-6 py-3 hover:bg-[#d43750] transition-colors"
                  >
                    Kontakta oss
                  </a>
                </div>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}
