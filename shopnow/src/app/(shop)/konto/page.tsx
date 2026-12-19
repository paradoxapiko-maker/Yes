import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  CreditCard,
  FileText,
  Headphones,
  Heart,
  HelpCircle,
  MessageSquare,
  Package,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
} from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";

export const metadata = {
  title: "Egen sida - Mitt konto",
};

const ORDER_STATUS_SHORTCUTS = [
  { label: "Obetalda", Icon: CreditCard, href: "/orders" },
  { label: "Behandling", Icon: Package, href: "/orders" },
  { label: "Har skickats", Icon: Truck, href: "/orders" },
  { label: "Recensioner", Icon: MessageSquare, href: "/orders" },
  { label: "Returer", Icon: RotateCcw, href: "/returns" },
];

export default async function KontoPage() {
  const store = await cookies();
  const userId = store.get("shopnow_user_id")?.value;
  const email = store.get("shopnow_customer_email")?.value;

  if (!userId && !email) {
    redirect("/auth/login");
  }

  const displayName = email ? email.split("@")[0] : "Kund";

  return (
    <main className="min-h-screen bg-[#f4f4f4] pb-24 lg:pb-14 text-[#222222]">
      <div className="mx-auto max-w-[1350px] px-3 sm:px-6 pt-4">
        {/* Brödsmula (desktop — SHEIN "Hem / Egen sida") */}
        <nav
          aria-label="Brödsmula"
          className="hidden lg:flex items-center gap-2 text-[12px] text-[#767676] mb-4"
        >
          <Link href="/" className="hover:text-[#222222] transition-colors">
            Hem
          </Link>
          <span>/</span>
          <span className="text-[#222222]">Egen sida</span>
        </nav>

        {/* ═══════════════════════════════════════════════════════════
            MOBILVY (< lg) — SHEIN m.shein.se "Jag"
            ═══════════════════════════════════════════════════════════ */}
        <div className="lg:hidden space-y-3">
          {/* Topprad: användarnamn + inställningar */}
          <div className="flex items-center justify-between px-1 py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#222222] text-[14px] font-bold uppercase text-white">
                {displayName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold text-[#222222]">
                  {displayName}
                </p>
                {email && (
                  <p className="truncate text-[11px] text-[#767676]">{email}</p>
                )}
              </div>
            </div>
            <Link
              href="/account"
              aria-label="Kontoinställningar"
              className="flex h-9 w-9 items-center justify-center text-[#222222]"
            >
              <Settings className="h-5 w-5" strokeWidth={1.75} />
            </Link>
          </div>

          {/* Snabbgenvägar-kort (rundat vitt kort på mobil) */}
          <div className="grid grid-cols-4 rounded-[8px] bg-white px-2 py-4 text-center">
            <Link
              href="/orders"
              className="flex flex-col items-center gap-1.5 text-[#222222]"
            >
              <Package className="h-5 w-5" strokeWidth={1.6} />
              <span className="text-[11px] text-[#444444]">Ordrar</span>
            </Link>
            <Link
              href="/wishlist"
              className="flex flex-col items-center gap-1.5 text-[#222222]"
            >
              <Heart className="h-5 w-5" strokeWidth={1.6} />
              <span className="text-[11px] text-[#444444]">Önskelista</span>
            </Link>
            <Link
              href="/cart"
              className="flex flex-col items-center gap-1.5 text-[#222222]"
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.6} />
              <span className="text-[11px] text-[#444444]">Varukorg</span>
            </Link>
            <Link
              href="/account"
              className="flex flex-col items-center gap-1.5 text-[#222222]"
            >
              <User className="h-5 w-5" strokeWidth={1.6} />
              <span className="text-[11px] text-[#444444]">Profil</span>
            </Link>
          </div>

          {/* Mina Beställningar-kort */}
          <section className="rounded-[8px] bg-white px-4 py-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-[#222222]">
                Mina Beställningar
              </h2>
              <Link
                href="/orders"
                className="inline-flex items-center gap-0.5 text-[12px] text-[#666666]"
              >
                <span>Visa alla</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-5 gap-1 text-center">
              {ORDER_STATUS_SHORTCUTS.map(({ label, Icon, href }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex flex-col items-center gap-1.5 py-1 text-[#222222]"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.6} />
                  <span className="text-[10px] leading-tight text-[#444444]">
                    {label}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Andra Service-kort (SHEIN mobil) */}
          <section className="rounded-[8px] bg-white px-4 py-4">
            <h2 className="mb-4 text-[14px] font-bold text-[#222222]">
              Andra Service
            </h2>
            <div className="grid grid-cols-4 gap-2 text-center">
              <Link
                href="/contact"
                className="flex flex-col items-center gap-1.5 py-1 text-[#222222]"
              >
                <Headphones className="h-5 w-5" strokeWidth={1.6} />
                <span className="text-[11px] leading-tight text-[#444444]">
                  Kundservice
                </span>
              </Link>
              <Link
                href="/faq"
                className="flex flex-col items-center gap-1.5 py-1 text-[#222222]"
              >
                <HelpCircle className="h-5 w-5" strokeWidth={1.6} />
                <span className="text-[11px] leading-tight text-[#444444]">
                  Vanliga frågor
                </span>
              </Link>
              <Link
                href="/shipping"
                className="flex flex-col items-center gap-1.5 py-1 text-[#222222]"
              >
                <Truck className="h-5 w-5" strokeWidth={1.6} />
                <span className="text-[11px] leading-tight text-[#444444]">
                  Leverans
                </span>
              </Link>
              <Link
                href="/privacy"
                className="flex flex-col items-center gap-1.5 py-1 text-[#222222]"
              >
                <FileText className="h-5 w-5" strokeWidth={1.6} />
                <span className="text-[11px] leading-tight text-[#444444]">
                  Policyer
                </span>
              </Link>
            </div>
          </section>

          {/* Logga ut */}
          <div className="rounded-[8px] bg-white px-4 py-3.5 text-center">
            <LogoutButton className="justify-center font-semibold text-[#222222]" />
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            DATORVY (lg+) — SHEIN 3-kolumns "Egen sida"
            ═══════════════════════════════════════════════════════════ */}
        <div className="hidden lg:flex items-start gap-5">
          {/* Vänster sidomeny (240px) */}
          <aside className="w-[240px] shrink-0 bg-white px-5 py-6">
            <h1 className="text-[18px] font-bold text-[#222222] mb-5">
              Egen sida
            </h1>

            <div className="space-y-5 text-[13px]">
              <div>
                <h2 className="mb-2.5 text-[14px] font-bold text-[#222222]">
                  Mitt Konto
                </h2>
                <ul className="space-y-2 text-[#666666]">
                  <li>
                    <Link
                      href="/account"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <User className="h-4 w-4" strokeWidth={1.6} />
                      <span>Min Profil</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/orders"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <Package className="h-4 w-4" strokeWidth={1.6} />
                      <span>Mina Beställningar</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/wishlist"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <Heart className="h-4 w-4" strokeWidth={1.6} />
                      <span>Önskelista</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-[#f0f0f0] pt-4">
                <h2 className="mb-2.5 text-[14px] font-bold text-[#222222]">
                  Kundservice
                </h2>
                <ul className="space-y-2 text-[#666666]">
                  <li>
                    <Link
                      href="/contact"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <Headphones className="h-4 w-4" strokeWidth={1.6} />
                      <span>Kontakta oss</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/faq"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <HelpCircle className="h-4 w-4" strokeWidth={1.6} />
                      <span>Vanliga frågor</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-[#f0f0f0] pt-4">
                <h2 className="mb-2.5 text-[14px] font-bold text-[#222222]">
                  Policy
                </h2>
                <ul className="space-y-2 text-[#666666]">
                  <li>
                    <Link
                      href="/shipping"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <Truck className="h-4 w-4" strokeWidth={1.6} />
                      <span>Leveranskostnader</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/returns"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={1.6} />
                      <span>Returpolicy</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/privacy"
                      className="flex items-center gap-2 hover:text-[#000000] transition-colors"
                    >
                      <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                      <span>Integritetspolicy</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-[#f0f0f0] pt-4">
                <LogoutButton />
              </div>
            </div>
          </aside>

          {/* Mittenkolumn: Hälsning + Mina Beställningar */}
          <div className="min-w-0 flex-1 space-y-4">
            {/* Hälsningskort */}
            <section className="bg-white px-6 py-6">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#f0f0f0]">
                <div>
                  <h2 className="text-[20px] font-bold text-[#222222]">
                    Hallå, {displayName}
                  </h2>
                  {email && (
                    <p className="mt-0.5 text-[12px] text-[#767676]">{email}</p>
                  )}
                </div>
                <Link
                  href="/account"
                  className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#222222] hover:text-[#fa6338] transition-colors"
                >
                  <span>Min Profil</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-5 grid grid-cols-4 gap-4 text-center">
                <Link
                  href="/orders"
                  className="group flex flex-col items-center gap-1.5 py-2 hover:bg-[#fafafa] transition-colors"
                >
                  <Package
                    className="h-6 w-6 text-[#222222]"
                    strokeWidth={1.5}
                  />
                  <span className="text-[12px] text-[#666666] group-hover:text-[#000000]">
                    Beställningar
                  </span>
                </Link>
                <Link
                  href="/wishlist"
                  className="group flex flex-col items-center gap-1.5 py-2 hover:bg-[#fafafa] transition-colors"
                >
                  <Heart
                    className="h-6 w-6 text-[#222222]"
                    strokeWidth={1.5}
                  />
                  <span className="text-[12px] text-[#666666] group-hover:text-[#000000]">
                    Önskelista
                  </span>
                </Link>
                <Link
                  href="/cart"
                  className="group flex flex-col items-center gap-1.5 py-2 hover:bg-[#fafafa] transition-colors"
                >
                  <ShoppingBag
                    className="h-6 w-6 text-[#222222]"
                    strokeWidth={1.5}
                  />
                  <span className="text-[12px] text-[#666666] group-hover:text-[#000000]">
                    Varukorg
                  </span>
                </Link>
                <Link
                  href="/contact"
                  className="group flex flex-col items-center gap-1.5 py-2 hover:bg-[#fafafa] transition-colors"
                >
                  <Headphones
                    className="h-6 w-6 text-[#222222]"
                    strokeWidth={1.5}
                  />
                  <span className="text-[12px] text-[#666666] group-hover:text-[#000000]">
                    Kundservice
                  </span>
                </Link>
              </div>
            </section>

            {/* Mina Beställningar-kort */}
            <section className="bg-white px-6 py-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#222222]">
                  Mina Beställningar
                </h2>
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#666666] hover:text-[#000000]"
                >
                  <span>Visa Alla</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-5 gap-3 text-center">
                {ORDER_STATUS_SHORTCUTS.map(({ label, Icon, href }) => (
                  <Link
                    key={label}
                    href={href}
                    className="group flex flex-col items-center gap-2 py-3 hover:bg-[#fafafa] transition-colors"
                  >
                    <Icon
                      className="h-6 w-6 text-[#222222]"
                      strokeWidth={1.5}
                    />
                    <span className="text-[12px] text-[#666666] group-hover:text-[#000000]">
                      {label}
                    </span>
                  </Link>
                ))}
              </div>

              <div className="mt-6 bg-[#fafafa] py-10 text-center">
                <p className="text-[13px] text-[#767676]">
                  Se status och spårning för alla dina beställningar.
                </p>
                <Link
                  href="/orders"
                  className="mt-4 inline-flex h-10 items-center justify-center bg-[#000000] px-7 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] transition-colors"
                >
                  Gå till mina beställningar
                </Link>
              </div>
            </section>
          </div>

          {/* Högerkolumn: Kundservice, Önskelista, Policy */}
          <aside className="w-[290px] shrink-0 space-y-4">
            <section className="bg-white px-5 py-5">
              <h2 className="mb-4 text-[15px] font-bold text-[#222222]">
                Kundservice
              </h2>
              <div className="grid grid-cols-2 gap-3 text-center">
                <Link
                  href="/contact"
                  className="group flex flex-col items-center gap-1.5 py-2 hover:bg-[#fafafa] transition-colors"
                >
                  <Headphones
                    className="h-5 w-5 text-[#222222]"
                    strokeWidth={1.6}
                  />
                  <span className="text-[12px] text-[#666666] group-hover:text-[#000000]">
                    Kontakta oss
                  </span>
                </Link>
                <Link
                  href="/faq"
                  className="group flex flex-col items-center gap-1.5 py-2 hover:bg-[#fafafa] transition-colors"
                >
                  <HelpCircle
                    className="h-5 w-5 text-[#222222]"
                    strokeWidth={1.6}
                  />
                  <span className="text-[12px] text-[#666666] group-hover:text-[#000000]">
                    Vanliga frågor
                  </span>
                </Link>
              </div>
            </section>

            <Link
              href="/wishlist"
              className="flex items-center justify-between bg-white px-5 py-4 hover:bg-[#fafafa] transition-colors"
            >
              <span className="text-[15px] font-bold text-[#222222]">
                Önskelista
              </span>
              <span className="inline-flex items-center gap-0.5 text-[12px] text-[#666666]">
                <span>Visa</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              href="/products"
              className="flex items-center justify-between bg-white px-5 py-4 hover:bg-[#fafafa] transition-colors"
            >
              <span className="text-[15px] font-bold text-[#222222]">
                Fortsätt shoppa
              </span>
              <span className="inline-flex items-center gap-0.5 text-[12px] text-[#666666]">
                <span>Utforska</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
