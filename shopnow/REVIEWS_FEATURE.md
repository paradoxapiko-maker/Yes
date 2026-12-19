# Produktrecensioner - Komplett Guide

En fullständig recensionssektion där kunder kan lämna omdömen och betyg på produkter.

## 🌟 Funktioner

### Recensionssammanfattning
- ✅ Genomsnittligt betyg (1-5 stjärnor)
- ✅ Totalt antal recensioner
- ✅ Fördelning av betyg (stapeldiagram)
- ✅ Visuell presentation med stjärnor

### Skriv recension
- ✅ Betygsättning (1-5 stjärnor) med hover-effekt
- ✅ Rubrik (valfri, max 100 tecken)
- ✅ Kommentar (valfri, max 1000 tecken)
- ✅ Teckenvräkning i realtid
- ✅ Formulärvalidering

### Recensionslista
- ✅ Visar alla recensioner kronologiskt (nyast först)
- ✅ Användarnamn och datum
- ✅ Verifierat köp-märkning
- ✅ "Hjälpsam"-räknare
- ✅ Stjärnbetyg per recension
- ✅ Responsiv design

## 📊 Databasstruktur

### Tabell: `reviews`
```sql
CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
  title TEXT,
  comment TEXT,
  verified_purchase INTEGER NOT NULL DEFAULT 0,
  helpful_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### Tabell: `review_images`
```sql
CREATE TABLE review_images (
  id TEXT PRIMARY KEY,
  review_id TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
);
```

### Index
- `idx_reviews_product_id` - För snabbare hämtning per produkt
- `idx_reviews_user_id` - För snabbare hämtning per användare
- `idx_reviews_rating` - För filtrering på betyg

## 🔧 Installation

### 1. Kör migration
```bash
npx tsx --env-file=.env src/lib/add-reviews-migration.ts
```

**Resultat:**
- Skapar `reviews` och `review_images` tabeller
- Lägger till index för prestanda
- Uppsättning av foreign keys

### 2. Seed exempeldata (valfritt)
```bash
npx tsx --env-file=.env src/lib/seed-reviews.ts
```

**Resultat:**
- Lägger till 2-4 recensioner per produkt
- Skapar demo-användare
- Blandar betyg (1-5 stjärnor)
- Varierade verifierade köp

## 📡 API Endpoints

### GET /api/reviews?product_id=xxx
Hämta alla recensioner för en produkt

**Response:**
```json
[
  {
    "id": "rev_123",
    "product_id": "prod_456",
    "user_id": "user_789",
    "rating": 5,
    "title": "Fantastisk produkt!",
    "comment": "Jag är supernöjd...",
    "verified_purchase": 1,
    "helpful_count": 12,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z",
    "user": {
      "id": "user_789",
      "name": "Anna Andersson",
      "email": "anna@example.com"
    },
    "images": []
  }
]
```

### POST /api/reviews
Skapa en ny recension

**Request:**
```json
{
  "product_id": "prod_456",
  "user_id": "user_789",
  "rating": 5,
  "title": "Fantastisk!",
  "comment": "Jag är supernöjd...",
  "verified_purchase": 1
}
```

**Validering:**
- `product_id` - Obligatorisk
- `user_id` - Obligatorisk
- `rating` - Obligatorisk, 1-5
- `title` - Valfri, max 100 tecken
- `comment` - Valfri, max 1000 tecken

## 🎨 Komponenter

### ProductReviews
Huvudkomponent för recensionssektionen

```tsx
import ProductReviews from "@/components/product/ProductReviews";

<ProductReviews 
  productId={product.id} 
  productName={product.name} 
/>
```

**Props:**
- `productId` - Produktens ID
- `productName` - Produktens namn (för meddelanden)

## 💡 Användning

### På produktsidan
Komponenten är redan integrerad i produktsidan (`/products/[slug]`)

### Exempel: Manuellt lägga till recension

```typescript
const response = await fetch("/api/reviews", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    product_id: "prod_123",
    user_id: "user_456",
    rating: 5,
    title: "Älskar den!",
    comment: "Fantastisk kvalitet!",
    verified_purchase: 1,
  }),
});

if (response.ok) {
  const review = await response.json();
  console.log("Recension skapad:", review);
}
```

## 🎯 Design

### Layout
```
┌────────────────────────────────────┐
│  Kundrecensioner                   │
├────────────────────────────────────┤
│  ┌──────────┬───────────────────┐  │
│  │  4.5/5   │  5★ ████████████  │  │
│  │  ★★★★★   │  4★ ████████      │  │
│  │  12 rec  │  3★ ███           │  │
│  │          │  2★ █             │  │
│  │          │  1★               │  │
│  └──────────┴───────────────────┘  │
│                                    │
│  [Skriv en recension]              │
├────────────────────────────────────┤
│  ★★★★★ Anna A.  ✓Verifierat       │
│  Fantastisk produkt!               │
│  "Jag är supernöjd..."            │
│  👍 Hjälpsam (12)                  │
├────────────────────────────────────┤
│  ★★★★☆ Lars L.                     │
│  Bra men kan förbättras            │
│  ...                               │
└────────────────────────────────────┘
```

### Färger
- Stjärnor (aktiv): `#e8485a` (röd)
- Stjärnor (inaktiv): `#e8e8e8` (ljusgrå)
- Verifierat köp: `#059669` (grön)
- Text (primär): `#111` (nästan svart)
- Text (sekundär): `#666` (grå)

### Responsiv design
- **Mobil**: Staplad layout, fullbredd formulär
- **Tablet**: 2-kolumn summary
- **Desktop**: 2-kolumn summary, sidoläge för formulär

## 🔒 Säkerhet

### TODO: Autentisering
Nuvarande implementation använder en demo user-id. För produktion:

```typescript
// Hämta user från session
import { getServerSession } from "next-auth";

const session = await getServerSession();
if (!session?.user?.id) {
  return NextResponse.json(
    { error: "Du måste vara inloggad" },
    { status: 401 }
  );
}
```

### Validering
- Rating måste vara 1-5
- Längdbegränsningar (title: 100, comment: 1000)
- SQL-injection skydd via parametriserade queries
- XSS-skydd genom React's automatiska escaping

## 📈 Statistik

Efter seeding:
- **5 produkter** med recensioner
- **18 totala recensioner** (2-4 per produkt)
- **~15 demo-användare** skapade
- **Blandade betyg** (1-5 stjärnor)
- **70% verifierade köp**

## ⚡ Prestanda

### Optimeringar
- Index på product_id, user_id, rating
- Single query för user info (JOIN)
- Lazy loading av bilder
- Effektiv betygsberäkning

### Cache-strategi
```typescript
// Revalidate reviews varje minut
const res = await fetch(`/api/reviews?product_id=${id}`, {
  next: { revalidate: 60 }
});
```

## 🚀 Framtida förbättringar

- [ ] Ladda upp bilder med recensioner
- [ ] Filtrera efter betyg
- [ ] Sortera (nyast, högst betyg, mest hjälpsam)
- [ ] "Hjälpsam"-knapp funktionalitet
- [ ] Svara på recensioner (admin/seller)
- [ ] Rapportera olämpliga recensioner
- [ ] Paginering för många recensioner
- [ ] Redigera/ta bort egna recensioner
- [ ] Email-notifikationer vid ny recension

## 🧪 Testning

### Manuell testning
1. Gå till en produktsida: http://localhost:3000/products/yoga-matta-premium
2. Scrolla ner till recensionssektionen
3. Klicka "Skriv en recension"
4. Välj betyg, skriv rubrik och kommentar
5. Klicka "Publicera recension"
6. Recensionen ska visas direkt

### Test med curl
```bash
# Skapa recension
curl -X POST http://localhost:3000/api/reviews \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "prod_123",
    "user_id": "user_456",
    "rating": 5,
    "title": "Test",
    "comment": "Detta är ett test"
  }'

# Hämta recensioner
curl http://localhost:3000/api/reviews?product_id=prod_123
```

## 📝 Exempel: Exempeldata

```typescript
// Högbetyg
{
  rating: 5,
  title: "Fantastisk produkt!",
  comment: "Jag är supernöjd med mitt köp...",
  verified_purchase: 1
}

// Medelbetyg
{
  rating: 4,
  title: "Bra men kan förbättras",
  comment: "Generellt sett en bra produkt...",
  verified_purchase: 1
}

// Lågbetyg
{
  rating: 3,
  title: "OK produkt",
  comment: "Det är okej för priset...",
  verified_purchase: 0
}
```

## ✅ Status

- ✅ Databasmigrering: Komplett
- ✅ API endpoints: Komplett
- ✅ Frontend komponenter: Komplett
- ✅ Exempeldata: Komplett
- ✅ Responsiv design: Komplett
- ✅ Formulärvalidering: Komplett
- ⏳ Autentisering: TODO
- ⏳ Bilduppladdning: TODO
- ⏳ Hjälpsam-funktion: TODO

---

**Version:** 1.0.0
**Utvecklingsserver:** http://localhost:3000
**Testprodukt:** http://localhost:3000/products/yoga-matta-premium
