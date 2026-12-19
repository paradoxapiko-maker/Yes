# Hierarkisk Kategorisystem - Implementeringsguide

## Översikt

Din webbutik har nu ett hierarkiskt kategorisystem som liknar SHEIN:s layout. Kategorierna organiseras automatiskt i grupper baserat på namnkonventionen, och visas som runda bildcirklar med tillhörande namn.

## Funktion

### Automatisk Gruppering

Kategorier grupperas **automatiskt** baserat på namnmönster:

1. **Hierarkisk namn med ">"**: 
   - `"Kläder > T-shirts"` → Huvudgrupp: "Kläder", Underkategori: "T-shirts"
   - `"Kläder > Jeans"` → Huvudgrupp: "Kläder", Underkategori: "Jeans"

2. **Hierarkisk namn med "-"**: 
   - `"Elektronik - Mobiler"` → Huvudgrupp: "Elektronik", Underkategori: "Mobiler"

3. **Nyckelord i namn**:
   - Namn innehåller "Women" eller "Dam" → Huvudgrupp: "Kläder för Kvinnor"
   - Namn innehåller "Men" eller "Herr" → Huvudgrupp: "Kläder för Män"

4. **Enkla namn**:
   - `"Sport"` → Huvudgrupp: "Sport" (ingen hierarki)

## Sidor

### `/kategorier` - Hierarkisk Kategoriöversikt
**URL**: `https://dinwebbplats.se/kategorier`

Denna sida visar:
- ✅ Alla huvudkategorier med emojis
- ✅ Underkategorier som **runda bildcirklar** (SHEIN-stil)
- ✅ Klickbara kategorisamlingar
- ✅ Responsiv design för mobil/desktop
- ✅ Visuell hierarki med ikoner

### `/categories` - Enkel Kategorilista
**URL**: `https://dinwebbplats.se/categories`

Detta är den ursprungliga kategorisidan.

### `/menu` - Meny & Utvalda Produkter
**URL**: `https://dinwebbplats.se/menu`

Interaktiv meny med:
- ✅ Utvalda produkter
- ✅ Nyheter
- ✅ Reaprodukter
- ✅ Tvåkolumnsöversikt

## Exempel på Kategorinamn

För att få optimal hierarki, struktura dina kategorier så här:

```
Databas:
├── Kläder > T-shirts
├── Kläder > Jeans
├── Kläder > Klänningar
├── Elektronik > Mobiler
├── Elektronik > Hörlurar
├── Sport > Yoga
└── Sport > Löpning
```

**Resultat på `/kategorier`:**

```
🛍️ Kläder
├─ T-shirts ⭕ [bild]
├─ Jeans ⭕ [bild]
└─ Klänningar ⭕ [bild]

🖥️ Elektronik
├─ Mobiler ⭕ [bild]
└─ Hörlurar ⭕ [bild]

⚽ Sport
├─ Yoga ⭕ [bild]
└─ Löpning ⭕ [bild]
```

## Implementeringsdetaljer

### Filer

**Nya filer skapade:**
- `/src/lib/categoryHierarchy.ts` - Hierarkilogik
- `/src/components/layout/HierarchicalCategoriesView.tsx` - Hierarkisk visning
- `/src/app/menu/page.tsx` - Menysida

**Uppdaterade filer:**
- `/src/app/(shop)/kategorier/page.tsx` - Använder nu HierarchicalCategoriesView
- `/src/app/categories/page.tsx` - Använder HierarchicalCategoriesView

### Funktion: `groupCategoriesByPattern()`

Denna funktion i `categoryHierarchy.ts` grupperar kategorier automatiskt:

```typescript
const groups = groupCategoriesByPattern(categories);
// Map<string, { name: string; icon?: string; items: Category[] }>
```

**Exempel:**
```typescript
Input: [
  { id: "1", name: "Kläder > T-shirts", slug: "klader-tshirts", ... },
  { id: "2", name: "Kläder > Jeans", slug: "klader-jeans", ... },
  { id: "3", name: "Sport", slug: "sport", ... },
]

Output: Map {
  "Kläder" => {
    name: "Kläder",
    icon: "🛍️",
    items: [
      { name: "T-shirts", slug: "klader-tshirts", ... },
      { name: "Jeans", slug: "klader-jeans", ... },
    ]
  },
  "Sport" => {
    name: "Sport",
    icon: "🛍️",
    items: [
      { name: "Sport", slug: "sport", ... },
    ]
  },
}
```

## Visuellt Design

### Runda Bildcirkler (SHEIN-stil)
- ✅ Perfekt cirkulär form (`rounded-full`)
- ✅ Responsive storlek (skalad från mobil till desktop)
- ✅ Hover-effekt: zoom + börja skugga
- ✅ Border transitions vid hover
- ✅ Fallback emoji om ingen bild finns

### Layout
- ✅ Tvåkolumns design på desktop
- ✅ Responsiv gridlayout
- ✅ Visuell hierarki med emojis
- ✅ Klara kategoriavdelningar

## Databaskrav

**Ingen förändring behövs!** Systemet använder befintlig `categories`-tabell:

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  image TEXT,
  icon TEXT,
  is_active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT
);
```

## API & Funktionalitet

Alla befintliga API:er, Stripe, betalningssystem och andra funktioner **är oförändrade**:

✅ `/api/categories` - Fungerar som tidigare
✅ `/api/products` - Fungerar som tidigare
✅ Stripe integration - Oförändrad
✅ Databas - Oförändrad
✅ Autentisering - Oförändrad
✅ Varukorg - Oförändrad

## Navigering

**Från Navbar:**
- "Kategorier"-knappen öppnar MegaMenu (befintlig)
- "Kategorier"-länk i mobil meny → `/kategorier`

**Från Kategorisamlingen:**
- Klicka på en underkategori → `/category/[slug]`
- Produkter filtreras efter kategori

## Customization

För att ändra hierarkin, uppdatera `src/lib/categoryHierarchy.ts`:

```typescript
export const categoryHierarchy: CategoryGroup[] = [
  {
    id: "women-clothing",
    name: "Kläder för Kvinnor",
    slug: "women-clothing",
    icon: "👗",
    subcategories: ["tops", "dresses", "bottoms"],
  },
  // ... fler grupper
];
```

**Notering:** För närvarande använder systemet **smart automatisk gruppering** baserat på kategorinamn. Om du vill ha mer kontroll, kan du uppdatera `groupCategoriesByPattern()` i samma fil.

## Felsökning

**Problem: Kategorier grupperas inte korrekt**
- Kontrollera kategorinamnen i databasen
- Se till att du använder `>` eller `-` för hierarki
- Exempel: `"Kläder > T-shirts"` (not `"Klader>T-shirts"`)

**Problem: Emojis visas inte**
- Kontrollera att `icon`-fältet är tomt (null) eller innehåller emoji
- Systemet visar default 🛍️ om inget icon finns

**Problem: Bilder visas inte i cirklarna**
- Kontrollera att `image`-fältet innehåller en giltig bild-URL
- Bilderna optimeras automatiskt med Next.js Image

## Framtida Utökningar

Du kan enkelt:

1. **Lägga till parent_category_id i databasen** för explicit hierarki
2. **Lägga till sub-subcategories** (3+ nivåer djupt)
3. **Anpassa färger och ikoner** per kategorigrupp
4. **Lägga till featured products** per underkategori
5. **Skapa custom routing** för speciella kategorikombinationer

Allt utan att påverka befintlig funktionalitet!
