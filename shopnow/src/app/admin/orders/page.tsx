import { cookies } from "next/headers";
import Link from "next/link";
import { LogIn, ShieldCheck } from "lucide-react";
import AdminOrderLinkClient from "@/components/admin/AdminOrderLinkClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin – Koppla order & spårning",
};

export default async function AdminOrdersPage() {
  const store = await cookies();
  const isAuthenticated = Boolean(
    store.get("shopnow_user_id")?.value ||
      store.get("shopnow_customer_email")?.value
  );

  if (!isAuthenticated) {
    return (
      <main className="bg-[#f4f4f4] min-h-screen py-14 px-4">
        <div className="max-w-[520px] mx-auto bg-white border border-[#e5e5e5] p-8 text-center">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-[2px] bg-[#eff8ed] px-3 py-1 text-xs font-medium text-[#007d49]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Inloggning krävs</span>
          </div>
          <h1 className="text-lg font-bold text-[#222222] mb-2">
            Admin – Order &amp; Leverans
          </h1>
          <p className="text-xs sm:text-sm text-[#666666] mb-6">
            Logga in för att slå upp artikel-/leveransnummer och koppla spårnings- eller ordernummer.
          </p>
          <Link
            href="/auth/login"
            className="inline-flex h-10 items-center justify-center gap-2 bg-[#222222] text-white px-6 text-xs font-bold uppercase tracking-wider hover:bg-[#000000] transition-colors"
          >
            <LogIn className="h-4 w-4" /> Logga in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#f4f4f4] min-h-screen pb-16">
      <div className="max-w-[960px] mx-auto px-4 pt-5 flex justify-end">
        <Link
          href="/admin/promo"
          className="inline-flex items-center gap-1.5 h-8 px-3 bg-white border border-[#e5e5e5] hover:border-[#222222] text-xs font-semibold text-[#222222] transition-colors"
        >
          Hantera kampanjheader →
        </Link>
      </div>
      <AdminOrderLinkClient />
    </main>
  );
}
