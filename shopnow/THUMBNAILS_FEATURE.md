# Produktbilder med Thumbnails - SHEIN-stil

Implementering av bildgalleri med thumbnails för produktsidor, precis som på SHEIN.se.

## Funktioner

### 1. **Bildgalleri med Thumbnails**
- Vertikala thumbnails på desktop (vänster sida)
- Horisontella thumbnails på mobil (under huvudbilden)
- Klickbara thumbnails för att byta huvudbild
- Aktiv thumbnail markeras med röd ring
- Smooth transitions mellan bilder

### 2. **Huvudbild med Zoom**
- Klicka på huvudbilden för att zooma in (1.5x)
- Klicka igen för att zooma ut
- Smooth zoom-transition
- Hover-hint för zoom-funktionalitet

### 3. **Navigeringsknappar**
- Föregående/Nästa-knappar
- Visas vid hover på desktop
- Runda knappar med vit bakgrund
- Smooth fade-in/fade-out

### 4. **Bildräknare**
- Visar aktuell bild / totalt antal bilder
- Svart halvtransparent bakgrund
- Positionerad längst ner till höger
- Alltid synlig

### 5. **Rabatt-badge**
- Visar rabatt i procent
- Röd bakgrund (#e8485a)
- Positionerad längst upp till vänster
- Shadow för bättre synlighet

## Design

### Layout
```
┌─────────────────────────────────────┐
│  [T]  ┌──────────────────┐          │
│  [H]  │                  │  Produkt │
│  [U]  │   Huvudbild      │  Info    │
│  [M]  │                  │          │
│  [B]  └──────────────────┘          │
│       1 / 4                          │
└─────────────────────────────────────┘
```

### Responsiv design
- **Desktop**: Thumbnails till vänster (vertikal)
- **Tablet**: Thumbnails till vänster (mindre)
- **Mobil**: Thumbnails under (horisontell scroll)

### Färger
- Aktiv thumbnail ring: `#e8485a` (röd)
- Inaktiv thumbnail ring: `#e8e8e8` (ljusgrå)
- Hover ring: `#999` (mörkgrå)
- Bakgrund: `#f6f6f6` (ljusgrå)

### Storlekar
- **Thumbnails Desktop**: 80x80px
- **Thumbnails Tablet**: 64x64px
- **Thumbnails Mobil**: 56x56px
- **Huvudbild**: Aspect ratio 1:1 (square)

## Komponenter

### ProductImageGallery
Huvudkomponent för bildgalleriet

```tsx
import ProductImageGallery from "@/components/product/ProductImageGallery";

<ProductImageGallery
  images={product.images || []}
  productName={product.name}
  productSlug={product.slug}
  discount={discount}
/>
```

#### Props
- `images`: Array av ProductImage-objekt
- `productName`: Produktens namn (för alt-text)
- `productSlug`: Slug för fallback-bild
- `discount`: Rabatt i procent (optional)

## Databasstruktur

Tabellen `product_images` innehåller:
```sql
CREATE TABLE product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  url TEXT NOT NULL,
  alt TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
)
```

## Installation

### 1. Lägg till fler bilder till befintliga produkter
```bash
npx tsx --env-file=.env src/lib/add-product-images.ts
```

Detta script lägger till 3 extra bilder (totalt 4) till varje produkt som bara har 1 bild.

### 2. Komponenten är redan integrerad
Produktsidan använder automatiskt `ProductImageGallery` när produkter har flera bilder.

## Användning

### Skapa produkt med flera bilder

```typescript
// 1. Skapa produkt
const product = {
  id: "prod_123",
  name: "Min Produkt",
  slug: "min-produkt",
  // ... andra fält
};

// 2. Lägg till bilder med sort_order
const images = [
  { product_id: "prod_123", url: "bild1.jpg", sort_order: 0 },
  { product_id: "prod_123", url: "bild2.jpg", sort_order: 1 },
  { product_id: "prod_123", url: "bild3.jpg", sort_order: 2 },
  { product_id: "prod_123", url: "bild4.jpg", sort_order: 3 },
];
```

### API Response
```json
{
  "id": "prod_123",
  "name": "Min Produkt",
  "images": [
    {
      "id": "img_1",
      "product_id": "prod_123",
      "url": "https://example.com/bild1.jpg",
      "alt": "Produktbild 1",
      "sort_order": 0
    },
    // ... fler bilder
  ]
}
```

## Interaktioner

### Desktop
1. **Klicka på thumbnail** → Byter huvudbild
2. **Klicka på huvudbild** → Zoomar in/ut
3. **Hover på huvudbild** → Visar navigeringsknappar
4. **Klicka pil-knappar** → Navigera mellan bilder

### Mobil
1. **Swipe thumbnails** → Scrolla horisontellt
2. **Tap thumbnail** → Byter huvudbild
3. **Tap huvudbild** → Zoomar in/ut
4. **Pil-knappar** → Alltid synliga

## Tekniska detaljer

### State Management
```typescript
const [selectedIndex, setSelectedIndex] = useState(0);
const [isZoomed, setIsZoomed] = useState(false);
```

### Zoom Implementation
```tsx
<div onClick={() => setIsZoomed(!isZoomed)}>
  <Image
    className={`transition-transform ${
      isZoomed ? "scale-150" : "scale-100"
    }`}
  />
</div>
```

### Thumbnail Scroll
```css
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
```

## Prestanda

### Optimeringar
- Next.js Image-komponent för automatisk optimering
- Lazy loading för thumbnails
- Priority loading för första bilden
- Unoptimized för externa bilder (Picsum)

### Sizes Attribute
```tsx
// Huvudbild
sizes="(max-width: 768px) 100vw, 50vw"

// Thumbnails
sizes="80px"
```

## Exempel

Alla produkter i systemet har nu 4 bilder var:
- **Huvudbild** (sort_order: 0)
- **Bild 2** (sort_order: 1)
- **Bild 3** (sort_order: 2)
- **Bild 4** (sort_order: 3)

## Fallback

Om en produkt saknar bilder används:
```typescript
`https://picsum.photos/seed/${productSlug}/600/600`
```

## Framtida förbättringar

- [ ] Swipe-gester för mobil
- [ ] Fullscreen-läge
- [ ] Video-support
- [ ] 360° produktvisning
- [ ] Lightbox med zoom
- [ ] Bildkarusell på hover (produktkort)

## Accessibility

- ✅ Alt-text för alla bilder
- ✅ Keyboard navigation (tab + enter)
- ✅ ARIA labels för knappar
- ✅ Focus states synliga
- ✅ Responsiv design

## Browser Support

- ✅ Chrome/Edge (senaste)
- ✅ Firefox (senaste)
- ✅ Safari (senaste)
- ✅ Mobila browsers (iOS/Android)
