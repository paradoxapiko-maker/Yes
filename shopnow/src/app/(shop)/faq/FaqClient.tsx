"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  CreditCard,
  Flame,
  Headphones,
  HelpCircle,
  Mail,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  ThumbsDown,
  ThumbsUp,
  Truck,
  User,
  X,
} from "lucide-react";

interface FaqItem {
  id: string;
  q: string;
  a: string;
  link?: { label: string; href: string };
}

interface FaqSubcategory {
  id: string;
  label: string;
  items: FaqItem[];
}

interface FaqCategory {
  id: string;
  label: string;
  icon: typeof HelpCircle;
  isHot?: boolean;
  items?: FaqItem[];
  subcategories?: FaqSubcategory[];
}

const QUICK_SEARCH_TERMS = [
  "Frakt",
  "Retur",
  "Återbetalning",
  "Spårning",
  "Betalning",
  "Reklamation",
];

const SELF_SERVICE_TILES = [
  {
    label: "Spåra beställning",
    href: "/orders",
    icon: Package,
  },
  {
    label: "Fraktinformation",
    href: "/shipping",
    icon: Truck,
  },
  {
    label: "Retur & reklamation",
    href: "/returns",
    icon: RefreshCw,
  },
  {
    label: "Mitt konto",
    href: "/konto",
    icon: User,
  },
  {
    label: "Kontakta oss",
    href: "/contact",
    icon: Headphones,
  },
];

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "popular",
    label: "Populära frågor",
    icon: Flame,
    isHot: true,
    items: [
      {
        id: "hot-1",
        q: "Hur spårar jag min beställning?",
        a: "Logga in på ditt konto och gå till Mina beställningar. Där ser du aktuell status för din order och din leverans. Du får även uppdateringar via e-post när beställningen hanteras och skickas.",
        link: { label: "Gå till Mina beställningar", href: "/orders" },
      },
      {
        id: "hot-2",
        q: "Vad kostar frakten och när får jag fri frakt?",
        a: "Standardfrakt (2–4 arbetsdagar) kostar 49 kr och är helt gratis vid beställning från 390 kr. Expressfrakt (1–2 arbetsdagar) kostar 129 kr. Spårbar leverans ingår alltid.",
        link: { label: "Läs mer om frakt", href: "/shipping" },
      },
      {
        id: "hot-3",
        q: "Hur returnerar jag en vara?",
        a: "Du har 30 dagars öppet köp från att du mottagit din leverans. Anmäl returen via Mina beställningar eller mejla support@noweste.com med ditt ordernummer så får du en förbetald retursedel och tydliga returinstruktioner via e-post.",
        link: { label: "Läs fullständig returpolicy", href: "/returns" },
      },
      {
        id: "hot-4",
        q: "När får jag min återbetalning?",
        a: "När vi har mottagit och godkänt din retur återbetalas beloppet automatiskt till samma betalningsmetod som användes vid köpet. Beroende på betalningsmetod och bank tar det normalt 3–10 arbetsdagar innan pengarna syns på ditt konto.",
        link: { label: "Se återbetalningstider", href: "/returns#refund" },
      },
      {
        id: "hot-5",
        q: "Vilka betalningsmetoder accepterar Noweste?",
        a: "Vi erbjuder säkra och krypterade betalningar via Stripe Checkout med stöd för Visa, Mastercard, Swish, Klarna och Apple Pay.",
      },
      {
        id: "hot-6",
        q: "Hur reklamerar jag en felaktig eller skadad vara?",
        a: "Du har 3 års reklamationsrätt enligt svensk konsumentköplag. Kontakta vår kundservice på support@noweste.com med ditt ordernummer, en beskrivning av felet och gärna tydliga foton så hjälper vi dig vidare.",
        link: { label: "Läs om reklamation", href: "/returns#complaint" },
      },
      {
        id: "hot-7",
        q: "Kan jag ändra eller avboka min beställning?",
        a: "Du kan ändra leveransadress eller avboka din beställning så länge paketet inte har skickats. Kontakta support@noweste.com så snart som möjligt med ditt ordernummer. Har paketet redan skickats gäller 30 dagars öppet köp.",
      },
      {
        id: "hot-8",
        q: "Vem betalar för returfrakten?",
        a: "Vid retur inom ramen för vår returpolicy står Noweste för returfrakten med en förbetald retursedel. Vid godkänd reklamation står Noweste för samtliga kostnader.",
      },
      {
        id: "hot-9",
        q: "Kan jag byta en vara mot en annan storlek eller färg?",
        a: "För närvarande erbjuder vi inte direktbyten. Returnera den ursprungliga varan enligt vår returprocess och lägg en ny beställning på önskad storlek eller färg.",
      },
      {
        id: "hot-10",
        q: "Levererar Noweste utanför Sverige?",
        a: "För närvarande levererar Noweste inom Sverige. Aktuella leveransalternativ och fraktkostnader visas alltid i kassan innan du slutför köpet.",
      },
    ],
  },
  {
    id: "orders",
    label: "Beställningar",
    icon: ShoppingBag,
    subcategories: [
      {
        id: "orders-place",
        label: "Lägga beställning",
        items: [
          {
            id: "ord-1",
            q: "Hur lägger jag en beställning hos Noweste?",
            a: "Välj önskade produkter och eventuella varianter (t.ex. färg eller storlek) och klicka på Lägg i varukorg. Gå sedan till varukorgen och vidare till kassan där du fyller i leveransuppgifter, väljer fraktmetod och slutför betalningen säkert via Stripe Checkout.",
          },
          {
            id: "ord-2",
            q: "Kan jag handla utan att skapa ett konto?",
            a: "Ja, du kan slutföra ditt köp som gäst. Genom att skapa ett konto får du dock en samlad överblick över dina beställningar och kan enklare följa leveransstatus under Mina beställningar.",
          },
          {
            id: "ord-3",
            q: "Inkluderar priserna moms?",
            a: "Ja, alla priser på Noweste anges i svenska kronor (SEK) och inkluderar lagstadgad svensk moms. Eventuell fraktkostnad visas tydligt i kassan innan du bekräftar köpet.",
          },
        ],
      },
      {
        id: "orders-change",
        label: "Ändra & avboka",
        items: [
          {
            id: "ord-4",
            q: "Kan jag avboka min beställning efter att den lagts?",
            a: "Ja, du kan avboka din beställning kostnadsfritt fram till dess att den har skickats. Kontakta support@noweste.com så snart som möjligt och ange ditt ordernummer.",
          },
          {
            id: "ord-5",
            q: "Kan jag ändra leveransadress i efterhand?",
            a: "Så länge paketet inte har överlämnats till fraktbolaget kan vår kundservice hjälpa dig att uppdatera leveransadressen. Mejla support@noweste.com med ordernummer och korrekt adress. När paketet väl är skickat kan adressen tyvärr inte ändras.",
          },
        ],
      },
      {
        id: "orders-confirm",
        label: "Orderbekräftelse & historik",
        items: [
          {
            id: "ord-6",
            q: "Jag har inte fått någon orderbekräftelse — vad gör jag?",
            a: "Kontrollera först din skräppost- eller kampanjmapp. Om du ändå inte hittar bekräftelsen, kontakta support@noweste.com med e-postadressen du använde vid köpet så hjälper vi dig att kontrollera beställningen.",
          },
          {
            id: "ord-7",
            q: "Var ser jag min orderhistorik?",
            a: "Logga in på ditt konto och gå till Mina beställningar för att se dina pågående och tidigare beställningar samt orderdetaljer.",
            link: { label: "Öppna Mina beställningar", href: "/orders" },
          },
        ],
      },
    ],
  },
  {
    id: "payment",
    label: "Betalning",
    icon: CreditCard,
    subcategories: [
      {
        id: "payment-methods",
        label: "Betalningsmetoder",
        items: [
          {
            id: "pay-1",
            q: "Vilka betalningsmetoder kan jag välja i kassan?",
            a: "I kassan kan du betala med kort (Visa och Mastercard), Swish, Klarna samt Apple Pay. Samtliga betalningar hanteras säkert via Stripe Checkout.",
          },
          {
            id: "pay-2",
            q: "När dras betalningen från mitt konto?",
            a: "Vid kortbetalning och Apple Pay hanteras betalningen direkt i samband med att beställningen bekräftas via Stripe. Vid Swish sker betalningen omedelbart, och vid Klarna gäller de betalvillkor du väljer hos Klarna.",
          },
        ],
      },
      {
        id: "payment-security",
        label: "Säkerhet & problem",
        items: [
          {
            id: "pay-3",
            q: "Är det säkert att betala hos Noweste?",
            a: "Ja. All betalningsinformation överförs med SSL/TLS-kryptering via Stripe Checkout och vi sparar aldrig dina fullständiga kortuppgifter.",
          },
          {
            id: "pay-4",
            q: "Varför gick inte min betalning igenom?",
            a: "En nekad betalning kan bero på otillräckligt saldo, att kortet inte är öppet för internetköp, felaktiga uppgifter eller avbruten BankID-verifiering. Kontrollera dina uppgifter och försök igen, eller kontakta din bank eller support@noweste.com om problemet kvarstår.",
          },
        ],
      },
    ],
  },
  {
    id: "shipping",
    label: "Leverans & spårning",
    icon: Truck,
    subcategories: [
      {
        id: "shipping-options",
        label: "Fraktalternativ & priser",
        items: [
          {
            id: "ship-1",
            q: "Vilka fraktalternativ erbjuder ni?",
            a: "Du kan välja mellan Standardfrakt (49 kr, gratis vid köp från 390 kr) för spårbar leverans till ombud eller brevlåda, samt Expressfrakt (129 kr) för prioriterad hantering och snabbare leverans.",
            link: { label: "Se fullständig fraktinformation", href: "/shipping" },
          },
          {
            id: "ship-2",
            q: "Vilka leveranspartners använder Noweste?",
            a: "Vi samarbetar med etablerade leveranspartners i Sverige: PostNord, DB Schenker, DHL och Early Bird.",
          },
        ],
      },
      {
        id: "shipping-time",
        label: "Leveranstider",
        items: [
          {
            id: "ship-3",
            q: "Hur lång är leveranstiden?",
            a: "Standardfrakt tar normalt 2–4 helgfria arbetsdagar och Expressfrakt 1–2 helgfria arbetsdagar inom Sverige. Exakt beräknad leverans visas alltid i kassan.",
          },
          {
            id: "ship-4",
            q: "Levererar ni på helger och röda dagar?",
            a: "Leveranstider anges i helgfria vardagar (måndag–fredag). Under kampanjer, helger eller vid leverans till avlägsna postnummer kan leveranstiden avvika något.",
          },
        ],
      },
      {
        id: "shipping-tracking",
        label: "Spårning & utlämning",
        items: [
          {
            id: "ship-5",
            q: "Hur spårar jag mitt paket?",
            a: "Alla leveranser är spårbara. Du ser aktuell status genom att logga in och gå till Mina beställningar samt via aviseringar när paketet är på väg och redo för uthämtning.",
            link: { label: "Spåra under Mina beställningar", href: "/orders" },
          },
          {
            id: "ship-6",
            q: "Hur länge ligger mitt paket kvar hos ombud?",
            a: "Paket som levereras till ombud ligger normalt kvar i 14 dagar. Om paketet inte hämtas ut i tid returneras det till oss. Läs mer i våra användarvillkor.",
            link: { label: "Läs användarvillkor", href: "/terms" },
          },
          {
            id: "ship-7",
            q: "Vad gör jag om mitt paket är försenat eller skadat?",
            a: "Kontrollera först spårningsstatus under Mina beställningar. Om leveransen är kraftigt försenad eller om paketet är skadat vid utlämning, kontakta support@noweste.com med ordernummer och gärna bilder på skadan.",
          },
        ],
      },
    ],
  },
  {
    id: "returns",
    label: "Retur & återbetalning",
    icon: RefreshCw,
    subcategories: [
      {
        id: "returns-process",
        label: "Returprocess & öppet köp",
        items: [
          {
            id: "ret-1",
            q: "Hur lång är returfristen hos Noweste?",
            a: "Utöver lagstadgad 14 dagars ångerrätt enligt distansavtalslagen erbjuder Noweste 30 dagars öppet köp från den dag du mottagit din leverans.",
            link: { label: "Läs mer om retur & öppet köp", href: "/returns" },
          },
          {
            id: "ret-2",
            q: "Hur går en retur till steg för steg?",
            a: "1) Anmäl returen under Mina beställningar eller via support@noweste.com med ditt ordernummer. 2) Du får en förbetald retursedel och instruktioner via e-post. 3) Packa varan oanvänd i originalskick (gärna i originalförpackning) med etiketter kvar. 4) Lämna in paketet hos ombud och spara inlämningskvittot.",
          },
          {
            id: "ret-3",
            q: "Kostar det något att returnera?",
            a: "Nej, Noweste står för returfrakten vid retur enligt vår returpolicy med förbetald retursedel.",
          },
        ],
      },
      {
        id: "returns-conditions",
        label: "Returvillkor & byten",
        items: [
          {
            id: "ret-4",
            q: "Vilka varor kan inte returneras?",
            a: "Av hälso- och hygienskäl samt enligt lag omfattas inte öppnade hygienartiklar (t.ex. underkläder och baddräkter), öppnade smycken och örhängen, personanpassade/specialbeställda varor, presentkort eller digitala produkter av returrätten. Varor som skadats eller smutsats ner vid användning godkänns inte som retur.",
          },
          {
            id: "ret-5",
            q: "Kan jag byta en produkt mot en annan storlek?",
            a: "Vi erbjuder för närvarande inte direktbyten. Returnera den produkt som inte passar och lägg en ny beställning på önskad storlek eller färg.",
          },
        ],
      },
      {
        id: "returns-refund",
        label: "Återbetalning",
        items: [
          {
            id: "ret-6",
            q: "Hur och när sker återbetalningen?",
            a: "När vi mottagit och godkänt din retur återbetalas beloppet till samma betalningsmetod som användes vid köpet. Normal handläggningstid är 5–7 arbetsdagar för kort och Apple Pay, 3–5 arbetsdagar för Swish och 5–10 arbetsdagar för Klarna beroende på bank och betaltjänst.",
            link: { label: "Se återbetalningstabell", href: "/returns#refund" },
          },
          {
            id: "ret-7",
            q: "Hur vet jag att ni tagit emot min retur?",
            a: "Du får en bekräftelse via e-post så snart vi har mottagit och behandlat din retur.",
          },
        ],
      },
    ],
  },
  {
    id: "complaints",
    label: "Reklamation",
    icon: ShieldAlert,
    subcategories: [
      {
        id: "complaints-how",
        label: "Felaktig eller skadad vara",
        items: [
          {
            id: "comp-1",
            q: "Hur reklamerar jag en trasig eller felaktig produkt?",
            a: "Kontakta kundservice på support@noweste.com och ange ditt ordernummer, en kort beskrivning av felet samt gärna bilder på produkten (och emballaget vid transportskada).",
            link: { label: "Läs om reklamation", href: "/returns#complaint" },
          },
          {
            id: "comp-2",
            q: "Hur länge gäller reklamationsrätten?",
            a: "Enligt svensk konsumentköplag har du 3 års reklamationsrätt från köptillfället för ursprungliga fel på varan.",
          },
        ],
      },
      {
        id: "complaints-dispute",
        label: "Ersättning & tvistlösning",
        items: [
          {
            id: "comp-3",
            q: "Vad händer vid en godkänd reklamation?",
            a: "Vid godkänd reklamation står Noweste för samtliga kostnader. Du har rätt till avhjälpande (reparation), omleverans (ny vara), prisavdrag eller hävning av köpet enligt konsumentköplagen.",
          },
          {
            id: "comp-4",
            q: "Vart vänder jag mig om vi inte kommer överens?",
            a: "Vi strävar alltid efter att lösa ärenden direkt med dig. Om en tvist inte kan lösas kan du vända dig till Allmänna reklamationsnämnden (ARN, www.arn.se) eller EU-kommissionens plattform för tvistlösning online (ec.europa.eu/consumers/odr).",
          },
        ],
      },
    ],
  },
  {
    id: "account",
    label: "Mitt konto",
    icon: User,
    subcategories: [
      {
        id: "account-manage",
        label: "Skapa & hantera konto",
        items: [
          {
            id: "acc-1",
            q: "Hur skapar jag ett konto hos Noweste?",
            a: "Klicka på kontosymbolen i menyn och välj att registrera ett nytt konto med namn, e-postadress och lösenord. Därefter kan du se dina beställningar och hantera din önskelista.",
            link: { label: "Gå till Mitt konto", href: "/konto" },
          },
          {
            id: "acc-2",
            q: "Hur avslutar och raderar jag mitt konto?",
            a: "Kontakta kundservice på support@noweste.com eller vår dataskyddskontakt på privacy@noweste.com för att begära radering av ditt konto i enlighet med GDPR.",
          },
        ],
      },
      {
        id: "account-privacy",
        label: "Integritet & nyhetsbrev",
        items: [
          {
            id: "acc-3",
            q: "Hur hanterar Noweste mina personuppgifter och cookies?",
            a: "Vi behandlar dina personuppgifter i enlighet med GDPR och säljer aldrig dina uppgifter vidare. Du kan läsa fullständiga detaljer i vår integritetspolicy och cookiepolicy.",
            link: { label: "Läs integritetspolicy", href: "/privacy" },
          },
          {
            id: "acc-4",
            q: "Hur avregistrerar jag mig från nyhetsbrevet?",
            a: "Du kan när som helst avsluta din prenumeration via avregistreringslänken längst ner i nyhetsbrevet eller genom att kontakta support@noweste.com.",
          },
        ],
      },
    ],
  },
  {
    id: "support",
    label: "Kundservice & företag",
    icon: Headphones,
    items: [
      {
        id: "sup-1",
        q: "Hur kontaktar jag Nowestes kundservice?",
        a: "Du når vår kundservice via kontaktformuläret på vår Kontakta oss-sida eller via e-post på support@noweste.com. Ange gärna ditt ordernummer om frågan gäller en beställning.",
        link: { label: "Gå till Kontakta oss", href: "/contact" },
      },
      {
        id: "sup-2",
        q: "Vart vänder jag mig för press-, karriär- eller partnerfrågor?",
        a: "För media- och pressärenden: press@noweste.com. För karriär och spontanansökningar: careers@noweste.com. För samarbeten och partnerprogram: partners@noweste.com.",
        link: { label: "Läs mer om Noweste", href: "/about" },
      },
    ],
  },
];

function getCategoryItems(category: FaqCategory, subId: string | null): FaqItem[] {
  if (category.items) return category.items;
  if (!category.subcategories) return [];
  if (subId) {
    const match = category.subcategories.find((s) => s.id === subId);
    if (match) return match.items;
  }
  return category.subcategories.flatMap((s) => s.items);
}

function getAllItemsWithMeta(): Array<
  FaqItem & { categoryLabel: string; subcategoryLabel?: string }
> {
  const result: Array<
    FaqItem & { categoryLabel: string; subcategoryLabel?: string }
  > = [];
  const seen = new Set<string>();

  for (const cat of FAQ_CATEGORIES) {
    if (cat.isHot) continue;
    if (cat.items) {
      for (const item of cat.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          result.push({ ...item, categoryLabel: cat.label });
        }
      }
    }
    if (cat.subcategories) {
      for (const sub of cat.subcategories) {
        for (const item of sub.items) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            result.push({
              ...item,
              categoryLabel: cat.label,
              subcategoryLabel: sub.label,
            });
          }
        }
      }
    }
  }
  return result;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={i}
            className="bg-transparent text-[#2563eb] font-semibold"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

const RANK_COLORS = [
  "text-[#e53935]", // 1: red
  "text-[#f97316]", // 2: orange
  "text-[#d97706]", // 3: warm amber/gold
  "text-[#666666]", // 4: medium gray
  "text-[#999999]", // 5: light gray
];

export default function FaqClient() {
  const [searchInput, setSearchInput] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState<string>("popular");
  const [expandedSidebarCat, setExpandedSidebarCat] = useState<string | null>(
    null
  );
  const [activeSubcategoryId, setActiveSubcategoryId] = useState<string | null>(
    null
  );
  const [openQuestionId, setOpenQuestionId] = useState<string | null>("hot-1");
  const [showAllHot, setShowAllHot] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, "yes" | "no">>({});

  const activeCategory =
    FAQ_CATEGORIES.find((c) => c.id === activeCategoryId) ?? FAQ_CATEGORIES[0];

  const allSearchableItems = useMemo(() => getAllItemsWithMeta(), []);
  const normalizedQuery = searchInput.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return allSearchableItems.filter(
      (item) =>
        item.q.toLowerCase().includes(normalizedQuery) ||
        item.a.toLowerCase().includes(normalizedQuery) ||
        item.categoryLabel.toLowerCase().includes(normalizedQuery) ||
        (item.subcategoryLabel?.toLowerCase().includes(normalizedQuery) ??
          false)
    );
  }, [allSearchableItems, normalizedQuery]);

  const categoryItems = useMemo(
    () => getCategoryItems(activeCategory, activeSubcategoryId),
    [activeCategory, activeSubcategoryId]
  );

  const visibleCategoryItems =
    activeCategory.isHot && !showAllHot
      ? categoryItems.slice(0, 7)
      : categoryItems;

  const activeSubcategoryLabel = activeCategory.subcategories?.find(
    (s) => s.id === activeSubcategoryId
  )?.label;

  const handleSelectCategory = (cat: FaqCategory) => {
    setSearchInput("");
    setActiveCategoryId(cat.id);
    setActiveSubcategoryId(null);
    if (cat.subcategories && cat.subcategories.length > 0) {
      setExpandedSidebarCat((prev) => (prev === cat.id ? null : cat.id));
    } else {
      setExpandedSidebarCat(null);
    }
    const items = getCategoryItems(cat, null);
    setOpenQuestionId(items[0]?.id ?? null);
  };

  const handleSelectSubcategory = (catId: string, subId: string) => {
    setSearchInput("");
    setActiveCategoryId(catId);
    setExpandedSidebarCat(catId);
    setActiveSubcategoryId(subId);
    const cat = FAQ_CATEGORIES.find((c) => c.id === catId);
    if (cat) {
      const items = getCategoryItems(cat, subId);
      setOpenQuestionId(items[0]?.id ?? null);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      setOpenQuestionId(searchResults[0].id);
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
              Vanliga frågor (FAQ)
            </span>
          </nav>
        </div>
      </div>

      {/* Hero Banner + Centered Search Bar (SHEIN /faq/index exact pattern) */}
      <section className="bg-[#f4f4f4] border-b border-[#e5e5e5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14 text-center">
          <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-[#222222] mb-5">
            Vi är här för att hjälpa dig!
          </h1>

          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[540px] mx-auto flex items-stretch"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Populära sökningar: Återbetalning, Retur, Frakt"
                aria-label="Sök bland vanliga frågor"
                className="w-full h-12 pl-4 pr-10 bg-white border border-r-0 border-[#d9d9d9] text-sm text-[#222222] placeholder:text-[#888888] focus:outline-none focus:border-[#222222]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Rensa sökning"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#888888] hover:text-[#222222] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              aria-label="Sök"
              className="w-12 h-12 bg-[#222222] text-white flex items-center justify-center hover:bg-black transition-colors shrink-0 cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Search Chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-xs text-[#666666]">
            <span>Populära sökningar:</span>
            {QUICK_SEARCH_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setSearchInput(term)}
                className="px-2.5 py-1 bg-white border border-[#e5e5e5] text-[#444444] hover:border-[#222222] hover:text-[#222222] transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Self-Service Bar (SHEIN Självbetjäning strip) */}
      <section className="border-b border-[#ececec] bg-white">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {SELF_SERVICE_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className="group flex items-center justify-center sm:flex-col gap-2.5 sm:gap-1.5 border border-[#ececec] bg-[#fafafa] hover:border-[#222222] hover:bg-white px-3 py-3 text-center transition-colors"
                >
                  <Icon
                    className="h-4 w-4 sm:h-5 sm:w-5 text-[#222222] shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="text-xs font-semibold text-[#222222]">
                    {tile.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main FAQ Body (Desktop 2-Column Sidebar + Question Panel | Mobile Responsive Tabs) */}
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {normalizedQuery ? (
          /* ── Search Results Mode (SHEIN /faq/list style with blue keyword highlights) ── */
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#e5e5e5] pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#222222]">
                  Sökresultat
                </h2>
                <p className="text-xs sm:text-sm text-[#666666] mt-1">
                  {searchResults.length} resultat för &quot;{searchInput.trim()}
                  &quot;
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="text-xs font-bold uppercase tracking-wider text-[#222222] underline underline-offset-4 self-start sm:self-auto cursor-pointer"
              >
                Tillbaka till alla kategorier
              </button>
            </div>

            {searchResults.length === 0 ? (
              <div className="border border-[#e5e5e5] bg-[#fafafa] p-10 text-center space-y-3">
                <Search className="h-8 w-8 text-[#999999] mx-auto" />
                <h3 className="text-base font-bold text-[#222222]">
                  Inga träffar för &quot;{searchInput.trim()}&quot;
                </h3>
                <p className="text-sm text-[#666666] max-w-[440px] mx-auto">
                  Prova ett annat sökord eller välj en kategori nedan. Du kan
                  också kontakta vår kundservice direkt.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSearchInput("")}
                    className="bg-[#222222] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors cursor-pointer"
                  >
                    Visa alla frågor
                  </button>
                  <Link
                    href="/contact"
                    className="border border-[#222222] text-[#222222] px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-[#fafafa] transition-colors"
                  >
                    Kontakta oss
                  </Link>
                </div>
              </div>
            ) : (
              <div className="border-t border-b border-[#e5e5e5] divide-y divide-[#e5e5e5]">
                {searchResults.map((item) => {
                  const isOpen = openQuestionId === item.id;
                  const vote = feedback[item.id];
                  return (
                    <div key={item.id} className="bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenQuestionId(isOpen ? null : item.id)
                        }
                        aria-expanded={isOpen}
                        className="w-full py-4 px-1 flex items-start justify-between gap-4 text-left hover:bg-[#fafafa] transition-colors cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="text-[11px] font-medium text-[#888888]">
                            {item.categoryLabel}
                            {item.subcategoryLabel
                              ? ` / ${item.subcategoryLabel}`
                              : ""}
                          </div>
                          <h3 className="text-sm font-semibold text-[#222222]">
                            <HighlightText
                              text={item.q}
                              query={searchInput}
                            />
                          </h3>
                          {!isOpen && (
                            <p className="text-xs text-[#666666] line-clamp-2">
                              <HighlightText
                                text={item.a}
                                query={searchInput}
                              />
                            </p>
                          )}
                        </div>
                        <ChevronRight
                          className={`h-4 w-4 text-[#222222] shrink-0 mt-1 transition-transform ${
                            isOpen ? "rotate-90" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-1 pb-5 pt-1 space-y-4">
                          <p className="text-sm text-[#555555] leading-relaxed">
                            <HighlightText
                              text={item.a}
                              query={searchInput}
                            />
                          </p>
                          {item.link && (
                            <div>
                              <Link
                                href={item.link.href}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#222222] underline underline-offset-4 hover:opacity-70"
                              >
                                {item.link.label}
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#f0f0f0] text-xs text-[#666666]">
                            <span>Var svaret till hjälp?</span>
                            <button
                              type="button"
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [item.id]: "yes",
                                }))
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 border transition-colors cursor-pointer ${
                                vote === "yes"
                                  ? "border-[#222222] bg-[#222222] text-white"
                                  : "border-[#e5e5e5] hover:border-[#222222] text-[#444444]"
                              }`}
                            >
                              <ThumbsUp className="h-3 w-3" />
                              Ja
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [item.id]: "no",
                                }))
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 border transition-colors cursor-pointer ${
                                vote === "no"
                                  ? "border-[#222222] bg-[#222222] text-white"
                                  : "border-[#e5e5e5] hover:border-[#222222] text-[#444444]"
                              }`}
                            >
                              <ThumbsDown className="h-3 w-3" />
                              Nej
                            </button>
                            {vote && (
                              <span className="text-[#007d49] font-medium">
                                Tack för din återkoppling!
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* ── Category Browser Mode (SHEIN 2-Column Split on Desktop + Scrollable Tabs on Mobile) ── */
          <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-[260px_1fr] lg:gap-8 lg:items-start">
            {/* Mobile Category Tabs (< lg) */}
            <div className="lg:hidden space-y-2.5">
              <div
                role="tablist"
                aria-label="FAQ-kategorier"
                className="flex gap-2 overflow-x-auto pb-1 scrollbar-none"
              >
                {FAQ_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = activeCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectCategory(cat)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#222222] text-white border-[#222222]"
                          : "bg-[#f7f7f7] text-[#444444] border-[#e5e5e5] hover:border-[#222222]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Mobile Subcategory Chips */}
              {activeCategory.subcategories && (
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubcategoryId(null);
                      const items = getCategoryItems(activeCategory, null);
                      setOpenQuestionId(items[0]?.id ?? null);
                    }}
                    className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      activeSubcategoryId === null
                        ? "border-[#222222] bg-white font-bold text-[#222222]"
                        : "border-[#e5e5e5] bg-[#fafafa] text-[#666666]"
                    }`}
                  >
                    Alla i {activeCategory.label}
                  </button>
                  {activeCategory.subcategories.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() =>
                        handleSelectSubcategory(activeCategory.id, sub.id)
                      }
                      className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        activeSubcategoryId === sub.id
                          ? "border-[#222222] bg-white font-bold text-[#222222]"
                          : "border-[#e5e5e5] bg-[#fafafa] text-[#666666]"
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Left Category Tree Sidebar (SHEIN 260px expandable tree) */}
            <aside
              aria-label="Frågekategorier"
              className="hidden lg:block border border-[#ececec] bg-[#f7f7f7] sticky top-6"
            >
              <ul className="divide-y divide-[#ececec]">
                {FAQ_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = activeCategoryId === cat.id;
                  const isExpanded =
                    expandedSidebarCat === cat.id &&
                    Boolean(cat.subcategories?.length);

                  return (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        className={`w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left text-[13px] transition-colors cursor-pointer ${
                          isActive
                            ? "bg-white font-bold text-[#222222]"
                            : "bg-[#f7f7f7] font-medium text-[#444444] hover:bg-[#efefef] hover:text-[#222222]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? "text-[#222222]" : "text-[#666666]"
                            }`}
                            strokeWidth={1.75}
                          />
                          <span className="truncate">{cat.label}</span>
                        </span>
                        {cat.subcategories && cat.subcategories.length > 0 && (
                          <ChevronDown
                            className={`h-3.5 w-3.5 text-[#666666] shrink-0 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        )}
                      </button>

                      {/* Indented Subcategories */}
                      {isExpanded && cat.subcategories && (
                        <ul className="bg-white border-t border-[#f0f0f0] py-1.5">
                          {cat.subcategories.map((sub) => {
                            const isSubActive =
                              activeCategoryId === cat.id &&
                              activeSubcategoryId === sub.id;
                            return (
                              <li key={sub.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectSubcategory(cat.id, sub.id)
                                  }
                                  className={`w-full pl-10 pr-4 py-2 text-left text-xs transition-colors cursor-pointer ${
                                    isSubActive
                                      ? "font-bold text-[#222222] bg-[#f7f7f7]"
                                      : "text-[#666666] hover:text-[#222222] hover:bg-[#fafafa]"
                                  }`}
                                >
                                  {sub.label}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* Right Question & Answer Panel */}
            <main className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3.5 border-b border-[#e5e5e5]">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#222222]">
                    {activeSubcategoryLabel
                      ? `${activeCategory.label} – ${activeSubcategoryLabel}`
                      : activeCategory.label}
                  </h2>
                </div>
                <span className="text-xs text-[#888888]">
                  {categoryItems.length}{" "}
                  {categoryItems.length === 1 ? "fråga" : "frågor"}
                </span>
              </div>

              <div className="divide-y divide-[#ececec] border-b border-[#ececec]">
                {visibleCategoryItems.map((item, idx) => {
                  const isOpen = openQuestionId === item.id;
                  const vote = feedback[item.id];
                  const showRank = Boolean(activeCategory.isHot) && idx < 5;

                  return (
                    <div key={item.id} className="bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenQuestionId(isOpen ? null : item.id)
                        }
                        aria-expanded={isOpen}
                        className="w-full py-4 px-1 flex items-center justify-between gap-4 text-left hover:bg-[#fafafa] transition-colors cursor-pointer min-h-[48px]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {showRank ? (
                            <span
                              className={`w-5 shrink-0 text-center text-sm font-extrabold italic ${RANK_COLORS[idx]}`}
                            >
                              {idx + 1}
                            </span>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="w-5 shrink-0 flex items-center justify-center"
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-[#cccccc]" />
                            </span>
                          )}
                          <span
                            className={`text-sm leading-snug ${
                              isOpen
                                ? "font-bold text-[#222222]"
                                : "font-normal text-[#222222]"
                            }`}
                          >
                            {item.q}
                          </span>
                        </div>
                        <ChevronRight
                          className={`h-4 w-4 text-[#222222] shrink-0 transition-transform ${
                            isOpen ? "rotate-90" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="pl-9 pr-3 pb-5 pt-1 space-y-4">
                          <p className="text-sm text-[#555555] leading-relaxed">
                            {item.a}
                          </p>

                          {item.link && (
                            <div>
                              <Link
                                href={item.link.href}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#222222] underline underline-offset-4 hover:opacity-70 transition-opacity"
                              >
                                {item.link.label}
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          )}

                          {/* SHEIN "Var artikeln till hjälp?" Feedback Row */}
                          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#f0f0f0] text-xs text-[#666666]">
                            <span>Var svaret till hjälp?</span>
                            <button
                              type="button"
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [item.id]: "yes",
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 border transition-colors cursor-pointer ${
                                vote === "yes"
                                  ? "border-[#222222] bg-[#222222] text-white"
                                  : "border-[#e5e5e5] hover:border-[#222222] text-[#444444]"
                              }`}
                            >
                              <ThumbsUp className="h-3 w-3" />
                              Ja
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [item.id]: "no",
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 border transition-colors cursor-pointer ${
                                vote === "no"
                                  ? "border-[#222222] bg-[#222222] text-white"
                                  : "border-[#e5e5e5] hover:border-[#222222] text-[#444444]"
                              }`}
                            >
                              <ThumbsDown className="h-3 w-3" />
                              Nej
                            </button>
                            {vote && (
                              <span className="text-[#007d49] font-medium">
                                Tack för din återkoppling!
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* "Visa mer / Visa mindre" (SHEIN contact-us.html pattern for Hot FAQ) */}
              {activeCategory.isHot && categoryItems.length > 7 && (
                <div className="pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllHot((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                  >
                    {showAllHot ? "Visa mindre" : "Visa mer"}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        showAllHot ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
              )}
            </main>
          </div>
        )}
      </div>

      {/* Bottom Customer Service Band (SHEIN "Kan du inte hitta svar på din fråga?" band) */}
      <section className="border-t border-[#e5e5e5] bg-[#f7f7f7]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="bg-white border border-[#e5e5e5] px-6 py-8 sm:px-10 sm:py-10 text-center">
            <h2 className="text-lg sm:text-xl font-bold text-[#222222] mb-2">
              Hittar du inte svar på din fråga?
            </h2>
            <p className="text-sm text-[#666666] max-w-[520px] mx-auto mb-6">
              Vår kundservice hjälper dig gärna med frågor om beställningar,
              leveranser, returer och produkter.
            </p>

            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 bg-[#222222] text-white min-w-[240px] h-11 px-8 text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors"
            >
              Kontakta kundservice
            </Link>

            <div className="mt-8 pt-7 border-t border-[#ececec] grid grid-cols-1 md:grid-cols-2 gap-6 text-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#666666] mb-1.5">
                  E-postsupport
                </p>
                <a
                  href="mailto:support@noweste.com"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#222222] underline underline-offset-4 hover:opacity-70"
                >
                  <Mail className="h-4 w-4" />
                  support@noweste.com
                </a>
                <p className="text-xs text-[#666666] mt-1.5">
                  Ange gärna ditt ordernummer vid frågor om en beställning.
                </p>
              </div>

              <div className="md:border-l md:border-[#ececec] md:pl-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#666666] mb-2">
                  Informationssidor
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium text-[#444444]">
                  <Link
                    href="/shipping"
                    className="hover:text-[#222222] underline underline-offset-2"
                  >
                    Fraktinformation
                  </Link>
                  <Link
                    href="/returns"
                    className="hover:text-[#222222] underline underline-offset-2"
                  >
                    Retur &amp; reklamation
                  </Link>
                  <Link
                    href="/about"
                    className="hover:text-[#222222] underline underline-offset-2"
                  >
                    Om Noweste
                  </Link>
                  <Link
                    href="/terms"
                    className="hover:text-[#222222] underline underline-offset-2"
                  >
                    Användarvillkor
                  </Link>
                  <Link
                    href="/privacy"
                    className="hover:text-[#222222] underline underline-offset-2"
                  >
                    Integritetspolicy
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
