"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Info,
  Loader2,
  Lock,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { useCartStore, type CartProduct } from "@/store/cartStore";
import CouponCodeBox from "@/components/cart/CouponCodeBox";
import { COUNTRIES, type AddressForm } from "@/components/checkout/fields";

export interface MobileCheckoutProductDetails {
  color?: string;
  size?: string | null;
  image?: string | null;
  slug?: string;
  price?: number;
  comparePrice?: number | null;
}

type ShippingMethod = "standard" | "express";

interface MobileSheinCheckoutProps {
  items: CartProduct[];
  productDetails: Record<string, MobileCheckoutProductDetails>;
  address: AddressForm;
  addressErrors: Partial<Record<keyof AddressForm, string>>;
  phonePrefix?: string;
  shippingMethod: ShippingMethod;
  freeStandardShipping: boolean;
  onlyTestProduct: boolean;
  freeShippingThreshold: number;
  subtotal: number;
  referenceTotal: number;
  totalSavings: number;
  shipping: number;
  orderTotal: number;
  totalItems: number;
  submitting: boolean;
  submitError: string | null;
  orderDetailsOpen: boolean;
  onSetAddressField: (field: keyof AddressForm, value: string) => void;
  onSelectShipping: (method: ShippingMethod) => void;
  onSetOrderDetailsOpen: (open: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

/* ── SHEIN Mobile Checkout Input (Top label + red * + crisp 1px box) ── */
function SheinMobileInput({
  label,
  required,
  optional,
  value,
  onChange,
  placeholder,
  prefix,
  helperText,
  error,
  type = "text",
  autoComplete,
  inputMode,
  maxLength,
}: {
  label: string;
  required?: boolean;
  optional?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  prefix?: string;
  helperText?: string;
  error?: string;
  type?: string;
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email" | "numeric";
  maxLength?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-medium text-[#555555]">
        {label}
        {required && <span className="ml-0.5 text-[#fa6338]">*</span>}
        {optional && (
          <span className="ml-1 font-normal text-[#999999]">(valfritt)</span>
        )}
      </span>
      <div
        className={`flex h-[44px] w-full items-center border bg-white transition-colors ${
          error
            ? "border-[#fa6338]"
            : "border-[#e5e5e5] focus-within:border-[#000000]"
        }`}
      >
        {prefix && (
          <span className="flex h-full shrink-0 items-center border-r border-[#efefef] px-3 text-[13px] text-[#666666] select-none">
            {prefix}
          </span>
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          className="h-full w-full bg-transparent px-3 text-[14px] text-[#222222] placeholder:text-[#b0b0b0] focus:outline-none"
        />
      </div>
      {error ? (
        <span className="mt-1 block text-[11px] font-medium text-[#fa6338]">
          {error}
        </span>
      ) : helperText ? (
        <span className="mt-1 block text-[11px] text-[#888888]">
          {helperText}
        </span>
      ) : null}
    </label>
  );
}

export default function MobileSheinCheckout({
  items,
  productDetails,
  address,
  addressErrors,
  phonePrefix,
  shippingMethod,
  freeStandardShipping,
  onlyTestProduct,
  freeShippingThreshold,
  subtotal,
  referenceTotal,
  totalSavings,
  shipping,
  orderTotal,
  totalItems,
  submitting,
  submitError,
  orderDetailsOpen,
  onSetAddressField,
  onSelectShipping,
  onSetOrderDetailsOpen,
  onSubmit,
}: MobileSheinCheckoutProps) {
  const { appliedCoupon } = useCartStore();
  const couponEligible =
    Boolean(appliedCoupon) &&
    (!appliedCoupon!.minOrderSek || subtotal >= appliedCoupon!.minOrderSek);
  const couponDeduction =
    couponEligible && appliedCoupon
      ? Math.min(appliedCoupon.deductedSek || appliedCoupon.maxDeductionSek, subtotal)
      : 0;
  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-[92px]">
      {/* ═══════════════════════════════════════════════════════════════
          1. SHEIN MOBIL CHECKOUT HEADER (`<` | Kassa | Lock)
          ═══════════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 flex h-[48px] items-center justify-between border-b border-[#efefef] bg-white px-2.5">
        <Link
          href="/cart"
          aria-label="Tillbaka till varukorgen"
          className="flex h-9 w-9 items-center justify-center text-[#222222] active:opacity-60"
        >
          <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={1.9} />
        </Link>

        <h1 className="text-[16px] font-extrabold text-[#222222] tracking-tight">
          Kassa
        </h1>

        <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-semibold text-[#007d49]">
          <Lock className="h-3.5 w-3.5" strokeWidth={2.2} />
          Säker
        </span>
      </header>

      {/* ═══════════════════════════════════════════════════════════════
          2. SHEIN 3-STEG CIRKULÄR STEGVISARE (1 Varukorg — 2 Leverans — 3 Betala)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-white px-5 pt-4 pb-4">
        <div className="relative flex items-start justify-between">
          {/* Connecting lines */}
          <div
            aria-hidden="true"
            className="absolute left-[16%] right-[50%] top-[13px] h-[1px] bg-[#222222]"
          />
          <div
            aria-hidden="true"
            className="absolute left-[50%] right-[16%] top-[13px] h-[1px] bg-[#e5e5e5]"
          />

          {/* Step 1: Varukorg */}
          <Link
            href="/cart"
            className="relative z-10 flex w-1/3 flex-col items-center text-center"
          >
            <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#111111] text-[12px] font-bold text-white">
              1
            </span>
            <span className="mt-1.5 text-[11px] font-medium text-[#222222]">
              Varukorg
            </span>
          </Link>

          {/* Step 2: Leverans & Kassa (Active) */}
          <div className="relative z-10 flex w-1/3 flex-col items-center text-center">
            <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#111111] text-[12px] font-bold text-white">
              2
            </span>
            <span className="mt-1.5 text-[11px] font-bold text-[#222222]">
              Leveransadress
            </span>
          </div>

          {/* Step 3: Betala */}
          <div className="relative z-10 flex w-1/3 flex-col items-center text-center">
            <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#e5e5e5] text-[12px] font-bold text-white">
              3
            </span>
            <span className="mt-1.5 text-[11px] font-medium text-[#999999]">
              Betala
            </span>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          3. SHEIN VARMGUL UPPLYSNINGSBANNER (`#fff8e1`)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="mt-2 bg-[#fff8e1] px-3.5 py-2.5 text-[12px] leading-snug text-[#222222]">
        Kontrollera att mottagarens namn och kontaktuppgifter stämmer överens
        med mottagarens legitimation vid leverans.
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          4. FORMULÄR (exakt samma onSubmit & Stripe-flöde som desktop)
          ═══════════════════════════════════════════════════════════════ */}
      <form onSubmit={onSubmit} noValidate>
        {/* Sektion A: Land / Region (SHEIN Location * fält) */}
        <section className="bg-white px-3.5 py-3.5">
          <label className="block">
            <span className="mb-1.5 block text-[12px] font-medium text-[#555555]">
              Land / Region<span className="ml-0.5 text-[#fa6338]">*</span>
            </span>
            <div className="relative flex h-[44px] w-full items-center border border-[#e5e5e5] bg-[#f5f5f5] px-3">
              <select
                value={address.country}
                onChange={(e) => onSetAddressField("country", e.target.value)}
                className="h-full w-full appearance-none bg-transparent pr-7 text-[14px] font-medium text-[#222222] focus:outline-none cursor-pointer"
              >
                {COUNTRIES.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
              <ChevronRight
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767676]"
                strokeWidth={1.8}
              />
            </div>
          </label>
        </section>

        {/* Sektion B: Mottagare & Kontakt */}
        <section className="mt-2 bg-white px-3.5 py-4 space-y-3.5">
          <SheinMobileInput
            label="Förnamn"
            required
            value={address.firstName}
            onChange={(v) => onSetAddressField("firstName", v)}
            placeholder="Anna"
            autoComplete="given-name"
            error={addressErrors.firstName}
          />

          <SheinMobileInput
            label="Efternamn"
            required
            value={address.lastName}
            onChange={(v) => onSetAddressField("lastName", v)}
            placeholder="Andersson"
            autoComplete="family-name"
            error={addressErrors.lastName}
          />

          <SheinMobileInput
            label="Telefonnummer"
            optional
            prefix={phonePrefix}
            type="tel"
            value={address.phone}
            onChange={(v) => onSetAddressField("phone", v)}
            placeholder="070-123 45 67"
            autoComplete="tel"
            inputMode="tel"
            helperText="Rätt telefonnummer underlättar SMS-avisering vid leverans."
          />

          <SheinMobileInput
            label="E-postadress"
            required
            type="email"
            value={address.email}
            onChange={(v) => onSetAddressField("email", v)}
            placeholder="namn@exempel.se"
            autoComplete="email"
            inputMode="email"
            error={addressErrors.email}
          />
        </section>

        {/* Sektion C: Leveransadress */}
        <section className="mt-2 bg-white px-3.5 py-4 space-y-3.5">
          <SheinMobileInput
            label="Gatuadress och husnummer"
            required
            value={address.street}
            onChange={(v) => onSetAddressField("street", v)}
            placeholder="Storgatan 12"
            autoComplete="street-address"
            error={addressErrors.street}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <SheinMobileInput
              label="Postnummer"
              required
              value={address.zip}
              onChange={(v) => onSetAddressField("zip", v)}
              placeholder="t.ex. 123 45"
              autoComplete="postal-code"
              inputMode="numeric"
              maxLength={10}
              error={addressErrors.zip}
            />

            <SheinMobileInput
              label="Ort"
              required
              value={address.city}
              onChange={(v) => onSetAddressField("city", v)}
              placeholder="Stockholm"
              autoComplete="address-level2"
              error={addressErrors.city}
            />
          </div>
        </section>

        {/* Sektion D: Produkter & Leveransmetod (SHEIN Paketkort) */}
        <section className="mt-2 bg-white px-3.5 py-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#f0f0f0]">
            <h2 className="text-[14px] font-extrabold text-[#222222]">
              Skickas från Noweste ({totalItems})
            </h2>
            <button
              type="button"
              onClick={() => onSetOrderDetailsOpen(true)}
              className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#666666] active:text-[#222222] cursor-pointer"
            >
              <span>Orderdetaljer</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-2.5 text-[12px] font-semibold text-[#007d49]">
            Leverans:{" "}
            {shippingMethod === "express"
              ? "1–2 arbetsdagar (Express)"
              : "2–4 arbetsdagar (Standard)"}
          </p>

          {/* Horisontell miniatyrbricka */}
          <div className="mt-2.5 flex gap-2 overflow-x-auto scrollbar-none bg-[#fafafa] p-2.5">
            {items.map((item) => {
              const detail = productDetails[item.product_id];
              const image = item.image || detail?.image || null;
              const unitPrice = detail?.price ?? item.price;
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
                <div key={item.id} className="w-[74px] shrink-0">
                  <div className="relative h-[96px] w-[74px] overflow-hidden bg-[#eeeeee]">
                    {image ? (
                      <Image
                        src={image}
                        alt={item.name}
                        fill
                        sizes="74px"
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ShoppingBag className="h-5 w-5 text-[#cccccc]" />
                      </div>
                    )}
                    {hasDiscount && discountPct > 0 && (
                      <span className="absolute top-0 left-0 bg-[#fa6338] px-1 py-0.5 text-[9px] font-bold leading-none text-white">
                        -{discountPct}%
                      </span>
                    )}
                    {item.quantity > 1 && (
                      <span className="absolute right-0 bottom-0 bg-[#222222]/85 px-1 py-0.5 text-[9px] font-bold leading-none text-white">
                        ×{item.quantity}
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-1 text-[12px] font-bold leading-tight ${
                      hasDiscount ? "text-[#fa6338]" : "text-[#222222]"
                    }`}
                  >
                    {(unitPrice * item.quantity).toLocaleString("sv-SE")} kr
                  </div>
                </div>
              );
            })}
          </div>

          {/* Leveransmetod-val */}
          <div className="mt-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold text-[#222222]">
                Leveransmetod
              </span>
              {freeStandardShipping && (
                <span className="text-[11px] font-semibold text-[#007d49]">
                  ✓ Fri standardfrakt
                </span>
              )}
            </div>

            {/* Standardfrakt */}
            <button
              type="button"
              onClick={() => onSelectShipping("standard")}
              className={`flex w-full items-start gap-2.5 border p-3 text-left transition-colors cursor-pointer ${
                shippingMethod === "standard"
                  ? "border-[#000000] bg-white"
                  : "border-[#e5e5e5] bg-white"
              }`}
            >
              <span
                className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${
                  shippingMethod === "standard"
                    ? "border-[#000000] bg-[#000000] text-white"
                    : "border-[#cccccc] bg-white"
                }`}
              >
                {shippingMethod === "standard" && (
                  <Check className="h-3 w-3" strokeWidth={3} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[#222222]">
                    Standardfrakt
                  </span>
                  {freeStandardShipping ? (
                    <span className="rounded-[2px] bg-[#0096ad] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                      Fri frakt
                    </span>
                  ) : (
                    <span className="text-[13px] font-bold text-[#222222]">
                      49 kr
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-[11px] text-[#666666]">
                  2–4 arbetsdagar · Spårbar leverans till ombud eller brevlåda
                </span>
              </span>
            </button>

            {/* Expressfrakt */}
            <button
              type="button"
              onClick={() => onSelectShipping("express")}
              className={`flex w-full items-start gap-2.5 border p-3 text-left transition-colors cursor-pointer ${
                shippingMethod === "express"
                  ? "border-[#000000] bg-white"
                  : "border-[#e5e5e5] bg-white"
              }`}
            >
              <span
                className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${
                  shippingMethod === "express"
                    ? "border-[#000000] bg-[#000000] text-white"
                    : "border-[#cccccc] bg-white"
                }`}
              >
                {shippingMethod === "express" && (
                  <Check className="h-3 w-3" strokeWidth={3} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[#222222]">
                    Expressfrakt
                  </span>
                  <span className="text-[13px] font-bold text-[#222222]">
                    {onlyTestProduct ? "Gratis" : "129 kr"}
                  </span>
                </span>
                <span className="mt-0.5 block text-[11px] text-[#666666]">
                  1–2 arbetsdagar · Prioriterad hantering
                </span>
              </span>
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#f0f0f0] pt-2.5 text-[12px]">
            <span className="text-[#555555]">Spårbar leverans &amp; 30 dagars öppet köp</span>
            <span className="font-bold text-[#0096ad]">GRATIS</span>
          </div>
        </section>

        {/* Sektion E: Betalningsmetod (Stripe) */}
        <section className="mt-2 bg-white px-3.5 py-4">
          <h2 className="mb-3 text-[14px] font-extrabold text-[#222222]">
            Betalningsmetod
          </h2>

          <div className="border border-[#000000] bg-white p-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 border-[#000000]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#000000]" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#222222]">
                    <CreditCard className="h-4 w-4 text-[#2b7de9]" />
                    Kort / Klarna / Swish (Stripe)
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#007d49]">
                    <Lock className="h-3 w-3" />
                    Krypterad
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/visa-icon.png"
                    alt="Visa"
                    className="h-[20px] w-auto rounded-[2px] border border-[#e5e5e5] bg-white px-1 py-0.5"
                  />
                  <span className="inline-flex h-[20px] items-center rounded-[2px] border border-[#e5e5e5] bg-white px-1">
                    <svg
                      className="h-3 w-auto"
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
                    className="h-[20px] w-auto rounded-[2px] border border-[#e5e5e5] bg-white px-1 py-0.5"
                  />
                  <span className="inline-flex h-[20px] items-center rounded-[2px] bg-[#ffb3c7] px-1.5 text-[10px] font-extrabold text-[#111111]">
                    Klarna.
                  </span>
                  <span className="inline-flex h-[20px] items-center rounded-[2px] border border-[#222222] bg-white px-1.5 text-[10px] font-bold text-[#111111]">
                    Apple Pay
                  </span>
                </div>

                <p className="mt-2 text-[11px] leading-relaxed text-[#666666]">
                  Du skickas säkert vidare till Stripe Checkout för att slutföra
                  betalningen.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Sektion F: Ordersammanfattning */}
        <section className="mt-2 bg-white px-3.5 py-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[14px] font-extrabold text-[#222222]">
              Ordersammanfattning
            </h2>
            <Link
              href="/cart"
              className="text-[11px] text-[#666666] underline"
            >
              Ändra varukorg
            </Link>
          </div>

          <div className="mb-3">
            <CouponCodeBox
              subtotal={subtotal}
              email={address.email.trim() || undefined}
              compact
            />
          </div>

          <div className="space-y-2 text-[13px]">
            {totalSavings > 0 && (
              <>
                <div className="flex items-center justify-between text-[#666666]">
                  <span>Ordinarie pris</span>
                  <span className="text-[#222222]">
                    {referenceTotal.toLocaleString("sv-SE")} kr
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#666666]">
                  <span>Rabatt</span>
                  <span className="font-bold text-[#fa6338]">
                    -{totalSavings.toLocaleString("sv-SE")} kr
                  </span>
                </div>
              </>
            )}

            {appliedCoupon && couponDeduction > 0 && (
              <div className="flex items-center justify-between text-[#007d49]">
                <span>
                  Rabattkupong ({appliedCoupon.code})
                </span>
                <span className="inline-flex items-center rounded-[2px] bg-[#fff3ef] border border-[#ffd8cc] px-1.5 py-0.5 text-[11.5px] font-extrabold text-[#fa6338]">
                  &minus;{appliedCoupon.discountPercent} %
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-[#666666]">
              <span>
                Delsumma ({totalItems} {totalItems === 1 ? "vara" : "varor"})
              </span>
              <span className="text-[#222222]">
                {subtotal.toLocaleString("sv-SE")} kr
              </span>
            </div>

            <div className="flex items-center justify-between text-[#666666]">
              <span>
                Frakt ({shippingMethod === "express" ? "Express" : "Standard"})
              </span>
              {shipping === 0 ? (
                <span className="font-bold text-[#0096ad]">GRATIS</span>
              ) : (
                <span className="text-[#222222]">{shipping} kr</span>
              )}
            </div>

            {shippingMethod === "standard" &&
              !onlyTestProduct &&
              subtotal < freeShippingThreshold && (
                <div className="bg-[#e8f7fa] px-2.5 py-2 text-[11px] text-[#222222]">
                  Handla för{" "}
                  <strong className="font-bold text-[#fa6338]">
                    {(freeShippingThreshold - subtotal).toLocaleString("sv-SE")}{" "}
                    kr
                  </strong>{" "}
                  till för fri standardfrakt.
                </div>
              )}

            <div className="flex items-baseline justify-between border-t border-[#efefef] pt-3">
              <div>
                <span className="text-[14px] font-extrabold text-[#222222]">
                  Totalt
                </span>
                <span className="ml-1 text-[11px] text-[#767676]">
                  (Inkl. moms)
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                {totalSavings > 0 && (
                  <span className="text-[11px] text-[#959595] line-through">
                    {(referenceTotal + shipping).toLocaleString("sv-SE")} kr
                  </span>
                )}
                <span className="text-[18px] font-extrabold text-[#fa6338]">
                  {orderTotal.toLocaleString("sv-SE")} kr
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Sektion G: SHEIN Security & Privacy Footer (exakt som m.shein.se) */}
        <section className="mt-2 bg-white px-3.5 py-4">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#007d49]">
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Säkerhet &amp; Integritet</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#767676]">
            Vi använder branschstandardiserade tekniska och administrativa
            säkerhetsåtgärder för att skydda dina personuppgifter. Kortuppgifter
            hanteras säkert via Stripe och lagras aldrig hos Noweste.
          </p>

          {submitError && (
            <div className="mt-3 border border-[#fa6338]/40 bg-[#fff5f5] px-3 py-2.5 text-[12px] font-medium text-[#fa6338]">
              {submitError}
            </div>
          )}

          <p className="mt-3 text-center text-[11px] text-[#767676]">
            Genom att beställa godkänner du{" "}
            <Link href="/terms" className="text-[#222222] underline">
              Köpvillkor
            </Link>{" "}
            och{" "}
            <Link href="/privacy" className="text-[#222222] underline">
              Integritetspolicy
            </Link>
            .
          </p>
        </section>

        {/* ═════════════════════════════════════════════════════════════
            5. SHEIN STICKY BOTTOM PLACE-ORDER BAR (flush bottom-0)
            ═════════════════════════════════════════════════════════════ */}
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[#e8e8e8] bg-white px-3 py-2.5 shadow-[0_-4px_14px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[19px] font-extrabold leading-none tracking-tight text-[#fa6338]">
                  {orderTotal.toLocaleString("sv-SE")}
                  <span className="text-[12px] font-bold ml-[1px]">kr</span>
                </span>
                {totalSavings > 0 && (
                  <span className="text-[11px] text-[#959595] line-through leading-none">
                    {(referenceTotal + shipping).toLocaleString("sv-SE")}kr
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[10px] leading-tight text-[#007d49]">
                {shipping === 0
                  ? "Fri frakt ingår · Inkl. moms"
                  : `+${shipping} kr frakt · Inkl. moms`}
              </p>
            </div>

            <div className="relative shrink-0">
              {shipping === 0 && (
                <span className="absolute -top-2.5 right-0 z-10 inline-flex items-center gap-0.5 rounded-[2px] bg-[#0096ad] px-1.5 py-[2px] text-[9px] font-bold uppercase text-white shadow-sm leading-none">
                  <Truck className="h-2.5 w-2.5" strokeWidth={2.4} />
                  Fri frakt
                </span>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="flex h-[44px] min-w-[164px] items-center justify-center gap-1.5 rounded-[2px] bg-[#000000] px-5 text-[13px] font-bold uppercase tracking-wide text-white active:bg-[#222222] disabled:bg-[#999999] cursor-pointer disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Förbereder...</span>
                  </>
                ) : (
                  <span>Beställ &amp; betala</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* ═══════════════════════════════════════════════════════════════
          6. SHEIN MOBIL ORDERDETALJER BOTTOM-SHEET
          ═══════════════════════════════════════════════════════════════ */}
      {orderDetailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label="Orderdetaljer"
          onClick={() => onSetOrderDetailsOpen(false)}
        >
          <div
            className="flex max-h-[82vh] w-full flex-col rounded-t-[12px] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex items-center justify-center border-b border-[#f0f0f0] px-4 py-3.5">
              <div className="text-center">
                <h3 className="text-[16px] font-extrabold text-[#222222]">
                  Orderdetaljer
                </h3>
                <p className="text-[11px] text-[#767676]">
                  Visar {totalItems} {totalItems === 1 ? "vara" : "varor"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetOrderDetailsOpen(false)}
                aria-label="Stäng"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center text-[#555555] cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.8} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">
              <div className="mb-3 flex items-center gap-2 border border-[#d6eaf8] bg-[#f4f9fd] px-3 py-2 text-[11px] text-[#222222]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#2d68a8]" />
                <span>30 dagars öppet köp gäller på hela din beställning.</span>
              </div>

              <ul className="divide-y divide-[#f0f0f0]">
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
                      <div className="relative h-[76px] w-[58px] shrink-0 overflow-hidden bg-[#f4f4f4]">
                        {image ? (
                          <Image
                            src={image}
                            alt={item.name}
                            fill
                            sizes="58px"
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
                          <p className="mt-0.5 text-[11px] text-[#767676]">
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

            <div className="flex items-center justify-between gap-3 border-t border-[#efefef] px-4 py-3">
              <Link
                href="/cart"
                className="text-[12px] font-semibold text-[#2d68a8] underline"
              >
                Redigera varukorg
              </Link>
              <button
                type="button"
                onClick={() => onSetOrderDetailsOpen(false)}
                className="h-[38px] bg-[#000000] px-6 text-[12px] font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                Stäng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
