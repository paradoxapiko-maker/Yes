import { cookies } from "next/headers";
import Link from "next/link";
import { Package, LogIn, UserPlus, ShieldCheck } from "lucide-react";
import { getDeliveriesForCustomer } from "@/lib/deliveries";
import OrdersClient from "@/components/orders/OrdersClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mina beställningar",
};

export default async function OrdersPage() {
  const store = await cookies();
  const identity = {
    userId: store.get("shopnow_user_id")?.value ?? null,
    email: store.get("shopnow_customer_email")?.value ?? null,
  };

  if (!identity.userId && !identity.email) {
    return (
      <main className="bg-[#f4f4f4] min-h-screen pb-24 lg:pb-14">
        <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white border border-[#e5e5e5] px-6 py-10 sm:px-10 text-center">
            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-[2px] bg-[#eff8ed] px-3 py-1 text-[12px] font-medium text-[#007d49]">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Dina uppgifter är skyddade</span>
            </div>
            <div className="mx-auto w-14 h-14 bg-[#f6f6f6] flex items-center justify-center mb-4">
              <Package className="h-6 w-6 text-[#666666]" strokeWidth={1.6} />
            </div>
            <h1 className="text-[20px] font-bold text-[#222222] uppercase tracking-wide mb-2">
              Mina beställningar
            </h1>
            <p className="text-[13px] text-[#666666] mb-6 max-w-md mx-auto leading-relaxed">
              Logga in för att se dina beställningar, spåra dina paket och följa
              leveransstatus steg för steg i realtid.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/auth/login"
                className="inline-flex h-[46px] sm:min-w-[170px] items-center justify-center gap-2 bg-[#000000] text-white px-6 text-[13px] font-bold uppercase tracking-wider hover:bg-[#333333] transition-colors"
              >
                <LogIn className="h-4 w-4" /> Logga in
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex h-[46px] sm:min-w-[170px] items-center justify-center gap-2 border border-[#000000] bg-white text-[#000000] px-6 text-[13px] font-bold uppercase tracking-wider hover:bg-[#f6f6f6] transition-colors"
              >
                <UserPlus className="h-4 w-4" /> Skapa konto
              </Link>
            </div>
            <p className="mt-6 text-[12px] text-[#767676]">
              Har du nyligen lagt en beställning? Dina ordrar visas här
              automatiskt efter genomfört köp.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const deliveries = await getDeliveriesForCustomer(identity);

  return (
    <main className="bg-white min-h-screen pb-24 lg:pb-14 text-[#222222]">
      <OrdersClient initialDeliveries={deliveries} />
    </main>
  );
}
