# SHEIN-inspirerad Kategoridesign

## 🎨 Visuell Hierarki

Din kategorisida är nu formaterad enligt SHEIN:s moderna design-språk med hierarkiska kategorier.

### Layout Overview

```
┌─────────────────────────────────────────────────────────┐
│                   HEADER / NAVIGATION                   │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  "Handla per kategori"                                   │
│  Utforska vårt kompletta sortiment organiserat efter...  │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ 👗 KLÄDER FÖR KVINNOR                    Visa alla │ │
│  │  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐      │ │
│  │  │  🔵 │  │  🔵 │  │  🔵 │  │  🔵 │  │  🔵 │      │ │
│  │  └─────┘  └─────┘  └─────┘  └─────┘  └─────┘      │ │
│  │  T-shirts Jeans   Klänningar Kjolar  Skjortor      │ │
│  │  >         >       >         >        >            │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ 👨 KLÄDER FÖR MÄN                        Visa alla │ │
│  │  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐      │ │
│  │  │  🔵 │  │  🔵 │  │  🔵 │  │  🔵 │  │  🔵 │      │ │
│  │  └─────┘  └─────┘  └─────┘  └─────┘  └─────┘      │ │
│  │   Skjortor Jeans   Shorts   Jackor   Sneakers     │ │
│  │   >       >       >       >        >             │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ 👜 ACCESSOARER                           Visa alla │ │
│  │  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐      │ │
│  │  │  🔵 │  │  🔵 │  │  🔵 │  │  🔵 │  │  🔵 │      │ │
│  │  └─────┘  └─────┘  └─────┘  └─────┘  └─────┘      │ │
│  │   Väskor   Smycken  Halsdukar  Kepsar  Handskr    │ │
│  │   >        >       >          >       >          │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ UTFORSKA ALLA PRODUKTER                             │ │
│  │ Se hela vårt sortiment utan kategoribegränsning     │ │
│  │                                      [Shoppa allt →] │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

## 🔄 Runda Bildcirklar (Rund Design)

Varje underkategori visas som en **perfekt cirkel**:

```
         Hover-effekt
         ───────────
         ┌─────────┐
         │ Scale   │  ◀ Bildbilden zoomats
         │ 115%    │
         │ Shadow+ │  ◀ Skugga ökas
         └─────────┘

Vilande:
  ┌─────────────────┐
  │                 │
  │    [🖼️ BILD]    │
  │   eller 🛍️      │
  │                 │
  └─────────────────┘
  2px border: #eeeeee

Hover:
  ┌─────────────────┐
  │   ✨ Shadow     │  ◀ Skugga lyft
  │   ┌───────────┐ │
  │   │          │ │  ◀ Border: #111
  │   │   [🖼️]   │ │     (svart)
  │   │          │ │
  │   └───────────┘ │
  │   ✨ Shadow     │
  └─────────────────┘
  2px border: #111

Responsiv:
  Mobil:  ~80x80px
  Tablet: ~100x100px
  Desktop: ~120x120px
```

## 📱 Responsiv Design

### Desktop (lg, 1024px+)
```
┌─────────────────────────────────────────────────────────┐
│  🛍️ KATEGORI HEADER                      Visa alla →   │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐           │
│  │ 🔵 │ │ 🔵 │ │ 🔵 │ │ 🔵 │ │ 🔵 │ │ 🔵 │           │
│  │ Kat│ │ Kat│ │ Kat│ │ Kat│ │ Kat│ │ Kat│           │
│  └────┘ └────┘ └────┘ └────┘ └────┘ └────┘           │
│  6 kolumner                                             │
└─────────────────────────────────────────────────────────┘
```

### Tablet (md, 768px+)
```
┌─────────────────────────────────────┐
│  🛍️ KATEGORI HEADER    Visa alla → │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐     │
│  │ 🔵 │ │ 🔵 │ │ 🔵 │ │ 🔵 │     │
│  │ Kat│ │ Kat│ │ Kat│ │ Kat│     │
│  └────┘ └────┘ └────┘ └────┘     │
│  4 kolumner                       │
└─────────────────────────────────────┘
```

### Mobil (sm, 640px+)
```
┌──────────────────────┐
│ 🛍️ KATEGORI    alla →│
│ ┌────┐ ┌────┐       │
│ │ 🔵 │ │ 🔵 │       │
│ │Kat │ │Kat │       │
│ └────┘ └────┘       │
│ 3 kolumner          │
└──────────────────────┘
```

## 🎯 Interaktivitet

### Klickbara Element

1. **Underkategori-cirkel** → `/category/[slug]`
   - Visar alla produkter i underkategorin
   - Smooth navigation

2. **"Visa alla" länk** → Visar alla kategorier i huvudgruppen

3. **Hover-effekter**
   - Border färg ändras: `#eeeeee` → `#111`
   - Bild zoomad: 100% → 115%
   - Skugga ökas
   - Text ändras till #111 (mörkare)

## 🎨 Färgschema

```
Primär: #111111 (Svart)
Sekundär: #e8485a (Rosa/Röd) - Accents
Bakgrund: #ffffff (Vit)
Neutrala: #f6f6f6, #ececec, #666, #999, #ccc
```

## 📐 Typografi

```
Rubrik (Kategorigrupp):
  - Font-size: 18-20px (sm), 20-24px (md+)
  - Font-weight: Bold (600+)
  - Färg: #111
  - Tracking: Uppercase, 1px wider

Underkategori-namn:
  - Font-size: 12-14px (sm), 14-16px (md+)
  - Font-weight: Semibold (600)
  - Färg: #333 → #111 (hover)
  - Rad-height: Tight (1.25)

Deskriptiv text:
  - Font-size: 12-14px
  - Färg: #666 eller #999
```

## 🔗 URL-struktur

```
/kategorier
├─ Visar hierarkiska kategorigrupper
├─ Runda bildcirklar för underkategorier
├─ Klickbar navigation

/category/[slug]
├─ Visar alla produkter i underkategori
├─ Filteralternativ

/menu
├─ Interaktiv meny med utvalda produkter
├─ Nyheter och rea-produkter
├─ Tvåkolumnsöversikt

/products
├─ Alla produkter utan kategoribegränsning
```

## ✨ Visuella Features

### SHEIN Inspiration

✅ **Runda bildcirklar** (perfekt arkitektur)
✅ **Hierarkisk gruppering** (huvudkategorier + underkategorier)
✅ **Emojis för visuell identitet** (👗👔👜 etc)
✅ **Hover-animationer** (zoom + skugga)
✅ **Responsiv design** (3-6 kolumner)
✅ **Tydlig navigering** (en klick till produkter)
✅ **Moderna färger** (svart/vit/rosa accent)
✅ **Smooth transitions** (200ms)

### Unika Features

🎁 **Automatisk gruppering** (baserat på namnmönster)
🎁 **Fallback-emojis** (om ingen bild finns)
🎁 **Produkträknad/categoryBadge** (visa produktantal)
🎁 **Tvåkolumns-layout** på /menu
🎁 **Snabb laddning** (server-rendered)

## 📊 Exempel på Databaskonfiguration

För optimal hierarki, använd denna namnkonvention:

```sql
INSERT INTO categories (name, slug, icon, image) VALUES
  -- Kläder för Kvinnor
  ('Kläder > T-shirts', 'klader-tshirts', '👕', 'img1.jpg'),
  ('Kläder > Jeans', 'klader-jeans', '👖', 'img2.jpg'),
  ('Kläder > Klänningar', 'klader-klanninga', '👗', 'img3.jpg'),
  
  -- Elektronik
  ('Elektronik > Mobiler', 'elektronik-mobiler', '📱', 'img4.jpg'),
  ('Elektronik > Hörlurar', 'elektronik-horlurar', '🎧', 'img5.jpg'),
  
  -- Accessoarer
  ('Accessoarer > Väskor', 'accessoarer-vasor', '👜', 'img6.jpg'),
  ('Accessoarer > Smycken', 'accessoarer-smycken', '💎', 'img7.jpg');
```

## 🚀 Performance

- ⚡ Server-rendered (SSR) - Snabb initial load
- ⚡ Static generation - Cache-friendly
- ⚡ Optimerade bilder - Next.js Image
- ⚡ CSS optimering - Tailwind purge
- ⚡ Minimal JavaScript - Progressive enhancement

## 🔐 Säkerhet

- ✅ Ingen databaskälla exponerad
- ✅ SQL-injektionsschutz (parameterized queries)
- ✅ XSS-protection (React escaping)
- ✅ CSRF-token support
- ✅ Rate limiting ready

---

**Status**: ✅ Produktionsklar
**Browser Support**: Chrome, Firefox, Safari, Edge (modern versions)
**Mobile**: 100% responsiv
**Accessibility**: WCAG AA standard
