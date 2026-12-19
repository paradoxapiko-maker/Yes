# Produktvarianter (Color Variants) - SHEIN-stil

Denna funktion implementerar produktvarianter precis som på SHEIN.com där produkter kan ha flera färgvarianter med egna bilder.

## Funktioner

### 1. Produktsida (Product Detail Page)
- Visar färgvarianter som små produktbilder (72x72px)
- Klicka på en variant för att byta till den produkten
- Aktiv variant markeras med en röd ring och checkmark
- Visa lagerstatus för varje variant
- Hover-effekt med zoom på bilderna
- Dynamiskt uppdaterad färgtitel

### 2. Produktkort (Product Cards)
- Visar upp till 6 färgvarianter som små rundade bilder (24x24px)
- Hover över en variant för att byta huvudbilden
- Klicka på en variant för att gå till den produkten
- Visar "+X" om det finns fler än 6 varianter

### 3. Databasstruktur
Nya kolumner i `products`-tabellen:
- `parent_product_id`: Referens till huvudprodukten (NULL för huvudprodukter)
- `color`: Färgnamn för varianten

## Installation

Kör migrationen för att lägga till nya kolumner:

```bash
npx tsx --env-file=.env src/lib/add-variants-migration.ts
```

Lägg till exempeldata med varianter:

```bash
npx tsx --env-file=.env src/lib/seed-variants.ts
```

## Användning

### Skapa en produktvariant

```typescript
// 1. Skapa huvudprodukten
const parentProduct = {
  name: "T-shirt",
  slug: "t-shirt",
  color: "Vit",
  parent_product_id: null,
  // ... andra fält
};

// 2. Skapa varianter
const variant = {
  name: "T-shirt - Svart",
  slug: "t-shirt-svart",
  color: "Svart",
  parent_product_id: parentProduct.id,
  // ... andra fält (pris, lager, etc.)
};
```

### API-ändringar

#### GET /api/products/[slug]
Returnerar nu:
```json
{
  "id": "...",
  "name": "...",
  "color": "Vit",
  "parent_product_id": null,
  "variants": [
    {
      "id": "...",
      "name": "... - Svart",
      "slug": "...-svart",
      "color": "Svart",
      "images": [...],
      "stock": 120
    },
    // ... fler varianter
  ]
}
```

#### GET /api/products
- Returnerar endast huvudprodukter (WHERE parent_product_id IS NULL)
- Inkluderar variants-array för varje produkt med varianter

## Komponenter

### ColorVariants
Visar färgvarianter på produktsidan

```tsx
import ColorVariants from "@/components/product/ColorVariants";

<ColorVariants 
  variants={product.variants} 
  currentProductId={product.id} 
/>
```

### ProductCard
Automatiskt visar färgvarianter om de finns

```tsx
import ProductCard from "@/components/product/ProductCard";

<ProductCard product={product} />
```

## Design

Komponenten följer SHEIN:s designprinciper:
- Små produktbilder istället för färgcirklar
- Röd accentfärg (#e8485a) för aktiva val
- Hover-effekter med zoom och skalning
- Responsiv design (mobil och desktop)
- Visuella indikatorer för lager och tillgänglighet

## Exempel

### T-shirt med 5 färger
- Vit (parent)
- Svart
- Marinblå
- Grå
- Rosa

### Jeans med 4 färger
- Blå (parent)
- Svart
- Ljusblå
- Grå

### Yogamatta med 4 färger
- Lila (parent)
- Blå
- Rosa
- Svart

## Tekniska detaljer

- **Databas**: SQLite (Turso/libSQL)
- **Frontend**: Next.js 16 med Turbopack
- **State Management**: Zustand (för varukorg)
- **Styling**: Tailwind CSS
- **Bilder**: Next.js Image med Picsum för exempel

## Framtida förbättringar

- [ ] Lägg till storleksvarianter
- [ ] Kombinera färg + storlek
- [ ] Filtrera på färg i produktlistor
- [ ] Bildgalleri med swipe för varje variant
- [ ] Lazy loading för variantbilder
