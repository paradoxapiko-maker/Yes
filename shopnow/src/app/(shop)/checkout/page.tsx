"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Check,
  ChevronRight,
  CreditCard,
  Headphones,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { ShoppingBasketFavoriteIcon } from "@/components/ui/CustomIcons";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import {
  AddressForm,
  CheckIcon,
  CountrySelect,
  Field,
  RadioOption,
  SectionCard,
  TextInput,
} from "@/components/checkout/fields";
import MobileSheinCheckout from "@/components/checkout/MobileSheinCheckout";
import CouponCodeBox from "@/components/cart/CouponCodeBox";
import type { Product } from "@/types";

const FREE_SHIPPING_THRESHOLD = 390;
const TEST_PRODUCT_SLUG = "testprodukt-1kr";

type ShippingMethod = "standard" | "express";

interface ProductDetails {
  color?: string;
  size?: string | null;
  image?: string | null;
  slug?: string;
  price?: number;
  comparePrice?: number | null;
}

interface OrderResult {
  orderNumber: string;
  total: number;
}

const COUNTRY_PHONE_PREFIX: Record<string, string> = {
  Sverige: "SE +46",
  Norge: "NO +47",
  Danmark: "DK +45",
  Finland: "FI +358",
  Tyskland: "DE +49",
  Storbritannien: "UK +44",
  Frankrike: "FR +33",
  Spanien: "ES +34",
  Italien: "IT +39",
  Nederländerna: "NL +31",
  Polen: "PL +48",
};

function CheckoutSteps({ current }: { current: number }) {
  const { t } = useLocale();
  const steps = [t.cart, t.orders, t.paymentMethod, t.done];
  return (
    <nav
      aria-label="Checkout"
      className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[13px] sm:text-[15px] text-[#959595]"
    >
      {steps.map((step, index) => (
        <div key={step} className="flex items-center gap-2.5">
          {index > 0 && (
            <ChevronRight
              className="h-3.5 w-3.5 text-[#cccccc]"
              strokeWidth={1.75}
            />
          )}
          {index === 0 && current > 0 ? (
            <Link
              href="/cart"
              className="text-[#666666] hover:text-[#222222] transition-colors"
            >
              {step}
            </Link>
          ) : (
            <span
              className={
                index === current
                  ? "font-medium text-[#222222]"
                  : index < current
                    ? "text-[#666666]"
                    : "text-[#959595]"
              }
            >
              {step}
            </span>
          )}
        </div>
      ))}
    </nav>
  );
}

function shippingCost(method: ShippingMethod, subtotal: number) {
  if (method === "express") return 129;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 49;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, appliedCoupon } = useCartStore();
  const { t, formatPrice } = useLocale();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [productDetails, setProductDetails] = useState<
    Record<string, ProductDetails>
  >({});
  const [shippingMethod, setShippingMethod] =
    useState<ShippingMethod>("standard");
  const [orderDetailsOpen, setOrderDetailsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [order] = useState<OrderResult | null>(null);

  const [address, setAddress] = useState<AddressForm>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    street: "",
    zip: "",
    city: "",
    country: "Sverige",
  });
  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<keyof AddressForm, string>>
  >({});

  const productIdsKey = useMemo(
    () => items.map((item) => item.product_id).sort().join(","),
    [items]
  );

  useEffect(() => {
    let cancelled = false;
    if (!productIdsKey) return;

    const fetchDetails = async () => {
      try {
        const res = await fetch("/api/products");
        if (!res.ok) return;
        const products = (await res.json()) as Product[];
        const cartIds = new Set(productIdsKey.split(","));
        const details: Record<string, ProductDetails> = {};

        for (const product of products) {
          for (const variant of [product, ...(product.variants ?? [])]) {
            if (cartIds.has(variant.id)) {
              details[variant.id] = {
                color: variant.color?.trim() || undefined,
                size: variant.size,
                image: variant.images?.[0]?.url ?? null,
                slug: variant.slug,
                price: variant.price,
                comparePrice: variant.compare_price,
              };
            }
          }
        }
        if (!cancelled) setProductDetails(details);
      } catch {
        // Produktdetaljer är valfria – sammanfattningen fungerar utan dem
      }
    };

    fetchDetails();
    return () => {
      cancelled = true;
    };
  }, [productIdsKey]);

  // Använd aktuella priser från databasen när de är laddade
  const subtotal = items.reduce((sum, item) => {
    const price = productDetails[item.product_id]?.price ?? item.price;
    return sum + price * item.quantity;
  }, 0);
  const referenceTotal = items.reduce((sum, item) => {
    const detail = productDetails[item.product_id];
    const currentPrice = detail?.price ?? item.price;
    const compare = detail?.comparePrice;
    const unitRef = compare && compare > currentPrice ? compare : currentPrice;
    return sum + unitRef * item.quantity;
  }, 0);
  const totalSavings = Math.max(0, referenceTotal - subtotal);

  // Testprodukten har fri frakt endast när varukorgen uteslutande innehåller den
  const onlyTestProduct =
    items.length > 0 &&
    items.every(
      (item) => productDetails[item.product_id]?.slug === TEST_PRODUCT_SLUG
    );
  const shipping = onlyTestProduct ? 0 : shippingCost(shippingMethod, subtotal);
  const couponEligible =
    Boolean(appliedCoupon) &&
    (!appliedCoupon!.minOrderSek || subtotal >= appliedCoupon!.minOrderSek);
  const couponDeduction =
    couponEligible && appliedCoupon
      ? Math.min(appliedCoupon.deductedSek || appliedCoupon.maxDeductionSek, subtotal)
      : 0;
  const orderTotal = Math.max(0, subtotal - couponDeduction) + shipping;
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const freeStandardShipping =
    onlyTestProduct || subtotal >= FREE_SHIPPING_THRESHOLD;
  const phonePrefix = COUNTRY_PHONE_PREFIX[address.country];

  const setAddressField = (field: keyof AddressForm, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
    setAddressErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateAddress = () => {
    const errors: Partial<Record<keyof AddressForm, string>> = {};
    if (!address.firstName.trim()) errors.firstName = "Ange förnamn";
    if (!address.lastName.trim()) errors.lastName = "Ange efternamn";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim()))
      errors.email = "Ange en giltig e-postadress";
    if (!address.street.trim()) errors.street = "Ange adress";
    if (!address.zip.trim()) errors.zip = "Ange postnummer";
    if (!address.city.trim()) errors.city = "Ange ort";
    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const addressOk = validateAddress();
    if (!addressOk) return;

    setSubmitting(true);
    try {
      // Skapa Stripe Checkout Session
      const res = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...address,
          email: address.email.trim(),
          shippingMethod,
          ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
          items: items.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Något gick fel. Försök igen.");
        return;
      }

      // Omdirigera till Stripe Checkout
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setSubmitError(
        "Kunde inte nå servern. Kontrollera din anslutning och försök igen."
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Laddningsskelett tills klient-varukorgen hydrerats ─────────── */
  if (!mounted) {
    return (
      <main className="min-h-screen bg-[#f4f4f4]">
        <div className="mx-auto max-w-[1350px] px-3 py-6 sm:px-6">
          <div className="mb-5 h-9 w-full bg-[#e8f7fa] animate-pulse" />
          <div className="mb-5 flex justify-center">
            <div className="h-4 w-64 bg-[#e5e5e5] animate-pulse" />
          </div>
          <div className="flex flex-col gap-4 lg:flex-row lg:gap-5">
            <div className="flex-1 space-y-3">
              <div className="h-[420px] bg-white animate-pulse" />
              <div className="h-[260px] bg-white animate-pulse" />
            </div>
            <div className="w-full lg:w-[410px] xl:w-[430px] space-y-3">
              <div className="h-[260px] bg-white animate-pulse" />
              <div className="h-[140px] bg-white animate-pulse" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (order) {
    return (
      <main className="min-h-screen bg-[#f4f4f4]">
        <div className="mx-auto max-w-[640px] px-3 py-8 sm:px-6">
          <CheckoutSteps current={3} />
          <div className="mt-6 rounded-none bg-white px-6 py-12 text-center sm:px-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#000000]">
              <CheckIcon />
            </div>
            <h1 className="mt-5 text-lg sm:text-xl font-bold text-[#222222]">
              Tack för din beställning!
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#666666]">
              Din beställning är mottagen och behandlas nu.
            </p>

            <div className="mx-auto mt-6 max-w-sm rounded-none bg-[#f4f4f4] px-4 py-4 text-left text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-[#666666]">Ordernummer</span>
                <span className="font-bold text-[#222222]">
                  {order.orderNumber?.trim() || "Ditt ordernummer ges strax."}
                </span>
              </div>
              <div className="mt-2 flex justify-between">
                <span className="text-[#666666]">Totalt</span>
                <span className="font-bold text-[#fa6338]">
                  {order.total.toLocaleString("sv-SE")} kr
                </span>
              </div>
              <div className="mt-2 flex justify-between">
                <span className="text-[#666666]">E-post</span>
                <span className="font-medium text-[#222222]">
                  {address.email}
                </span>
              </div>
            </div>

            <p className="mt-4 text-xs text-[#959595]">
              En orderbekräftelse har skickats till din e-postadress.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/products"
                className="w-full sm:w-auto h-11 px-8 inline-flex items-center justify-center rounded-none bg-[#000000] text-xs font-bold uppercase tracking-wider text-white hover:bg-[#333333] transition-colors"
              >
                Fortsätt shoppa
              </Link>
              <button
                type="button"
                onClick={() => router.push("/")}
                className="text-xs font-semibold text-[#222222] underline hover:text-[#fa6338] cursor-pointer"
              >
                Tillbaka till startsidan
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="min-h-[70vh] bg-[#f4f4f4]">
        <div className="mx-auto max-w-[1350px] px-3 py-5 sm:px-6 lg:py-7">
          <div className="mb-6">
            <CheckoutSteps current={0} />
          </div>
          <div className="rounded-none bg-white px-5 py-14 text-center sm:py-20">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center text-[#222222]">
              <ShoppingBasketFavoriteIcon className="h-12 w-12" />
            </div>
            <h1 className="text-[16px] sm:text-[18px] font-bold uppercase tracking-wide text-[#222222]">
              {t.emptyCartTitle}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#666666]">
              {t.emptyCartSub}
            </p>
            <Link
              href="/products"
              className="mt-6 h-11 px-8 inline-flex items-center justify-center rounded-none bg-[#000000] text-xs font-bold uppercase tracking-wider text-white hover:bg-[#333333] transition-colors"
            >
              {t.continueShopping}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      <div className="md:hidden">
        <MobileSheinCheckout
          items={items}
          productDetails={productDetails}
          address={address}
          addressErrors={addressErrors}
          phonePrefix={phonePrefix}
          shippingMethod={shippingMethod}
          freeStandardShipping={freeStandardShipping}
          onlyTestProduct={onlyTestProduct}
          freeShippingThreshold={FREE_SHIPPING_THRESHOLD}
          subtotal={subtotal}
          referenceTotal={referenceTotal}
          totalSavings={totalSavings}
          shipping={shipping}
          orderTotal={orderTotal}
          totalItems={totalItems}
          submitting={submitting}
          submitError={submitError}
          orderDetailsOpen={orderDetailsOpen}
          onSetAddressField={setAddressField}
          onSelectShipping={setShippingMethod}
          onSetOrderDetailsOpen={setOrderDetailsOpen}
          onSubmit={handleSubmit}
        />
      </div>

      <main className="hidden md:block min-h-screen bg-[#f4f4f4] pb-32 lg:pb-14">
      {/* ═══════════════════════════════════════════════════════════════
          SHEIN TOPP-USP-RAD (`.service-rights-notice`)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="mx-auto max-w-[1350px] px-0 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 bg-[#e8f7fa] px-3 py-2 sm:px-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] sm:text-[13px] font-semibold text-[#007d49]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              Allt-i-ett-priser (inkl. moms)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              {freeStandardShipping ? "Fri frakt" : "Fri frakt över 390 kr"}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              30 dagars öppet köp
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              Spårbar leverans
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#007d49]">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#008850] text-white">
              <Lock className="h-3 w-3" strokeWidth={2.2} />
            </span>
            Säker kassa
          </span>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          CENTRERAD KASSA-STEGVISARE (Varukorg > Beställ > Betala > Klart)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="mx-auto max-w-[1350px] px-3 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-4">
        <CheckoutSteps current={1} />
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          HUVUDCONTAINER — SHEIN 2-KOLUMNSLAYOUT (68% vänster / 32% höger)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="mx-auto max-w-[1350px] px-2.5 sm:px-6">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-5"
        >
          {/* ═══════════════════════════════════════════════════════════
              VÄNSTER KOLUMN — Leveransadress, Produkter & Frakt, Betalning
              ═══════════════════════════════════════════════════════════ */}
          <div className="min-w-0 flex-1 lg:max-w-[900px] space-y-3">
            {/* ── KORT 1: Leveransadress (SHEIN Shipping Address) ──────── */}
            <SectionCard title={t.shippingAddress}>
              {/* SHEIN varmgul/beige upplysningsbanner */}
              <div className="mb-4 rounded-none bg-[#fdf0d5] px-3.5 py-2.5 sm:px-4 sm:py-3 text-[12px] sm:text-[13px] leading-snug text-[#222222]">
                Kontrollera att mottagarens namn och kontaktuppgifter stämmer
                överens med mottagarens legitimation vid leverans.
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
                <Field label="Land / Region" className="sm:col-span-2">
                  <CountrySelect
                    label="Land / Region"
                    value={address.country}
                    onChange={(v) => setAddressField("country", v)}
                  />
                </Field>

                <Field label="Förnamn" error={addressErrors.firstName}>
                  <TextInput
                    label="Förnamn"
                    required
                    value={address.firstName}
                    onChange={(v) => setAddressField("firstName", v)}
                    placeholder="Anna"
                    autoComplete="given-name"
                    error={!!addressErrors.firstName}
                  />
                </Field>

                <Field label="Efternamn" error={addressErrors.lastName}>
                  <TextInput
                    label="Efternamn"
                    required
                    value={address.lastName}
                    onChange={(v) => setAddressField("lastName", v)}
                    placeholder="Andersson"
                    autoComplete="family-name"
                    error={!!addressErrors.lastName}
                  />
                </Field>

                <Field
                  label="Telefonnummer"
                  optional
                  className="sm:col-span-2"
                >
                  <TextInput
                    label="Telefonnummer"
                    optional
                    prefix={phonePrefix}
                    type="tel"
                    value={address.phone}
                    onChange={(v) => setAddressField("phone", v)}
                    placeholder="070-123 45 67"
                    autoComplete="tel"
                    inputMode="tel"
                  />
                </Field>

                <Field
                  label="E-postadress"
                  error={addressErrors.email}
                  className="sm:col-span-2"
                >
                  <TextInput
                    label="E-postadress"
                    required
                    type="email"
                    value={address.email}
                    onChange={(v) => setAddressField("email", v)}
                    placeholder="namn@exempel.se"
                    autoComplete="email"
                    error={!!addressErrors.email}
                  />
                </Field>

                <Field
                  label="Gatuadress"
                  error={addressErrors.street}
                  className="sm:col-span-2"
                >
                  <TextInput
                    label="Gatuadress och husnummer"
                    required
                    value={address.street}
                    onChange={(v) => setAddressField("street", v)}
                    placeholder="Storgatan 12"
                    autoComplete="street-address"
                    error={!!addressErrors.street}
                  />
                </Field>

                <Field label="Postnummer" error={addressErrors.zip}>
                  <TextInput
                    label="Postnummer"
                    required
                    value={address.zip}
                    onChange={(v) => setAddressField("zip", v)}
                    placeholder="123 45"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    maxLength={10}
                    error={!!addressErrors.zip}
                  />
                </Field>

                <Field label="Ort" error={addressErrors.city}>
                  <TextInput
                    label="Ort"
                    required
                    value={address.city}
                    onChange={(v) => setAddressField("city", v)}
                    placeholder="Stockholm"
                    autoComplete="address-level2"
                    error={!!addressErrors.city}
                  />
                </Field>
              </div>

              {/* SHEIN Säkerhet & Integritet-notis under adressformuläret */}
              <div className="mt-4 pt-3 border-t border-[#f0f0f0]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#007d49]">
                    <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    Säkerhet &amp; Integritet
                  </span>
                  <Link
                    href="/privacy"
                    className="text-[12px] text-[#666666] underline underline-offset-2 hover:text-[#222222]"
                  >
                    Integritetspolicy
                  </Link>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#767676]">
                  Vi skyddar dina personuppgifter med branschstandardiserade
                  säkerhetsåtgärder. Uppgifterna används endast för leverans och
                  orderbekräftelse.
                </p>
              </div>
            </SectionCard>

            {/* ── KORT 2: Skickas från Noweste (Produkter + Leveransmetod) ── */}
            <SectionCard
              title={`Skickas från Noweste (${totalItems})`}
              headerRight={
                <button
                  type="button"
                  onClick={() => setOrderDetailsOpen(true)}
                  className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#666666] hover:text-[#222222] transition-colors cursor-pointer"
                >
                  <span>Orderdetaljer</span>
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              }
            >
              {/* Beräknad leveransrad i SHEIN-turkos */}
              <p className="mb-2.5 text-[12px] sm:text-[13px] font-medium text-[#007d49]">
                Leverans:{" "}
                {shippingMethod === "express"
                  ? "1–2 arbetsdagar (Express)"
                  : "2–4 arbetsdagar (Standard)"}{" "}
                ({totalItems})
              </p>

              {/* SHEIN ljusgrå produktbricka med 90x120 porträttminiatyrer */}
              <div className="bg-[#fafafa] p-3 sm:p-4">
                <div className="flex gap-2.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  {items.map((item) => {
                    const detail = productDetails[item.product_id];
                    const image = item.image || detail?.image || null;
                    const unitPrice = detail?.price ?? item.price;
                    const color = item.color || detail?.color || null;
                    const size = item.size || detail?.size || null;
                    const variantLabel = [color, size]
                      .filter(Boolean)
                      .join(" / ");
                    const hasDiscount =
                      detail?.comparePrice !== undefined &&
                      detail?.comparePrice !== null &&
                      detail.comparePrice > unitPrice;
                    const discountPct = hasDiscount
                      ? Math.round(
                          ((detail!.comparePrice! - unitPrice) /
                            detail!.comparePrice!) *
                            100
                        )
                      : 0;

                    return (
                      <div
                        key={item.id}
                        className="w-[90px] shrink-0 flex flex-col"
                      >
                        <div className="relative h-[120px] w-[90px] overflow-hidden bg-[#f0f0f0]">
                          {image ? (
                            <Image
                              src={image}
                              alt={item.name}
                              fill
                              sizes="90px"
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <ShoppingBag className="h-6 w-6 text-[#cccccc]" />
                            </div>
                          )}
                          {hasDiscount && discountPct > 0 && (
                            <span className="absolute top-0 left-0 bg-[#fa6338] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                              -{discountPct}%
                            </span>
                          )}
                          {item.quantity > 1 && (
                            <span className="absolute right-0 bottom-0 bg-[#222222]/85 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                              ×{item.quantity}
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5">
                          <div
                            className={`text-[13px] font-bold leading-tight ${
                              hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
                            }`}
                          >
                            {(unitPrice * item.quantity).toLocaleString(
                              "sv-SE"
                            )}
                            kr
                          </div>
                          {hasDiscount && (
                            <div className="text-[11px] leading-tight text-[#959595] line-through">
                              {(
                                detail!.comparePrice! * item.quantity
                              ).toLocaleString("sv-SE")}
                              kr
                            </div>
                          )}
                          <span
                            title={variantLabel || item.name}
                            className="mt-1 inline-block max-w-full truncate rounded-[2px] bg-[#e6f7fa] px-1.5 py-0.5 text-[10px] font-medium text-[#007b8d]"
                          >
                            {variantLabel || "I lager"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Val av leveransmetod (SHEIN shipping-method-item stil) */}
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#222222]">
                    Välj leveransmetod
                  </span>
                  {freeStandardShipping && (
                    <span className="text-[11px] font-semibold text-[#007d49]">
                      ✓ Fri standardfrakt upplåst
                    </span>
                  )}
                </div>

                <RadioOption
                  checked={shippingMethod === "standard"}
                  onSelect={() => setShippingMethod("standard")}
                  title="Standardfrakt"
                  description="Leverans: 2–4 arbetsdagar · Spårbar leverans till ombud eller brevlåda"
                  price={freeStandardShipping ? "Gratis" : "49 kr"}
                />

                <RadioOption
                  checked={shippingMethod === "express"}
                  onSelect={() => setShippingMethod("express")}
                  title="Expressfrakt"
                  description="Leverans: 1–2 arbetsdagar · Prioriterad hantering och snabb leverans"
                  price={onlyTestProduct ? "Gratis" : "129 kr"}
                />
              </div>

              {/* SHEIN On-Time Delivery / Trygg leverans-rad */}
              <div className="mt-4 flex items-start gap-2.5 border-t border-[#e5e5e5] pt-3.5">
                <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center bg-[#222222] text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <div className="text-[12px] sm:text-[13px]">
                  <span className="font-bold text-[#222222]">
                    Spårbar leverans:{" "}
                  </span>
                  <span className="font-bold text-[#0096ad]">GRATIS</span>
                  <p className="mt-0.5 text-[12px] text-[#666666]">
                    Full spårning och 30 dagars öppet köp ingår på din order.
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* ── KORT 3: Betalningsmetod (SHEIN Payment Method) ──────── */}
            <SectionCard title={t.paymentMethod}>
              <div className="space-y-2.5">
                {/* Aktivt Stripe-betalningsalternativ i SHEIN-radiostil */}
                <div className="rounded-none border border-[#222222] bg-white p-3.5 sm:p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-2.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 border-[#000000]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#000000]" />
                    </span>

                    <div className="flex h-[38px] w-[58px] shrink-0 items-center justify-center rounded-[3px] border border-[#2b7de9]/50 bg-white">
                      <CreditCard
                        className="h-5 w-5 text-[#2b7de9]"
                        strokeWidth={1.75}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-[#222222]">
                          Kortbetalning / Klarna / Swish (via Stripe)
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#007d49]">
                          <Lock className="h-3 w-3" />
                          Krypterad
                        </span>
                      </div>

                      {/* Kort- och betalningslogotyper i SHEIN-rad */}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/visa-icon.png"
                          alt="Visa"
                          className="h-[22px] w-auto border border-[#e5e5e5] bg-white px-1 py-0.5 rounded-[2px]"
                        />
                        <span className="inline-flex h-[22px] items-center justify-center border border-[#e5e5e5] bg-white px-1.5 rounded-[2px]">
                          <svg
                            className="h-3.5 w-auto"
                            viewBox="0 0 1000 618"
                            role="img"
                            aria-label="Mastercard"
                          >
                            <path
                              fill="#EB001B"
                              d="m308,0a309,309 0 1,0 2,0z"
                            />
                            <path
                              fill="#F79E1B"
                              d="m690,0a309,309 0 1,0 2,0z"
                            />
                            <path
                              fill="#FF5F00"
                              d="m500,66a309,309 0 0,0 0,486 309,309 0 0,0 0-486"
                            />
                          </svg>
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/swish-icon.png"
                          alt="Swish"
                          className="h-[22px] w-auto border border-[#e5e5e5] bg-white px-1 py-0.5 rounded-[2px]"
                        />
                        <span className="inline-flex h-[22px] items-center rounded-[2px] bg-[#ffb3c7] px-2 text-[11px] font-extrabold text-[#111111]">
                          Klarna.
                        </span>
                        <span className="inline-flex h-[22px] items-center rounded-[2px] border border-[#222222] bg-white px-2 text-[11px] font-bold text-[#111111]">
                          Apple Pay
                        </span>
                      </div>

                      <p className="mt-2.5 text-[12px] leading-relaxed text-[#666666]">
                        När du klickar på &quot;BESTÄLL OCH BETALA&quot; skickas
                        du säkert vidare till Stripe Checkout där du väljer och
                        slutför din betalning.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>

          {/* ═══════════════════════════════════════════════════════════
              HÖGER KOLUMN — Ordersammanfattning, CTA-kort, Trygghetskort
              ═══════════════════════════════════════════════════════════ */}
          <aside className="w-full lg:w-[400px] xl:w-[430px] shrink-0 lg:sticky lg:top-24 space-y-3">
            {/* ── KORT A: Ordersammanfattning (SHEIN Order Summary) ───── */}
            <div className="rounded-none bg-white px-4 py-5 sm:px-5">
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="text-[18px] sm:text-[20px] font-bold text-[#222222]">
                  {t.orderDetails}
                </h2>
                <Link
                  href="/cart"
                  className="text-[12px] text-[#666666] underline underline-offset-2 hover:text-[#222222]"
                >
                  {t.viewCart}
                </Link>
              </div>

              <div className="mb-3">
                <CouponCodeBox
                  subtotal={subtotal}
                  email={address.email.trim() || undefined}
                />
              </div>

              <div className="space-y-2 text-[13px]">
                {totalSavings > 0 && (
                  <>
                    <div className="flex items-center justify-between text-[#666666]">
                      <span>{t.regularPrice}</span>
                      <span className="text-[#222222]">
                        {formatPrice(referenceTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#666666]">
                      <span>{t.discount}</span>
                      <span className="font-semibold text-[#fa6338]">
                        -{formatPrice(totalSavings)}
                      </span>
                    </div>
                  </>
                )}

                {appliedCoupon && couponDeduction > 0 && (
                  <div className="flex items-center justify-between text-[#007d49]">
                    <span>
                      Rabattkupong ({appliedCoupon.code}):
                    </span>
                    <span className="inline-flex items-center rounded-[2px] bg-[#fff3ef] border border-[#ffd8cc] px-1.5 py-0.5 text-[11.5px] font-extrabold text-[#fa6338]">
                      &minus;{appliedCoupon.discountPercent} %
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[#666666]">
                  <span>
                    {t.subtotal} ({totalItems}{" "}
                    {totalItems === 1 ? t.itemSingular : t.itemPlural}):
                  </span>
                  <span className="text-[#222222]">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[#666666]">
                  <span>
                    {t.shipping} (
                    {shippingMethod === "express" ? "Express" : "Standard"}):
                  </span>
                  {shipping === 0 ? (
                    <span className="font-semibold text-[#0096ad]">{t.free}</span>
                  ) : (
                    <span className="text-[#222222]">{formatPrice(shipping)}</span>
                  )}
                </div>

                {/* Grand Total */}
                <div className="mt-3 border-t border-[#e5e5e5] pt-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-[14px] font-bold text-[#222222]">
                        {t.total}
                      </span>
                      <span className="ml-1 text-[11px] font-normal text-[#666666]">
                        ({t.inclVat})
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      {totalSavings > 0 && (
                        <span className="text-[12px] text-[#959595] line-through">
                          {formatPrice(referenceTotal + shipping)}
                        </span>
                      )}
                      <span className="text-[20px] sm:text-[22px] font-extrabold leading-none tracking-tight text-[#fa6338]">
                        {formatPrice(orderTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── KORT B: Primär Checkout CTA ──── */}
            <div className="rounded-none bg-white px-4 py-5 sm:px-5">
              {submitError && (
                <div className="mb-3.5 rounded-none border border-[#fa6338]/40 bg-[#fff5f5] px-3 py-2.5 text-[12px] font-medium text-[#fa6338]">
                  {submitError}
                </div>
              )}

              <div className="relative pt-1">
                {shipping === 0 && (
                  <span className="absolute -top-2.5 right-0 z-10 inline-flex items-center gap-1 rounded-[2px] bg-[#0096ad] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                    <Truck className="h-3 w-3" strokeWidth={2.2} />
                    {t.free} {t.shipping}
                  </span>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-[52px] sm:h-[54px] w-full items-center justify-center gap-2 rounded-none bg-[#000000] text-[15px] sm:text-[17px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#333333] disabled:bg-[#999999] disabled:text-[#e5e5e5] cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>...</span>
                    </>
                  ) : (
                    <span>{t.proceedToCheckout}</span>
                  )}
                </button>
              </div>

              <Link
                href="/cart"
                className="mt-3 block text-center text-[12px] font-medium text-[#666666] underline underline-offset-2 hover:text-[#222222] transition-colors"
              >
                ← {t.viewCart}
              </Link>
            </div>

            {/* ── KORT C: SHEIN Trygghet & Säkerhet (Right Column Footer) ─ */}
            <div className="rounded-none bg-white px-4 py-5 sm:px-5 space-y-5 text-[12px] leading-relaxed text-[#666666]">
              <div>
                <h3 className="mb-1 flex items-center gap-1.5 text-[13px] font-bold text-[#007b8d]">
                  <Truck className="h-4 w-4 shrink-0" strokeWidth={2} />
                  Trygg leveransgaranti
                </h3>
                <p>
                  Noweste samarbetar med pålitliga fraktpartners för att ditt paket
                  ska levereras tryggt och i tid. Vid skada eller försening
                  hjälper vår kundservice dig snabbt.
                </p>
              </div>

              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#007b8d]">
                  <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
                  Säker betalning
                </h3>
                <ul className="space-y-1">
                  <li className="flex items-start gap-1.5">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007d49]"
                      strokeWidth={2.5}
                    />
                    <span>PCI DSS-certifierad betalningshantering via Stripe</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007d49]"
                      strokeWidth={2.5}
                    />
                    <span>Säker och krypterad dataöverföring</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007d49]"
                      strokeWidth={2.5}
                    />
                    <span>Kortuppgifter lagras aldrig hos Noweste</span>
                  </li>
                </ul>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/visa-icon.png"
                    alt="Visa"
                    className="h-5 w-auto border border-[#e5e5e5] bg-white px-1 py-0.5 rounded-[2px]"
                  />
                  <span className="inline-flex h-5 items-center border border-[#e5e5e5] bg-white px-1 rounded-[2px]">
                    <svg
                      className="h-3.5 w-auto"
                      viewBox="0 0 1000 618"
                      role="img"
                      aria-label="Mastercard"
                    >
                      <path fill="#EB001B" d="m308,0a309,309 0 1,0 2,0z" />
                      <path fill="#F79E1B" d="m690,0a309,309 0 1,0 2,0z" />
                      <path
                        fill="#FF5F00"
                        d="m500,66a309,309 0 0,0 0,486 309,309 0 0,0 0-486"
                      />
                    </svg>
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/swish-icon.png"
                    alt="Swish"
                    className="h-5 w-auto border border-[#e5e5e5] bg-white px-1 py-0.5 rounded-[2px]"
                  />
                  <span className="inline-flex h-5 items-center rounded-[2px] bg-[#ffb3c7] px-1.5 text-[10px] font-extrabold text-[#111111]">
                    Klarna.
                  </span>
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#007b8d]">
                  <Lock className="h-4 w-4 shrink-0" strokeWidth={2} />
                  Säkerhet &amp; Integritet
                </h3>
                <ul className="space-y-1">
                  <li className="flex items-start gap-1.5">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007d49]"
                      strokeWidth={2.5}
                    />
                    <span>Noweste säljer aldrig dina personuppgifter</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007d49]"
                      strokeWidth={2.5}
                    />
                    <span>Vi skyddar din integritet enligt GDPR</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-1 flex items-center gap-1.5 text-[13px] font-bold text-[#007b8d]">
                  <Headphones className="h-4 w-4 shrink-0" strokeWidth={2} />
                  Kundsupport
                </h3>
                <p>
                  Har du frågor om din beställning?{" "}
                  <Link
                    href="/contact"
                    className="text-[#2d68a8] hover:underline"
                  >
                    Kontakta vår kundservice
                  </Link>{" "}
                  så hjälper vi dig.
                </p>
              </div>
            </div>
          </aside>

          {/* ═══════════════════════════════════════════════════════════
              MOBIL FAST BETALNINGSRAD (ovanför fasta bottenmenyn)
              ═══════════════════════════════════════════════════════════ */}
          <div className="lg:hidden fixed bottom-[52px] inset-x-0 z-40 border-t border-[#e5e5e5] bg-white px-3 py-2.5 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[12px] text-[#666666]">Totalt:</span>
                  <span className="text-[18px] font-extrabold leading-none tracking-tight text-[#fa6338]">
                    {orderTotal.toLocaleString("sv-SE")} kr
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] leading-tight text-[#007d49]">
                  {shipping === 0
                    ? "Fri frakt ingår · Inkl. moms"
                    : `+${shipping} kr frakt · Inkl. moms`}
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="shrink-0 h-[42px] px-5 inline-flex items-center justify-center gap-1.5 rounded-none bg-[#000000] text-[13px] font-bold uppercase tracking-wide text-white active:bg-[#333333] disabled:bg-[#999999] cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>Beställ &amp; betala</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          SHEIN ORDERDETALJER-MODAL (`Order Details`)
          ═══════════════════════════════════════════════════════════════ */}
      {orderDetailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Orderdetaljer"
          onClick={() => setOrderDetailsOpen(false)}
        >
          <div
            className="relative max-h-[85vh] w-full max-w-[480px] overflow-y-auto rounded-none bg-white p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOrderDetailsOpen(false)}
              aria-label="Stäng"
              className="absolute top-4 right-4 text-[#666666] hover:text-[#000000] cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>

            <div className="text-center">
              <h3 className="text-[18px] font-bold text-[#222222]">
                Orderdetaljer
              </h3>
              <p className="mt-0.5 text-[12px] text-[#666666]">
                Visar {totalItems} {totalItems === 1 ? "vara" : "varor"}
              </p>
            </div>

            <div className="mt-4 flex items-center gap-2 border border-[#d6eaf8] bg-[#f4f9fd] px-3 py-2.5 text-[12px] text-[#222222]">
              <Info className="h-4 w-4 shrink-0 text-[#2d68a8]" />
              <span>30 dagars öppet köp gäller på hela din beställning.</span>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[#007d49]">
                  Leverans:{" "}
                  {shippingMethod === "express"
                    ? "1–2 arbetsdagar"
                    : "2–4 arbetsdagar"}
                </span>
                <span className="font-semibold text-[#222222]">
                  {totalItems} {totalItems === 1 ? "vara" : "varor"}
                </span>
              </div>

              <ul className="divide-y divide-[#f0f0f0] border-t border-[#f0f0f0]">
                {items.map((item) => {
                  const detail = productDetails[item.product_id];
                  const image = item.image || detail?.image || null;
                  const unitPrice = detail?.price ?? item.price;
                  const color = item.color || detail?.color || null;
                  const size = item.size || detail?.size || null;
                  const variantLabel = [color, size]
                    .filter(Boolean)
                    .join(" / ");
                  const hasDiscount =
                    detail?.comparePrice !== undefined &&
                    detail?.comparePrice !== null &&
                    detail.comparePrice > unitPrice;

                  return (
                    <li key={item.id} className="flex gap-3 py-3">
                      <div className="relative h-[80px] w-[60px] shrink-0 overflow-hidden bg-[#f4f4f4]">
                        {image ? (
                          <Image
                            src={image}
                            alt={item.name}
                            fill
                            sizes="60px"
                            className="object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <ShoppingBag className="h-5 w-5 text-[#cccccc]" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px] text-[#222222]">
                          {item.name}
                        </p>
                        {variantLabel && (
                          <p className="mt-0.5 text-[11px] text-[#666666]">
                            {variantLabel}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-baseline justify-between">
                          <div className="flex items-baseline gap-1.5">
                            <span
                              className={`text-[13px] font-bold ${
                                hasDiscount
                                  ? "text-[#fa6338]"
                                  : "text-[#222222]"
                              }`}
                            >
                              {(unitPrice * item.quantity).toLocaleString(
                                "sv-SE"
                              )}{" "}
                              kr
                            </span>
                            {hasDiscount && (
                              <span className="text-[11px] text-[#959595] line-through">
                                {(
                                  detail!.comparePrice! * item.quantity
                                ).toLocaleString("sv-SE")}{" "}
                                kr
                              </span>
                            )}
                          </div>
                          <span className="text-[12px] text-[#666666]">
                            Antal: {item.quantity}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#e5e5e5] pt-4">
              <Link
                href="/cart"
                className="text-[12px] font-semibold text-[#2d68a8] hover:underline"
              >
                Redigera varukorg
              </Link>
              <button
                type="button"
                onClick={() => setOrderDetailsOpen(false)}
                className="h-9 bg-[#000000] px-6 text-[12px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] cursor-pointer"
              >
                Stäng
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
    </>
  );
}
