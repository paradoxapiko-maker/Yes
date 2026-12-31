import type { LanguageCode } from "@/lib/locales";
import type { DeliveryWithDetails, Product } from "@/types";

export type AiIntent =
  | "orders"
  | "shipping"
  | "returns"
  | "payment"
  | "sizing"
  | "cancel"
  | "account"
  | "human"
  | "product_search"
  | "greeting"
  | "thanks"
  | "fallback";

export interface AiSupportCopy {
  buttonLabel: string;
  headerTitle: string;
  onlineStatus: string;
  resetChat: string;
  close: string;
  welcomeTitle: string;
  welcomeBody: string;
  selfServiceTitle: string;
  tileOrders: string;
  tileShipping: string;
  tileReturns: string;
  tilePayment: string;
  inputPlaceholder: string;
  send: string;
  humanAgent: string;
  faqLink: string;
  helpfulPrompt: string;
  helpfulThanks: string;
  helpfulFallback: string;
  typing: string;
  quickChips: Array<{ id: AiIntent; label: string }>;
  viewAllOrders: string;
  signInToTrack: string;
  noOrdersYet: string;
  ordersFoundIntro: string;
  productSearchIntro: string;
  productSearchEmpty: string;
  backToTop: string;
}

type BaseLang =
  | "sv"
  | "en"
  | "nb"
  | "da"
  | "fi"
  | "de"
  | "fr"
  | "es"
  | "nl"
  | "pl";

function toBaseLang(lang: LanguageCode): BaseLang {
  if (lang === "en-US" || lang === "en-GB") return "en";
  return lang;
}

const COPY: Record<BaseLang, AiSupportCopy> = {
  sv: {
    buttonLabel: "AI Kundtjänst",
    headerTitle: "Noweste AI Kundtjänst",
    onlineStatus: "Online · Svarar direkt 24/7",
    resetChat: "Ny chatt",
    close: "Stäng",
    welcomeTitle: "Hej! Jag är Nowestes AI-assistent 👋",
    welcomeBody:
      "Jag hjälper dig direkt med beställningar, leveransspårning, frakt, returer, betalning, storlekar eller att hitta produkter.",
    selfServiceTitle: "Självbetjäning",
    tileOrders: "Spåra order",
    tileShipping: "Frakt & leverans",
    tileReturns: "Retur & återbetalning",
    tilePayment: "Betalning",
    inputPlaceholder: "Skriv din fråga här...",
    send: "Skicka",
    humanAgent: "Prata med kundtjänst",
    faqLink: "Vanliga frågor",
    helpfulPrompt: "Var detta till hjälp?",
    helpfulThanks: "Tack för din feedback!",
    helpfulFallback: "Behöver du mer hjälp? Kontakta vår kundservice nedan.",
    typing: "Noweste AI skriver...",
    quickChips: [
      { id: "orders", label: "Var är mitt paket?" },
      { id: "shipping", label: "Frakt & leveranstid" },
      { id: "returns", label: "Hur gör jag en retur?" },
      { id: "sizing", label: "Storleksguide" },
      { id: "human", label: "Kontakta kundtjänst" },
    ],
    viewAllOrders: "Öppna Mina beställningar",
    signInToTrack: "Logga in för att se dina beställningar",
    noOrdersYet:
      "Jag hittar inga aktiva beställningar på ditt konto just nu. När du lägger en order visas den automatiskt här och under Mina beställningar.",
    ordersFoundIntro: "Här är dina senaste beställningar och aktuell status:",
    productSearchIntro: "Här är produkter i sortimentet som matchar din fråga:",
    productSearchEmpty:
      "Jag hittade tyvärr ingen exakt produktmatchning just nu. Prova gärna ett annat sökord eller besök vår söksida.",
    backToTop: "Tillbaka till toppen",
  },
  en: {
    buttonLabel: "AI Support",
    headerTitle: "Noweste AI Support",
    onlineStatus: "Online · Instant replies 24/7",
    resetChat: "New chat",
    close: "Close",
    welcomeTitle: "Hi! I'm Noweste's AI Assistant 👋",
    welcomeBody:
      "I can help you instantly with orders, parcel tracking, shipping, returns, payments, sizing, or finding products.",
    selfServiceTitle: "Self-Service",
    tileOrders: "Track order",
    tileShipping: "Shipping & delivery",
    tileReturns: "Returns & refunds",
    tilePayment: "Payment",
    inputPlaceholder: "Ask a question...",
    send: "Send",
    humanAgent: "Contact live support",
    faqLink: "FAQ",
    helpfulPrompt: "Was this helpful?",
    helpfulThanks: "Thanks for your feedback!",
    helpfulFallback: "Need more help? Reach our support team below.",
    typing: "Noweste AI is typing...",
    quickChips: [
      { id: "orders", label: "Where is my order?" },
      { id: "shipping", label: "Shipping & delivery" },
      { id: "returns", label: "Return policy" },
      { id: "sizing", label: "Size guide" },
      { id: "human", label: "Contact support" },
    ],
    viewAllOrders: "Open My Orders",
    signInToTrack: "Sign in to view your orders",
    noOrdersYet:
      "No active orders were found on your account yet. Once you place an order, it will appear automatically here and in My Orders.",
    ordersFoundIntro: "Here are your latest orders and live tracking status:",
    productSearchIntro: "Here are matching items from our catalog:",
    productSearchEmpty:
      "I couldn't find an exact match right now. Try another keyword or browse our search page.",
    backToTop: "Back to top",
  },
  nb: {
    buttonLabel: "AI Kundeservice",
    headerTitle: "Noweste AI Kundeservice",
    onlineStatus: "Online · Svarer direkte 24/7",
    resetChat: "Ny chat",
    close: "Lukk",
    welcomeTitle: "Hei! Jeg er Nowestes AI-assistent 👋",
    welcomeBody:
      "Jeg hjelper deg direkte med bestillinger, pakkesporing, frakt, retur, betaling, størrelser eller produktsøk.",
    selfServiceTitle: "Selvbetjening",
    tileOrders: "Spor ordre",
    tileShipping: "Frakt & levering",
    tileReturns: "Retur & refusjon",
    tilePayment: "Betaling",
    inputPlaceholder: "Skriv spørsmålet ditt...",
    send: "Send",
    humanAgent: "Kontakt kundeservice",
    faqLink: "FAQ",
    helpfulPrompt: "Var dette nyttig?",
    helpfulThanks: "Takk for tilbakemeldingen!",
    helpfulFallback: "Trenger du mer hjelp? Kontakt oss nedenfor.",
    typing: "Noweste AI skriver...",
    quickChips: [
      { id: "orders", label: "Hvor er pakken min?" },
      { id: "shipping", label: "Frakt & leveringstid" },
      { id: "returns", label: "Returpolicy" },
      { id: "sizing", label: "Størrelsesguide" },
      { id: "human", label: "Kontakt oss" },
    ],
    viewAllOrders: "Åpne Mine bestillinger",
    signInToTrack: "Logg inn for å spore bestillinger",
    noOrdersYet: "Ingen aktive bestillinger funnet på kontoen din akkurat nå.",
    ordersFoundIntro: "Her er dine siste bestillinger og status:",
    productSearchIntro: "Her er produkter som matcher søket ditt:",
    productSearchEmpty: "Fant ingen eksakt match. Prøv gjerne et annet søkeord.",
    backToTop: "Tilbake til toppen",
  },
  da: {
    buttonLabel: "AI Kundeservice",
    headerTitle: "Noweste AI Kundeservice",
    onlineStatus: "Online · Svarer straks 24/7",
    resetChat: "Ny chat",
    close: "Luk",
    welcomeTitle: "Hej! Jeg er Nowestes AI-assistent 👋",
    welcomeBody:
      "Jeg hjælper dig straks med ordrer, pakkesporing, fragt, returnering, betaling, størrelser eller produktsøgning.",
    selfServiceTitle: "Selvbetjening",
    tileOrders: "Spor ordre",
    tileShipping: "Fragt & levering",
    tileReturns: "Retur & refundering",
    tilePayment: "Betaling",
    inputPlaceholder: "Skriv dit spørgsmål...",
    send: "Send",
    humanAgent: "Kontakt kundeservice",
    faqLink: "FAQ",
    helpfulPrompt: "Var dette hjælpsomt?",
    helpfulThanks: "Tak for din feedback!",
    helpfulFallback: "Brug for mere hjælp? Kontakt vores team nedenfor.",
    typing: "Noweste AI skriver...",
    quickChips: [
      { id: "orders", label: "Hvor er min pakke?" },
      { id: "shipping", label: "Fragt & levering" },
      { id: "returns", label: "Returnering" },
      { id: "sizing", label: "Størrelsesguide" },
      { id: "human", label: "Kontakt os" },
    ],
    viewAllOrders: "Åbn Mine ordrer",
    signInToTrack: "Log ind for at se dine ordrer",
    noOrdersYet: "Ingen aktive ordrer fundet på din konto lige nu.",
    ordersFoundIntro: "Her er dine seneste ordrer og status:",
    productSearchIntro: "Her er produkter der matcher din forespørgsel:",
    productSearchEmpty: "Ingen eksakt match fundet. Prøv et andet søgeord.",
    backToTop: "Tilbage til toppen",
  },
  fi: {
    buttonLabel: "AI Asiakaspalvelu",
    headerTitle: "Noweste AI Asiakaspalvelu",
    onlineStatus: "Online · Vastaa heti 24/7",
    resetChat: "Uusi keskustelu",
    close: "Sulje",
    welcomeTitle: "Hei! Olen Nowesten AI-avustaja 👋",
    welcomeBody:
      "Autan sinua heti tilauksissa, pakettien seurannassa, toimituksessa, palautuksissa, maksuissa ja tuotteiden haussa.",
    selfServiceTitle: "Itsepalvelu",
    tileOrders: "Seuraa tilausta",
    tileShipping: "Toimitus",
    tileReturns: "Palautukset",
    tilePayment: "Maksaminen",
    inputPlaceholder: "Kirjoita kysymyksesi...",
    send: "Lähetä",
    humanAgent: "Ota yhteyttä asiakaspalveluun",
    faqLink: "UKK",
    helpfulPrompt: "Oliko tästä apua?",
    helpfulThanks: "Kiitos palautteestasi!",
    helpfulFallback: "Tarvitsetko lisäapua? Ota yhteyttä alla.",
    typing: "Noweste AI kirjoittaa...",
    quickChips: [
      { id: "orders", label: "Missä pakettini on?" },
      { id: "shipping", label: "Toimitusaika & kulut" },
      { id: "returns", label: "Palautusohjeet" },
      { id: "sizing", label: "Koko-opas" },
      { id: "human", label: "Asiakaspalvelu" },
    ],
    viewAllOrders: "Avaa Omat tilaukset",
    signInToTrack: "Kirjaudu nähdäksesi tilauksesi",
    noOrdersYet: "Tililläsi ei löytynyt aktiivisia tilauksia juuri nyt.",
    ordersFoundIntro: "Tässä ovat viimeisimmät tilauksesi:",
    productSearchIntro: "Tässä on hakuasi vastaavia tuotteita:",
    productSearchEmpty: "Tarkkaa osumaa ei löytynyt. Kokeile toista hakusanaa.",
    backToTop: "Takaisin ylös",
  },
  de: {
    buttonLabel: "KI-Kundenservice",
    headerTitle: "Noweste KI-Kundenservice",
    onlineStatus: "Online · Sofortige Antwort 24/7",
    resetChat: "Neuer Chat",
    close: "Schließen",
    welcomeTitle: "Hallo! Ich bin der Noweste KI-Assistent 👋",
    welcomeBody:
      "Ich helfe dir sofort bei Bestellungen, Sendungsverfolgung, Versand, Rücksendungen, Zahlung, Größen und Produktsuche.",
    selfServiceTitle: "Selbstservice",
    tileOrders: "Bestellung verfolgen",
    tileShipping: "Versand & Lieferung",
    tileReturns: "Rückgabe & Erstattung",
    tilePayment: "Zahlung",
    inputPlaceholder: "Stelle deine Frage...",
    send: "Senden",
    humanAgent: "Kundenservice kontaktieren",
    faqLink: "FAQ",
    helpfulPrompt: "War das hilfreich?",
    helpfulThanks: "Danke für dein Feedback!",
    helpfulFallback: "Brauchst du weitere Hilfe? Kontaktiere uns unten.",
    typing: "Noweste KI schreibt...",
    quickChips: [
      { id: "orders", label: "Wo ist mein Paket?" },
      { id: "shipping", label: "Versandkosten & Zeit" },
      { id: "returns", label: "Rückgaberecht" },
      { id: "sizing", label: "Größentabelle" },
      { id: "human", label: "Kontakt" },
    ],
    viewAllOrders: "Meine Bestellungen öffnen",
    signInToTrack: "Anmelden, um Bestellungen zu sehen",
    noOrdersYet: "Aktuell wurden keine aktiven Bestellungen gefunden.",
    ordersFoundIntro: "Hier sind deine letzten Bestellungen:",
    productSearchIntro: "Passende Produkte aus unserem Sortiment:",
    productSearchEmpty:
      "Leider keine exakten Treffer gefunden. Versuche ein anderes Stichwort.",
    backToTop: "Nach oben",
  },
  fr: {
    buttonLabel: "Support IA",
    headerTitle: "Service Client IA Noweste",
    onlineStatus: "En ligne · Réponse instantanée 24/7",
    resetChat: "Nouveau chat",
    close: "Fermer",
    welcomeTitle: "Bonjour ! Je suis l'assistant IA Noweste 👋",
    welcomeBody:
      "Je vous aide instantanément pour vos commandes, suivi de colis, livraison, retours, paiements, tailles ou recherche produits.",
    selfServiceTitle: "Libre-service",
    tileOrders: "Suivre commande",
    tileShipping: "Livraison",
    tileReturns: "Retours & remboursement",
    tilePayment: "Paiement",
    inputPlaceholder: "Posez votre question...",
    send: "Envoyer",
    humanAgent: "Contacter le service client",
    faqLink: "FAQ",
    helpfulPrompt: "Cela vous a-t-il aidé ?",
    helpfulThanks: "Merci pour votre retour !",
    helpfulFallback: "Besoin d'aide supplémentaire ? Contactez-nous ci-dessous.",
    typing: "Noweste IA écrit...",
    quickChips: [
      { id: "orders", label: "Où est mon colis ?" },
      { id: "shipping", label: "Frais & délais" },
      { id: "returns", label: "Politique de retour" },
      { id: "sizing", label: "Guide des tailles" },
      { id: "human", label: "Nous contacter" },
    ],
    viewAllOrders: "Voir Mes commandes",
    signInToTrack: "Connectez-vous pour suivre vos commandes",
    noOrdersYet: "Aucune commande active trouvée sur votre compte.",
    ordersFoundIntro: "Voici vos dernières commandes et leur statut :",
    productSearchIntro: "Voici des produits correspondant à votre recherche :",
    productSearchEmpty: "Aucun résultat exact. Essayez un autre mot-clé.",
    backToTop: "Haut de page",
  },
  es: {
    buttonLabel: "Soporte IA",
    headerTitle: "Asistente IA Noweste",
    onlineStatus: "En línea · Respuesta al instante 24/7",
    resetChat: "Nuevo chat",
    close: "Cerrar",
    welcomeTitle: "¡Hola! Soy el asistente IA de Noweste 👋",
    welcomeBody:
      "Te ayudo al instante con pedidos, seguimiento de envíos, devoluciones, pagos, tallas o búsqueda de productos.",
    selfServiceTitle: "Autoservicio",
    tileOrders: "Rastrear pedido",
    tileShipping: "Envío y entrega",
    tileReturns: "Devoluciones",
    tilePayment: "Pago",
    inputPlaceholder: "Escribe tu pregunta...",
    send: "Enviar",
    humanAgent: "Contactar soporte",
    faqLink: "FAQ",
    helpfulPrompt: "¿Te ha sido útil?",
    helpfulThanks: "¡Gracias por tu opinión!",
    helpfulFallback: "¿Necesitas más ayuda? Contáctanos abajo.",
    typing: "Noweste IA escribiendo...",
    quickChips: [
      { id: "orders", label: "¿Dónde está mi pedido?" },
      { id: "shipping", label: "Envío y plazos" },
      { id: "returns", label: "Devoluciones" },
      { id: "sizing", label: "Guía de tallas" },
      { id: "human", label: "Contacto" },
    ],
    viewAllOrders: "Ver Mis pedidos",
    signInToTrack: "Inicia sesión para ver tus pedidos",
    noOrdersYet: "No hay pedidos activos en tu cuenta por el momento.",
    ordersFoundIntro: "Aquí tienes tus últimos pedidos y su estado:",
    productSearchIntro: "Productos que coinciden con tu búsqueda:",
    productSearchEmpty: "No encontré coincidencias exactas. Prueba otra palabra.",
    backToTop: "Volver arriba",
  },
  nl: {
    buttonLabel: "AI Klantenservice",
    headerTitle: "Noweste AI Klantenservice",
    onlineStatus: "Online · Direct antwoord 24/7",
    resetChat: "Nieuwe chat",
    close: "Sluiten",
    welcomeTitle: "Hallo! Ik ben de Noweste AI-assistent 👋",
    welcomeBody:
      "Ik help je direct met bestellingen, pakkettracking, verzending, retourzendingen, betaling, maten of producten zoeken.",
    selfServiceTitle: "Zelfservice",
    tileOrders: "Bestelling volgen",
    tileShipping: "Verzending",
    tileReturns: "Retour & terugbetaling",
    tilePayment: "Betaling",
    inputPlaceholder: "Stel je vraag...",
    send: "Verstuur",
    humanAgent: "Neem contact op",
    faqLink: "FAQ",
    helpfulPrompt: "Was dit nuttig?",
    helpfulThanks: "Bedankt voor je feedback!",
    helpfulFallback: "Meer hulp nodig? Neem hieronder contact op.",
    typing: "Noweste AI typt...",
    quickChips: [
      { id: "orders", label: "Waar is mijn pakket?" },
      { id: "shipping", label: "Verzendkosten & tijd" },
      { id: "returns", label: "Retourbeleid" },
      { id: "sizing", label: "Maattabel" },
      { id: "human", label: "Contact" },
    ],
    viewAllOrders: "Open Mijn bestellingen",
    signInToTrack: "Log in om je bestellingen te zien",
    noOrdersYet: "Geen actieve bestellingen gevonden op je account.",
    ordersFoundIntro: "Hier zijn je laatste bestellingen:",
    productSearchIntro: "Overeenkomende producten uit ons assortiment:",
    productSearchEmpty: "Geen exacte overeenkomst gevonden. Probeer een ander woord.",
    backToTop: "Naar boven",
  },
  pl: {
    buttonLabel: "Pomoc AI",
    headerTitle: "Asystent AI Noweste",
    onlineStatus: "Online · Natychmiastowa pomoc 24/7",
    resetChat: "Nowy czat",
    close: "Zamknij",
    welcomeTitle: "Cześć! Jestem asystentem AI Noweste 👋",
    welcomeBody:
      "Pomogę Ci od razu w sprawach zamówień, śledzenia paczek, wysyłki, zwrotów, płatności, rozmiarów i wyszukiwania produktów.",
    selfServiceTitle: "Samoobsługa",
    tileOrders: "Śledź zamówienie",
    tileShipping: "Wysyłka i dostawa",
    tileReturns: "Zwroty i reklamacje",
    tilePayment: "Płatność",
    inputPlaceholder: "Wpisz swoje pytanie...",
    send: "Wyślij",
    humanAgent: "Kontakt z obsługą",
    faqLink: "FAQ",
    helpfulPrompt: "Czy ta odpowiedź była pomocna?",
    helpfulThanks: "Dziękujemy za opinię!",
    helpfulFallback: "Potrzebujesz więcej pomocy? Skontaktuj się poniżej.",
    typing: "Noweste AI pisze...",
    quickChips: [
      { id: "orders", label: "Gdzie jest moja paczka?" },
      { id: "shipping", label: "Koszt i czas wysyłki" },
      { id: "returns", label: "Zwroty" },
      { id: "sizing", label: "Tabela rozmiarów" },
      { id: "human", label: "Kontakt" },
    ],
    viewAllOrders: "Otwórz Moje zamówienia",
    signInToTrack: "Zaloguj się, aby śledzić zamówienia",
    noOrdersYet: "Nie znaleziono aktywnych zamówień na Twoim koncie.",
    ordersFoundIntro: "Oto Twoje ostatnie zamówienia i ich status:",
    productSearchIntro: "Oto pasujące produkty z naszej oferty:",
    productSearchEmpty: "Nie znaleziono dokładnego dopasowania. Spróbuj innego słowa.",
    backToTop: "Do góry",
  },
};

export function getAiSupportCopy(lang: LanguageCode): AiSupportCopy {
  return COPY[toBaseLang(lang)];
}

export function detectAiIntent(rawInput: string): AiIntent {
  const q = rawInput.trim().toLowerCase();
  if (!q) return "fallback";

  if (
    /\b(hej|hejsan|tjena|hallå|hello|hi|hey|hei|hallo|bonjour|hola|cześć|moi)\b/i.test(
      q
    ) &&
    q.length < 28
  ) {
    return "greeting";
  }
  if (/\b(tack|thanks|thank you|takk|tak|kiitos|danke|merci|gracias|bedankt|dziękuję)\b/i.test(q)) {
    return "thanks";
  }
  if (
    /(spår|paket|order|beställning|var är|leveransstatus|track|parcel|where is my|mine bestillinger|pakke|tilaus|sendung|colis|pedido|paczka|bestelling)/i.test(
      q
    )
  ) {
    return "orders";
  }
  if (
    /(avbeställ|avbryt|ändra adress|cancel|change address|edit order|annuller|stornier|annuler|cancelar|anuluj)/i.test(
      q
    )
  ) {
    return "cancel";
  }
  if (
    /(retur|återbetal|reklam|byta|skadad|trasig|return|refund|exchange|damaged|defective|rückgabe|erstatt|rembours|devoluc|zwrot|palautus)/i.test(
      q
    )
  ) {
    return "returns";
  }
  if (
    /(frakt|leveranstid|leverans|express|fri frakt|shipping|delivery|postage|versand|livraison|envío|verzending|wysyłka|toimitus)/i.test(
      q
    )
  ) {
    return "shipping";
  }
  if (
    /(betal|kort|swish|klarna|stripe|apple pay|visa|mastercard|faktura|payment|pay|checkout|zahlung|paiement|pago|betaling|płatność|maksu)/i.test(
      q
    )
  ) {
    return "payment";
  }
  if (
    /(storlek|mått|passform|size|sizing|fit|chart|measurement|größe|taille|talla|maat|rozmiar|koko)/i.test(
      q
    )
  ) {
    return "sizing";
  }
  if (
    /(konto|logga in|lösenord|registrera|önskelista|account|login|sign in|password|wishlist|passwort|compte|cuenta|hasło)/i.test(
      q
    )
  ) {
    return "account";
  }
  if (
    /(människa|agent|kundtjänst|kundservice|kontakt|mejl|mail|telefon|ring|human|support|live agent|email|contact|mitarbeiter|conseiller|agente|obsługa)/i.test(
      q
    )
  ) {
    return "human";
  }

  return "product_search";
}

export interface AiReplyPayload {
  text: string;
  links?: Array<{ label: string; href: string }>;
  orders?: DeliveryWithDetails[];
  products?: Product[];
}

export function buildStaticIntentReply(
  intent: AiIntent,
  lang: LanguageCode,
  formatPrice: (sek: number) => string
): AiReplyPayload {
  const base = toBaseLang(lang);
  const freeThreshold = formatPrice(390);
  const stdCost = formatPrice(49);
  const expCost = formatPrice(129);
  const isSv = base === "sv";

  if (intent === "greeting") {
    return {
      text: isSv
        ? "Hej! 👋 Vad kan jag hjälpa dig med idag? Du kan fråga om din beställning, frakt, returer, betalning eller skriva en produkt du letar efter."
        : "Hello! 👋 How can I help you today? Ask about your order, shipping, returns, payment, or type a product you're looking for.",
    };
  }

  if (intent === "thanks") {
    return {
      text: isSv
        ? "Varsågod! 😊 Hör gärna av dig här igen om du har fler frågor."
        : "You're welcome! 😊 Feel free to ask anytime if you need anything else.",
    };
  }

  if (intent === "shipping") {
    return {
      text: isSv
        ? `Här är våra fraktalternativ:\n• Standardfrakt (2–4 arbetsdagar): ${stdCost} — GRATIS vid order över ${freeThreshold}\n• Expressfrakt (1–2 arbetsdagar): ${expCost}\n• Alla beställningar skickas med full spårning.`
        : `Here are our shipping options:\n• Standard shipping (2–4 business days): ${stdCost} — FREE on orders over ${freeThreshold}\n• Express shipping (1–2 business days): ${expCost}\n• All orders include full parcel tracking.`,
      links: [
        {
          label: isSv ? "Läs mer om frakt" : "Shipping info",
          href: "/shipping",
        },
        {
          label: isSv ? "Spåra beställning" : "Track orders",
          href: "/orders",
        },
      ],
    };
  }

  if (intent === "returns") {
    return {
      text: isSv
        ? "Hos Noweste har du alltid:\n• 30 dagars öppet köp från att du tagit emot paketet\n• Gratis returfrakt & smidig återbetalning via samma betalsätt\n• 3 års reklamationsrätt vid skadad eller felaktig vara\n\nAnmäl returen via Mina beställningar eller mejla support@noweste.com med ditt ordernummer."
        : "At Noweste you always get:\n• 30-day return window from delivery\n• Easy returns with refund to your original payment method\n• Full warranty coverage for damaged or defective items\n\nStart your return in My Orders or email support@noweste.com with your order number.",
      links: [
        {
          label: isSv ? "Retur & reklamation" : "Returns & Claims",
          href: "/returns",
        },
        {
          label: isSv ? "Mina beställningar" : "My Orders",
          href: "/orders",
        },
      ],
    };
  }

  if (intent === "payment") {
    return {
      text: isSv
        ? "Vi erbjuder 100% säkra och SSL-krypterade betalningar via Stripe Checkout med:\n• Visa & Mastercard\n• Swish\n• Klarna\n• Apple Pay\n\nAlla priser visas inklusive moms och valutan anpassas automatiskt efter ditt val i språk- och valutaväljaren."
        : "We offer 100% secure SSL-encrypted payments via Stripe Checkout supporting:\n• Visa & Mastercard\n• Klarna\n• Swish\n• Apple Pay\n\nAll prices include VAT and automatically adapt to your selected currency.",
      links: [
        { label: isSv ? "Gå till varukorgen" : "View Cart", href: "/cart" },
      ],
    };
  }

  if (intent === "sizing") {
    return {
      text: isSv
        ? "Snabb storleksguide (EU):\n• XS = EU 34 (Byst 80–84 cm · Midja 62–66 cm)\n• S = EU 36 (Byst 84–88 cm · Midja 66–70 cm)\n• M = EU 38 (Byst 88–92 cm · Midja 70–74 cm)\n• L = EU 40/42 (Byst 92–98 cm · Midja 74–80 cm)\n• XL = EU 44 (Byst 98–104 cm · Midja 80–86 cm)\n\nPå varje produktsida finns även en interaktiv Storleksguide (CM / IN)."
        : "Quick EU Size Guide:\n• XS = EU 34 (Bust 80–84 cm · Waist 62–66 cm)\n• S = EU 36 (Bust 84–88 cm · Waist 66–70 cm)\n• M = EU 38 (Bust 88–92 cm · Waist 70–74 cm)\n• L = EU 40/42 (Bust 92–98 cm · Waist 74–80 cm)\n• XL = EU 44 (Bust 98–104 cm · Waist 80–86 cm)\n\nEach product page also includes an interactive CM / IN Size Guide.",
    };
  }

  if (intent === "cancel") {
    return {
      text: isSv
        ? "Behöver du avbeställa eller ändra din leveransadress? Så länge ordern har status Behandling kan vår kundservice hjälpa dig direkt. Kontakta oss med ditt ordernummer så ordnar vi det så snabbt som möjligt!"
        : "Need to cancel an order or update your delivery address? As long as the order is still Processing, our support team can assist immediately. Contact us with your order number!",
      links: [
        { label: isSv ? "Kontakta kundservice" : "Contact Support", href: "/contact" },
        { label: isSv ? "Mina beställningar" : "My Orders", href: "/orders" },
      ],
    };
  }

  if (intent === "account") {
    return {
      text: isSv
        ? "På din kontosida (Egen sida) kan du se dina beställningar, spåra paket, hantera din önskelista och uppdatera dina uppgifter."
        : "In your Account page you can view your orders, track packages, manage your wishlist, and update your details.",
      links: [
        { label: isSv ? "Egen sida" : "My Account", href: "/konto" },
        { label: isSv ? "Logga in / Registrera" : "Sign In / Register", href: "/auth/login" },
      ],
    };
  }

  if (intent === "human") {
    return {
      text: isSv
        ? "Självklart! Vår kundservice hjälper dig gärna personligen:\n• E-post: support@noweste.com\n• Kontaktformulär: direkt på vår kontaktsida (svar vanligtvis inom 24 timmar på vardagar)."
        : "Of course! Our support team is happy to help you personally:\n• Email: support@noweste.com\n• Contact form: available on our Contact page (we typically reply within 24 hours on weekdays).",
      links: [
        { label: isSv ? "Gå till Kontakta oss" : "Go to Contact Us", href: "/contact" },
        { label: isSv ? "Vanliga frågor (FAQ)" : "Read FAQ", href: "/faq" },
      ],
    };
  }

  return {
    text: isSv
      ? "Jag kan hjälpa dig med spårning av beställningar, frakt, returer, betalning, storlekar och produktsökning. Välj ett ämne nedan eller skriv vad du letar efter!"
      : "I can help you with order tracking, shipping, returns, payments, sizing, and finding products. Choose a topic below or tell me what you're looking for!",
    links: [
      { label: isSv ? "Vanliga frågor (FAQ)" : "FAQ", href: "/faq" },
      { label: isSv ? "Kontakta oss" : "Contact Us", href: "/contact" },
    ],
  };
}
