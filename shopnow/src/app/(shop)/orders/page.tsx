import { cookies } from "next/headers";
import Link from "next/link";
import { LogIn, UserPlus, ShieldCheck } from "lucide-react";
import { ShoppingCartOrderIcon } from "@/components/ui/CustomIcons";
import { getDeliveriesForCustomer } from "@/lib/deliveries";
import OrdersClient from "@/components/orders/OrdersClient";
import { T } from "@/components/ui/T";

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
      <main className="bg-[#f6f6f6] lg:bg-[#f7f8fa] min-h-screen pb-24 lg:pb-16">
        <div className="max-w-[560px] mx-auto px-4 sm:px-6 py-10 lg:py-16">
          <div className="bg-white border border-[#e8e8e8] px-6 py-10 sm:px-10 text-center">
            <div className="mx-auto mb-4 inline-flex items-center gap-1.5 bg-[#edf9f2] px-3 py-1 text-[11.5px] font-semibold text-[#007d49]">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span><T k="dataProtected" /></span>
            </div>
            <div className="mx-auto w-14 h-14 bg-[#f7f8fa] flex items-center justify-center mb-4">
              <ShoppingCartOrderIcon className="h-6 w-6 text-[#222222]" />
            </div>
            <h1 className="text-[20px] font-bold text-[#222222] uppercase tracking-wide mb-2">
              <T k="myOrders" />
            </h1>
            <p className="text-[13px] text-[#666666] mb-6 max-w-md mx-auto leading-relaxed">
              <T k="ordersSignInPrompt" />
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/auth/login"
                className="inline-flex h-[44px] sm:min-w-[175px] items-center justify-center gap-2 bg-[#222222] text-white px-6 text-[13px] font-bold uppercase tracking-wider hover:bg-[#000000] transition-colors"
              >
                <LogIn className="h-4 w-4" /> <T k="signIn" />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex h-[44px] sm:min-w-[175px] items-center justify-center gap-2 border border-[#222222] bg-white text-[#222222] px-6 text-[13px] font-bold uppercase tracking-wider hover:bg-[#f6f6f6] transition-colors"
              >
                <UserPlus className="h-4 w-4" /> <T k="createAccount" />
              </Link>
            </div>
            <p className="mt-6 text-[12px] text-[#888888]">
              <T k="ordersAutoAppearHint" />
            </p>
          </div>
        </div>
      </main>
    );
  }

  const deliveries = await getDeliveriesForCustomer(identity);

  return (
    <main className="bg-[#f6f6f6] lg:bg-white min-h-screen pb-24 lg:pb-14 text-[#222222]">
      <OrdersClient initialDeliveries={deliveries} />
    </main>
  );
}
