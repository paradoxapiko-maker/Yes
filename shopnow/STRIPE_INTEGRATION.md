# Stripe Integration - ShopNow

## Översikt

Kassan är nu helt integrerad med Stripe för säkra betalningar. Alla betalningar behandlas via Stripe Checkout och bokförs automatiskt i systemet.

## Flöde

1. **Kunden fyller i leveransadress och väljer fraktsätt** på `/checkout`
2. **Klickar på "Gå till betalning"** → skapar en Stripe Checkout Session via `/api/create-checkout-session`
3. **Omdirigeras till Stripe Checkout** där de väljer betalningsmetod (kort, Klarna, etc.)
4. **Efter lyckad betalning** → omdirigeras till `/checkout/success?session_id={ID}`
5. **Success-sidan** anropar `/api/process-order` som:
   - Verifierar betalningen hos Stripe
   - Skapar ordern i databasen
   - Minskar lagersaldo
   - Visar orderbekräftelse

## API Routes

### `/api/create-checkout-session` (POST)
Skapar en Stripe Checkout Session.

**Request body:**
```json
{
  "email": "kund@example.com",
  "firstName": "Anna",
  "lastName": "Andersson",
  "phone": "070-123 45 67",
  "street": "Storgatan 12",
  "zip": "123 45",
  "city": "Stockholm",
  "country": "Sverige",
  "shippingMethod": "standard",
  "items": [
    { "product_id": "uuid", "quantity": 2 }
  ]
}
```

**Response:**
```json
{
  "url": "https://checkout.stripe.com/c/pay/cs_test_..."
}
```

### `/api/process-order` (POST)
Behandlar ordern efter lyckad Stripe-betalning.

**Request body:**
```json
{
  "sessionId": "cs_test_..."
}
```

**Response:**
```json
{
  "orderNumber": "SN-ABC123",
  "total": 599,
  "email": "kund@example.com",
  "customerName": "Anna Andersson"
}
```

## Miljövariabler

Följande variabler måste sättas i `.env`:

```env
# Stripe nycklar
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_PUBLISHABLE_KEY="pk_live_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."

# App URL för Stripe redirects
NEXT_PUBLIC_APP_URL="https://yourdomain.com"
```

## Databas

Nya kolumner i `orders` tabellen:
- `payment_intent_id` - Stripe Payment Intent ID för att undvika duplicerade ordrar
- `payment_method` - Betalningsmetod (sätts till "stripe")
- `payment_status` - "PAID" när betalningen är genomförd
- `status` - "CONFIRMED" när betalningen är genomförd

## Säkerhet

- ✅ Validering av alla fält innan Stripe-anrop
- ✅ Verifiering av betalningsstatus hos Stripe innan orderläggning
- ✅ Idempotent orderhantering (dubbelkontroll via payment_intent_id)
- ✅ Lagervalidering både före och efter betalning
- ✅ Säker metadata-överföring via Stripe

## Testning

För att testa med Stripe testkort:
1. Byt till test-nycklar i `.env` (sk_test_... och pk_test_...)
2. Använd testkort: `4242 4242 4242 4242`
3. Valfritt CVV och framtida utgångsdatum

## Produktion

Innan produktion:
1. ✅ Byt till live-nycklar (sk_live_... och pk_live_...)
2. ✅ Sätt korrekt `NEXT_PUBLIC_APP_URL`
3. ⚠️ Konfigurera webhook för `checkout.session.completed` (om önskat)
   - Webhook URL: `https://yourdomain.com/api/webhooks/stripe`
   - Sätt `STRIPE_WEBHOOK_SECRET` i `.env`

## Webhook (Valfritt)

En webhook-endpoint finns på `/api/webhooks/stripe` som kan ta emot händelser från Stripe. Detta är användbart för att:
- Skapa ordrar automatiskt när betalning genomförs
- Hantera återbetalningar
- Synkronisera status

**OBS:** Webhooks är för närvarande inte nödvändiga eftersom order-skapande sker direkt i success-flödet.
