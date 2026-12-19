"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { useCartStore } from "@/store/cartStore";
import { CheckIcon } from "@/components/checkout/fields";
import { ShieldCheck } from "lucide-react";

interface OrderDetails {
  orderNumber: string;
  total: number;
  email: string;
  customerName: string;
}

function CheckoutSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const { clearCart } = useCartStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderDetails | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError("Ingen betalningssession hittades.");
      setLoading(false);
      return;
    }

    const processOrder = async () => {
      try {
        const res = await fetch("/api/process-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error ?? "Kunde inte behandla beställningen.");
          return;
        }

        setOrder({
          orderNumber: data.orderNumber,
          total: data.total,
          email: data.email,
          customerName: data.customerName,
        });

        // Rensa varukorgen efter lyckad betalning
        clearCart();
      } catch (err) {
        console.error("Order processing error:", err);
        setError("Ett fel uppstod vid beställningen.");
      } finally {
        setLoading(false);
      }
    };

    processOrder();
  }, [sessionId, clearCart]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f7f7]">
        <div className="mx-auto max-w-[640px] px-4 py-10 sm:px-6">
          <div className="mt-8 rounded-md border border-[#ececec] bg-white px-6 py-12 text-center sm:px-12">
            <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-[#f0f0f0] border-t-[#111]"></div>
            <p className="mt-5 text-sm text-[#777]">Behandlar din beställning...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-[#f7f7f7]">
        <div className="mx-auto max-w-[640px] px-4 py-10 sm:px-6">
          <div className="mt-8 rounded-md border border-[#ececec] bg-white px-6 py-12 text-center sm:px-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#fdf0f2]">
              <span className="text-2xl text-[#c73348]">✕</span>
            </div>
            <h1 className="mt-5 text-xl font-bold text-[#111]">Något gick fel</h1>
            <p className="mt-2 text-sm text-[#777]">{error || "Kunde inte behandla beställningen."}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/checkout">
                <Button variant="secondary" size="lg" className="w-full rounded-md px-8 sm:w-auto">
                  Tillbaka till kassan
                </Button>
              </Link>
              <Link
                href="/"
                className="text-sm font-medium text-[#e8485a] transition hover:underline"
              >
                Startsidan
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f7f7]">
      <div className="mx-auto max-w-[640px] px-4 py-10 sm:px-6">
        <div className="mt-8 rounded-md border border-[#ececec] bg-white px-6 py-12 text-center sm:px-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#111]">
            <CheckIcon />
          </div>
          <h1 className="mt-5 text-xl font-bold text-[#111]">Tack för din beställning!</h1>
          <p className="mt-2 text-sm text-[#777]">
            Din betalning har genomförts och beställningen behandlas nu.
          </p>

          <div className="mx-auto mt-6 max-w-sm rounded-md bg-[#fafafa] px-4 py-4 text-left">
            <div className="flex justify-between text-sm">
              <span className="text-[#777]">Ordernummer</span>
              <span className="font-semibold text-[#111]">
                {order.orderNumber?.trim() || "Ditt ordernummer ges strax."}
              </span>
            </div>
            <div className="mt-2 flex justify-between text-sm">
              <span className="text-[#777]">Totalt</span>
              <span className="font-semibold text-[#111]">
                {order.total.toLocaleString("sv-SE")} kr
              </span>
            </div>
            <div className="mt-2 flex justify-between text-sm">
              <span className="text-[#777]">E-post</span>
              <span className="font-medium text-[#111]">{order.email}</span>
            </div>
            <div className="mt-2 flex justify-between text-sm">
              <span className="text-[#777]">Namn</span>
              <span className="font-medium text-[#111]">{order.customerName}</span>
            </div>
          </div>

          <p className="mt-4 text-xs text-[#999]">
            En orderbekräftelse har skickats till din e-postadress.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/products">
              <Button variant="secondary" size="lg" className="w-full rounded-md px-8 sm:w-auto">
                Fortsätt shoppa
              </Button>
            </Link>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-sm font-medium text-[#e8485a] transition hover:underline"
            >
              Tillbaka till startsidan
            </button>
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-[#999]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Betald via Stripe · 30 dagars öppet köp
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f7f7f7]">
          <div className="mx-auto max-w-[640px] px-4 py-10 sm:px-6">
            <div className="mt-8 rounded-md border border-[#ececec] bg-white px-6 py-12 text-center sm:px-12">
              <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-[#f0f0f0] border-t-[#111]"></div>
              <p className="mt-5 text-sm text-[#777]">Laddar...</p>
            </div>
          </div>
        </main>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
