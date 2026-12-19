# Implementeringsdetaljer: SHEIN-liknande produktsida

## Komponentstruktur

### 1. Huvudkomponent: `ProductPage.tsx`
```tsx
// Huvudcontainer som sammanfogar alla underkomponenter
<ProductPage>
  <ProductHeader />           // Breadcrumb & delning
  <ProductGallery />          // Bildsektion med galleri
  <ProductInfo />            // Produktinformation
  <ProductVariants />        // Färger & storlekar
  <AddToCartSection />       // Köpsektion
  <ProductDetails />         // Beskrivning & specifikationer
  <CustomerReviews />        // Recensioner & betyg
  <RelatedProducts />        // Rekommendationer
  <ShippingCalculator />     // Frakt & leverans
</ProductPage>
```

## 2. Bildgalleri Komponent (`ProductGallery.tsx`)

### Funktioner:
- **Huvudbild**: Fullskärms-förhandsvisning med zoom
- **Thumbnail strip**: Horizontell scrollbar med små bilder
- **Bildbyte**: Klick på thumbnail ändrar huvudbild
- **Zoom**: Klick-zoom eller hover-zoom
- **Video**: Spelare för produktvideo

### Implementation:
```tsx
// Props interface
interface ProductGalleryProps {
  images: Array<{
    id: string;
    url: string;
    alt: string;
    isVideo?: boolean;
    videoUrl?: string;
  }>;
  colors?: Array<{
    id: string;
    name: string;
    hex: string;
    images: string[]; // Bilder specifika för denna färg
  }>;
  selectedColor?: string;
  onColorChange?: (colorId: string) => void;
}

// Key features:
1. Lazy loading av bilder
2. Bildpreloading vid hover
3. Touch gestures för mobil (swipe)
4. Fullscreen mode
5. Bilddownloader (för kunder)
```

### Design:
- **Desktop**: Bild till vänster (60%), info till höger (40%)
- **Mobile**: Bild överst (100%), info under
- **Thumbnails**: 80x80px med border vid aktiv
- **Zoom**: 200% zoom med draggable viewport

## 3. Produktvarianter Komponent (`ProductVariants.tsx`)

### Färgväljare:
```tsx
interface ColorVariant {
  id: string;
  name: string;
  hex: string;
  image: string; // Thumbnail för färgen
  available: boolean;
  priceAdjustment?: number; // Extra kostnad för denna färg
}

// Visning: Färgchips i grid (4 per rad)
// Hover: Visa förhandsvisning av produkt i den färgen
// Klick: Ändra alla bilder till den färgens bilder
```

### Storleksväljare:
```tsx
interface SizeVariant {
  id: string;
  name: string; // "S", "M", "L", "XL"
  euSize?: string; // "36", "38", "40"
  usSize?: string;
  ukSize?: string;
  available: boolean;
  lowStock?: boolean; // true om < 5 st
  priceAdjustment?: number; // Extra kostnad för denna storlek
}

// Visning: Knappar med text och lagerstatus
// Design: 
// - Tillgänglig: Svart border, svart text
// - Lågt lager: Orange border, orange text + "Lågt lager"
// - Slutsåld: Grå border, grå text + "Slutsåld"
```

### Mönster/Material väljare (om tillämpligt):
```tsx
interface PatternVariant {
  id: string;
  name: string; // "Stripes", "Floral", "Plain"
  image: string; // Förhandsvisning
  available: boolean;
}
```

## 4. Köpsektion Komponent (`AddToCartSection.tsx`)

### Funktioner:
```tsx
interface AddToCartSectionProps {
  productId: string;
  price: number;
  comparePrice?: number;
  stock: number;
  variants: {
    color?: string;
    size?: string;
    pattern?: string;
  };
  onQuantityChange: (quantity: number) => void;
  onAddToCart: () => Promise<void>;
  onBuyNow: () => Promise<void>;
  onAddToWishlist: () => Promise<void>;
}

// UI Element:
1. Quantity selector (+/- knappar eller dropdown)
2. Primary button: "Lägg i varukorg" (#E8485A bakgrund)
3. Secondary button: "Köp nu" (Svart outline)
4. Wishlist button: Hjärta-ikon (toggle)
5. Share buttons: Social media ikoner
6. Stock indicator: Visual med färgkod
```

### Interaktioner:
- **Quantity change**: Uppdatera totalpris i realtid
- **Add to cart**: Success animation + cart counter update
- **Buy now**: Redirect till checkout
- **Wishlist**: Toggle state, synkronisera med backend
- **Share**: Öppna native share dialog eller social links

## 5. Produktinformation Komponent (`ProductInfo.tsx`)

### Sektioner:
```tsx
1. Product Title & SKU
2. Price Display (with discount calculation)
3. Rating & Review Summary
4. Key Features (bullet points)
5. Material & Care Instructions
6. Size & Fit Guide
7. Shipping & Returns
8. Trust Badges (secure payment, free returns, etc.)
```

### Material & Skötsel:
```tsx
// Ikon-baserad display
const careInstructions = [
  { icon: 'wash', text: 'Maskintvätt 30°C' },
  { icon: 'bleach', text: 'Ej blekmedel' },
  { icon: 'tumble', text: 'Torktumla låg värme' },
  { icon: 'iron', text: 'Stryk på låg värme' },
  { icon: 'dryclean', text: 'Ej kemtvätt' },
];
```

### Storleksguide:
```tsx
// Interaktiv tabell
const sizeGuide = {
  measurements: ['Bröst', 'Midja', 'Höfter', 'Längd'],
  sizes: {
    'XS': [80, 60, 88, 160],
    'S': [84, 64, 92, 162],
    'M': [88, 68, 96, 164],
    'L': [92, 72, 100, 166],
    'XL': [96, 76, 104, 168],
  }
};

// Plus: "How to measure" bildguide
```

## 6. Kundrecensioner Komponent (`CustomerReviews.tsx`)

### Funktioner:
```tsx
interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number; // 1-5
  title: string;
  content: string;
  images?: string[]; // Kunduppladdade bilder
  sizePurchased?: string;
  colorPurchased?: string;
  helpfulCount: number;
  verifiedPurchase: boolean;
  createdAt: Date;
}

// Komponenter:
1. Overall Rating Summary (med fördelning)
2. Review List med filtrering/sortering
3. Review Form för att skriva recension
4. Photo Gallery av kundbilder
5. "Helpful" voting system
```

### Filtrering & Sortering:
- **Sortera efter**: Nyaste, Högst betyg, Lägst betyg, Mest hjälpsamma
- **Filtrera efter**: Storlek, Färg, Betyg (1-5 stjärnor)
- **Visa endast**: Verifierade köp, Med bilder

## 7. Relaterade produkter (`RelatedProducts.tsx`)

### Typer av rekommendationer:
```tsx
1. "Frequently Bought Together" (bundle)
2. "You May Also Like" (samma kategori)
3. "Similar Style" (samma stil/mönster)
4. "Recently Viewed" (local storage)
5. "Trending Now" (populära produkter)
```

### Implementation:
```tsx
// API endpoint: /api/products/{id}/related
// Algoritmer:
// - Same category (weight: 40%)
// - Same price range (weight: 25%)
// - Same tags/keywords (weight: 20%)
// - Purchase history correlation (weight: 15%)
```

### UI: Product carousel med:
- Bild, namn, pris, rating
- "Quick add to cart" på hover
- Arrows för navigation
- Autoplay (optional)

## 8. Fraktkalkylator (`ShippingCalculator.tsx`)

### Funktioner:
```tsx
interface ShippingOption {
  id: string;
  name: string;
  price: number;
  estimatedDays: string; // "2-4 arbetsdagar"
  carrier: string; // "PostNord", "DHL", "Budbee"
  features: string[]; // ["Spårning", "Hämta i butik", "Kvällsleverans"]
}

// Flow:
1. Användare anger postnummer
2. Visa tillgängliga fraktalternativ
3. Visa uppskattat leveransdatum
4. Visa eventuella extra avgifter (tull, moms)
```

### Integrationer:
- **Postnummer API**: Validera och hämta ort
- **Carrier API**: Beräkna pris och leveranstid
- **Tax calculation**: Beräkna moms vid internationell frakt

## State Management

### Global State (Redux/Zustand):
```tsx
interface ProductState {
  selectedProduct: Product;
  selectedColor: string | null;
  selectedSize: string | null;
  selectedPattern: string | null;
  quantity: number;
  gallery: {
    currentImageIndex: number;
    isZoomed: boolean;
    zoomPosition: { x: number; y: number };
  };
  reviews: {
    sortBy: 'newest' | 'highest' | 'lowest' | 'helpful';
    filterByRating: number | null;
    filterBySize: string | null;
    filterByColor: string | null;
  };
}
```

### Local State (React Hooks):
```tsx
// För varje komponent:
const [selectedImage, setSelectedImage] = useState(0);
const [isZoomActive, setIsZoomActive] = useState(false);
const [quantity, setQuantity] = useState(1);
const [isAddingToCart, setIsAddingToCart] = useState(false);
const [shippingZip, setShippingZip] = useState('');
const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
```

## API Endpoints

### 1. Produktdata
```tsx
GET /api/products/[slug]
Response: {
  ...product,
  variants: {
    colors: ColorVariant[],
    sizes: SizeVariant[],
    patterns: PatternVariant[]
  },
  images: ProductImage[],
  reviews: ReviewSummary,
  relatedProducts: ProductPreview[]
}
```

### 2. Bildgalleri
```tsx
GET /api/products/[slug]/images
GET /api/products/[slug]/images/[colorId]  // Bilder för specifik färg
```

### 3. Recensioner
```tsx
GET /api/products/[slug]/reviews
POST /api/products/[slug]/reviews
PUT /api/reviews/[id]/helpful  // Markera som hjälpsam
```

### 4. Fraktberäkning
```tsx
POST /api/shipping/calculate
Body: { productId, zipCode, quantity }
Response: ShippingOption[]
```

### 5. Relaterade produkter
```tsx
GET /api/products/[slug]/related
Query params: ?limit=8&type=similar
```

## Databas Schema

### Tabeller:
```sql
-- Produkter
CREATE TABLE products (
  id UUID PRIMARY KEY,
  slug VARCHAR(255) UNIQUE,
  name VARCHAR(255),
  description TEXT,
  price DECIMAL(10,2),
  compare_price DECIMAL(10,2),
  stock INTEGER,
  -- ... andra fält
);

-- Produktvarianter
CREATE TABLE product_variants (
  id UUID PRIMARY KEY,
  product_id UUID REFERENCES products(id),
  type VARCHAR(50), -- 'color', 'size', 'pattern'
  name VARCHAR(100),
  value VARCHAR(100), -- HEX färg, storlek text
  image_url TEXT, -- Variant-specifik bild
  available BOOLEAN,
  low_stock BOOLEAN,
  price_adjustment DECIMAL(10,2)
);

-- Produktbilder
CREATE TABLE product_images (
  id UUID PRIMARY KEY,
  product_id UUID REFERENCES products(id),
  variant_id UUID REFERENCES product_variants(id), -- NULL för grundbilder
  url TEXT,
  alt_text VARCHAR(255),
  sort_order INTEGER,
  is_video BOOLEAN,
  video_url TEXT
);

-- Recensioner
CREATE TABLE reviews (
  id UUID PRIMARY KEY,
  product_id UUID REFERENCES products(id),
  user_id UUID REFERENCES users(id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  content TEXT,
  helpful_count INTEGER DEFAULT 0,
  verified_purchase BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Recensionsbilder
CREATE TABLE review_images (
  id UUID PRIMARY KEY,
  review_id UUID REFERENCES reviews(id),
  url TEXT,
  sort_order INTEGER
);
```

## Performance Optimering

### 1. Bildoptimering:
```tsx
// Next.js Image komponent med:
<Image
  src={imageUrl}
  alt={altText}
  width={600}
  height={600}
  sizes="(max-width: 768px) 100vw, 600px"
  quality={85}
  priority={index === 0} // Ladda första bilden direkt
  loading={index > 0 ? "lazy" : "eager"}
/>
```

### 2. Code Splitting:
```tsx
// Dynamisk import av tunga komponenter
const ProductGallery = dynamic(() => import('@/components/product/ProductGallery'), {
  loading: () => <SkeletonGallery />
});

const CustomerReviews = dynamic(() => import('@/components/product/CustomerReviews'), {
  ssr: false // Client-side only
});
```

### 3. Caching Strategi:
```tsx
// API routes med caching headers
export async function GET(request: Request) {
  const response = await fetchProductData();
  
  return new Response(JSON.stringify(response), {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
    }
  });
}
```

### 4. Bundle Size:
- **Tree shaking**: Endast importera nödvändiga komponenter
- **Lazy loading**: Ladda recensioner och relaterade produkter efter scroll
- **Image format**: Använd WebP med fallback till JPEG
- **Font subsetting**: Endast nödvändiga tecken

## Testing Plan

### 1. Unit Tests:
```tsx
// Testa varje komponent i isolering
test('ProductGallery changes image on thumbnail click', () => {});
test('AddToCartSection updates quantity correctly', () => {});
test('ProductVariants shows correct availability', () => {});
```

### 2. Integration Tests:
```tsx
// Testa hela flöden
test('User can select color, size, add to cart and checkout', async () => {});
test('Reviews are filtered and sorted correctly', () => {});
test('Shipping calculator shows correct options for zip code', () => {});
```

### 3. E2E Tests (Cypress):
```tsx
// Real user scenarios
describe('Product page user journey', () => {
  it('should display product information', () => {});
  it('should add product to cart', () => {});
  it('should submit a review', () => {});
  it('should calculate shipping', () => {});
});
```

### 4. Performance Tests:
```tsx
// Lighthouse / Web Vitals
- First Contentful Paint < 1.5s
- Largest Contentful Paint < 2.5s  
- Cumulative Layout Shift < 0.1
- Time to Interactive < 3.5s
```

## Deployment Checklist

### Pre-deployment:
- [ ] Alla tester passerar
- [ ] Lighthouse score > 90
- [ ] Cross-browser testing klar
- [ ] Mobile responsive testing klar
- [ ] API endpoints dokumenterade
- [ ] Error boundaries implementerade
- [ ] Analytics tracking på plats
- [ ] A/B test setup redo

### Post-deployment:
- [ ] Monitor Core Web Vitals
- [ ] Track conversion metrics
- [ ] Error logging aktivt
- [ ] Performance monitoring
- [ ] User feedback collection
- [ ] Backup & recovery testad

## Rollback Plan

### Om något går fel:
1. **Immediate rollback** till föregående version
2. **Database backup** restore om nödvändigt
3. **Error analysis** för att identifiera rotorsak
4. **Hotfix development** baserat på findings
5. **Staged rollout** för nästa version

---

*Dokument skapat: 2026-12-06*
*Senast uppdaterat: 2026-12-06*
*Version: 2.0*
*Status: Komplett teknisk specifikation - Redo för development*
*Författare: Kiro AI + Utvecklingsteam*

## Appendix A: SHEIN-specifika designdetaljer

### Mobile Sticky Buy Bar
```tsx
// Visar köpknapp i nederkant på mobil vid scroll
<StickyMobileBar 
  visible={scrollY > 400}
  position="bottom"
  className="fixed bottom-0 left-0 right-0 bg-white shadow-lg p-4"
>
  <div className="flex items-center justify-between">
    <div>
      <p className="text-xs text-gray-500">Pris</p>
      <p className="text-xl font-bold text-red-500">{price} kr</p>
    </div>
    <Button size="lg" className="bg-red-500 hover:bg-red-600">
      Lägg i varukorg
    </Button>
  </div>
</StickyMobileBar>
```

### Social Proof Widgets
```tsx
// Real-time viewing counter
<div className="flex items-center gap-2 text-sm text-gray-600">
  <Eye className="w-4 h-4 animate-pulse" />
  <span>{liveViewers} personer tittar på detta nu</span>
</div>

// Recent purchases
<div className="bg-green-50 border border-green-200 p-3 rounded-lg">
  <ShoppingBag className="w-5 h-5 text-green-600" />
  <span>{recentPurchases} personer köpte detta de senaste 24h</span>
</div>

// Low stock urgency
{stock < 10 && (
  <div className="bg-orange-50 border border-orange-300 p-3 rounded-lg">
    <AlertCircle className="w-5 h-5 text-orange-600" />
    <span>Skynda! Endast {stock} kvar i lager</span>
  </div>
)}
```

### Flash Sale Timer
```tsx
interface FlashSaleProps {
  endTime: Date;
  discount: number;
}

const FlashSaleTimer: React.FC<FlashSaleProps> = ({ endTime, discount }) => {
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft(endTime));
  
  return (
    <div className="bg-gradient-to-r from-red-500 to-pink-500 text-white p-4 rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide">Flash Sale</p>
          <p className="text-2xl font-bold">-{discount}%</p>
        </div>
        <div className="text-right">
          <p className="text-xs">Erbjudandet slutar om</p>
          <div className="flex gap-2 text-xl font-mono font-bold">
            <span>{timeLeft.hours}h</span>
            <span>{timeLeft.minutes}m</span>
            <span>{timeLeft.seconds}s</span>
          </div>
        </div>
      </div>
    </div>
  );
};
```

### Quick View Modal (för relaterade produkter)
```tsx
// Hover på relaterad produkt öppnar snabb-preview
<QuickViewModal productId={product.id}>
  <div className="grid grid-cols-2 gap-4">
    <ProductImage src={product.mainImage} />
    <div>
      <h3>{product.name}</h3>
      <PriceDisplay price={product.price} comparePrice={product.comparePrice} />
      <SizeSelector sizes={product.sizes} />
      <Button onClick={handleQuickAdd}>Snabbköp</Button>
    </div>
  </div>
</QuickViewModal>
```

## Appendix B: Advanced Animation Patterns

### Add to Cart Animation
```tsx
const handleAddToCart = async () => {
  // 1. Trigger product image "fly to cart" animation
  const productElement = document.getElementById('main-product-image');
  const cartElement = document.getElementById('cart-icon');
  
  const productRect = productElement.getBoundingClientRect();
  const cartRect = cartElement.getBoundingClientRect();
  
  // Create flying clone
  const clone = productElement.cloneNode(true);
  clone.style.position = 'fixed';
  clone.style.top = `${productRect.top}px`;
  clone.style.left = `${productRect.left}px`;
  clone.style.width = `${productRect.width}px`;
  clone.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
  document.body.appendChild(clone);
  
  // Animate to cart
  requestAnimationFrame(() => {
    clone.style.top = `${cartRect.top}px`;
    clone.style.left = `${cartRect.left}px`;
    clone.style.width = '20px';
    clone.style.opacity = '0';
  });
  
  // 2. Shake cart icon
  cartElement.classList.add('animate-bounce');
  
  // 3. Update cart count with spring animation
  setTimeout(() => {
    setCartCount(prev => prev + 1);
    clone.remove();
    cartElement.classList.remove('animate-bounce');
  }, 600);
  
  // 4. Show success toast
  toast.success('Produkt tillagd i varukorgen!', {
    action: {
      label: 'Visa varukorg',
      onClick: () => router.push('/cart')
    }
  });
};
```

### Image Zoom on Hover (Desktop)
```tsx
const ImageZoom: React.FC<{ src: string }> = ({ src }) => {
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPosition({ x, y });
  };
  
  return (
    <div 
      className="relative overflow-hidden cursor-zoom-in"
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <img src={src} alt="Product" className="w-full" />
      
      {isHovering && (
        <div 
          className="absolute inset-0 bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: `url(${src})`,
            backgroundSize: '200%',
            backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
            transition: 'background-position 0.1s'
          }}
        />
      )}
    </div>
  );
};
```

## Appendix C: Webhook Integrations

### Real-time Stock Updates
```tsx
// Server-Sent Events för live lagerstatus
useEffect(() => {
  const eventSource = new EventSource(`/api/products/${productId}/stock-stream`);
  
  eventSource.onmessage = (event) => {
    const { stock, lowStock } = JSON.parse(event.data);
    setStock(stock);
    setIsLowStock(lowStock);
    
    if (lowStock && stock < 5) {
      toast.warning(`Endast ${stock} kvar i lager!`);
    }
  };
  
  return () => eventSource.close();
}, [productId]);
```

### Push Notifications för Price Drops
```tsx
// Låt användare prenumerera på prisändringar
const subscribeToProductAlerts = async (productId: string) => {
  if ('Notification' in window && 'serviceWorker' in navigator) {
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      });
      
      await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          subscription,
          alerts: ['price_drop', 'back_in_stock']
        })
      });
    }
  }
};
```

---

*Dokument skapat: 2026-12-06*
*Senast uppdaterat: 2026-12-06*
*Version: 2.0*
*Status: Komplett teknisk specifikation - Redo för development*
*Författare: Kiro AI + Utvecklingsteam*