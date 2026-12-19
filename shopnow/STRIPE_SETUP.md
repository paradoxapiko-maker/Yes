# Stripe Integration - Setup Guide

## Översikt

Projektet är nu konfigurerat för att ta emot betalningar via Stripe. Alla kundbetalningar behandlas säkert genom Stripe Checkout och hamnar på ditt anslutna Stripe-konto.

## Konfiguration

### 1. Miljövariabler

Följande Stripe-nycklar är redan konfigurerade i `.env`:

```
STRIPE_SECRET_KEY="sk_live_YOUR_STRIPE_SECRET_KEY"
STRIPE_PUBLISHABLE_KEY="pk_live_YOUR_STRIPE_PUBLISHABLE_KEY"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_YOUR_STRIPE_PUBLISHABLE_KEY"
```

⚠️ **VIKTIGT:** `STRIPE_WEBHOOK_SECRET` behöver konfigureras för produktion (se steg 2 nedan).

### 2. Webhook-konfiguration (för produktion)

För att webhooks ska fungera i produktion måste du konfigurera en webhook i Stripe Dashboard:

1. Gå till [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Klicka på "Add endpoint"
3. Ange din webhook URL: `https://din-domän.se/api/webhooks/stripe`
4. Välj följande event att lyssna på:
   - `checkout.session.completed`
5. Kopiera "Signing secret" (börjar med `whsec_`)
6. Uppdatera `.env` med webhook secret:
   ```
   STRIPE_WEBHOOK_SECRET="whsec_DIN_WEBHOOK_SECRET_HÄR"
   ```

### 3. Testa lokalt (utveckling)

För lokal testning kan du använda Stripe CLI:

```bash
# Installera Stripe CLI
# https://stripe.com/docs/stripe-cli

# Logga in
stripe login

# Vidarebefordra webhooks till din lokala server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# CLI kommer att ge dig en webhook signing secret (whsec_...)
# Uppdatera .env.local med denna:
STRIPE_WEBHOOK_SECRET="whsec_..."
```

## Hur betalningsflödet fungerar

1. **Kunden går till kassan** (`/checkout`)
   - Fyller i leveransadress
   - Väljer fraktsätt

2. **Klickar på "Gå till betalning"**
   - API-anrop skapas till `/api/create-checkout-session`
   - Stripe Checkout Session skapas med produkter och fraktkostnad
   - Kunden omdirigeras till Stripe Checkout

3. **Kunden betalar på Stripe**
   - Väljer betalningsmetod (kort, Klarna, etc.)
   - Genomför betalning säkert via Stripe

4. **Stripe bekräftar betalning**
   - Stripe skickar webhook-event `checkout.session.completed`
   - Din webhook (`/api/webhooks/stripe`) tar emot eventet
   - Order skapas i databasen med status `CONFIRMED` och `PAID`
   - Lagersaldo uppdateras

5. **Kunden omdirigeras till success-sidan**
   - Visar orderbekräftelse
   - Varukorgen töms automatiskt

## API-rutter som skapades

- **`/api/create-checkout-session`** - Skapar Stripe Checkout Session
- **`/api/webhooks/stripe`** - Tar emot webhooks från Stripe
- **`/api/checkout/session`** - Hämtar sessiondata för success-sidan

## Betalningsmetoder som stöds

Stripe Checkout hanterar automatiskt:
- **Kortbetalningar** (Visa, Mastercard, Amex)
- **Klarna** (Betala senare, Dela upp betalning)
- Enkelt att lägga till fler via Stripe Dashboard

## Säkerhet

✅ Betalningsinformation hanteras helt av Stripe (PCI-compliant)
✅ Webhook-signaturer verifieras för att förhindra manipulation
✅ Live API-nycklar används för produktionsbetalningar
✅ Orderdata sparas säkert i din databas

## Testning

### Testkort för Stripe (testläge)

Om du vill testa med test-nycklar istället för live-nycklar:

- Kort som lyckas: `4242 4242 4242 4242`
- Kort som kräver 3D Secure: `4000 0025 0000 3155`
- Kort som avvisas: `4000 0000 0000 9995`
- Utgångsdatum: Vilket framtida datum som helst
- CVC: Vilka 3 siffror som helst

[Fler testkort](https://stripe.com/docs/testing)

## Support

Vid problem, kontrollera:
1. Att alla miljövariabler är korrekta
2. Att webhook är konfigurerad i Stripe Dashboard
3. Att din server kan ta emot POST-anrop till webhook-rutten
4. Logs i Stripe Dashboard för webhook-events

## Nästa steg

- [ ] Konfigurera webhook i Stripe Dashboard
- [ ] Testa en betalning från checkout till slutförd order
- [ ] Konfigurera e-postbekräftelser (via Resend, redan installerat)
- [ ] Lägg till orderhantering i admin-panelen
