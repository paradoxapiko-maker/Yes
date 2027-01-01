import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Product } from "@/types";
import type { CouponTierPercent } from "@/lib/coupons";

export interface CartProduct {
  id: string;
  product_id: string;
  name: string;
  price: number;
  image: string | null;
  quantity: number;
  stock: number;
  color?: string | null;
  size?: string | null;
}

export interface AppliedCoupon {
  code: string;
  discountPercent: CouponTierPercent;
  maxDeductionSek: number;
  deductedSek: number;
  expiresAt?: string;
  campaignLabel?: string;
  categoryLabel?: string | null;
  minOrderSek?: number;
  offerUrl?: string | null;
}

interface CartStore {
  items: CartProduct[];
  appliedCoupon: AppliedCoupon | null;
  addItem: (product: Product, quantity?: number, selectedColor?: string | null, selectedSize?: string | null) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  setAppliedCoupon: (coupon: AppliedCoupon | null) => void;
  clearAppliedCoupon: () => void;
  clearCart: () => void;
  total: () => number;
  itemCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      appliedCoupon: null,

      addItem: (product: Product, quantity = 1, selectedColor?: string | null, selectedSize?: string | null) => {
        console.log("[CartStore] addItem called:", { 
          productId: product.id, 
          productName: product.name,
          quantity, 
          selectedColor, 
          selectedSize,
          hasImages: !!(product.images && product.images.length > 0)
        });
        
        set((state) => {
          console.log("[CartStore] Current items count:", state.items.length);
          
          // Normalisera färg och storlek (undefined vs null)
          const normalizedColor = selectedColor === undefined ? null : selectedColor;
          const normalizedSize = selectedSize === undefined ? null : selectedSize;

          // Kontrollera om samma produkt med samma färg och storlek redan finns
          const existing = state.items.find(
            (item) => 
              item.product_id === product.id &&
              (item.color ?? null) === normalizedColor &&
              (item.size ?? null) === normalizedSize
          );

          console.log("[CartStore] Existing item:", existing ? "found" : "not found");

          // Hitta rätt lagernivå
          let stockToUse = product.stock;
          if (product.variants && product.variants.length > 0 && (normalizedColor || normalizedSize)) {
            const matchingVariant = product.variants.find(
              v => (!normalizedColor || (v.color ?? "").toLowerCase() === normalizedColor.toLowerCase()) &&
                   (!normalizedSize || v.size === normalizedSize)
            );
            if (matchingVariant) {
              stockToUse = matchingVariant.stock;
              console.log("[CartStore] Using variant stock:", stockToUse);
            }
          }

          if (existing) {
            const newItems = state.items.map((item) =>
              item.id === existing.id
                ? {
                    ...item,
                    quantity: Math.min(
                      item.quantity + quantity,
                      stockToUse
                    ),
                  }
                : item
            );
            console.log("[CartStore] Updated existing item, new count:", newItems.length);
            return { items: newItems };
          }

          const image =
            product.images && product.images.length > 0
              ? product.images[0].url
              : null;
          
          console.log("[CartStore] Product image:", image);
          
          // Generera ett unikt ID
          const itemId = typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          
          const newItem = {
            id: itemId,
            product_id: product.id,
            name: product.name,
            price: product.price,
            image,
            quantity: Math.min(quantity, stockToUse),
            stock: stockToUse,
            color: normalizedColor,
            size: normalizedSize,
          };
          
          const newItems = [...state.items, newItem];
          console.log("[CartStore] Added new item, new count:", newItems.length, "new item:", newItem);
          
          return { items: newItems };
        });
        
        console.log("[CartStore] After set, items count:", get().items.length);
      },

      removeItem: (itemId: string) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== itemId),
        }));
      },

      updateQuantity: (itemId: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(itemId);
          return;
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId
              ? { ...item, quantity: Math.min(quantity, item.stock) }
              : item
          ),
        }));
      },

      setAppliedCoupon: (coupon: AppliedCoupon | null) =>
        set({ appliedCoupon: coupon }),

      clearAppliedCoupon: () => set({ appliedCoupon: null }),

      clearCart: () => set({ items: [], appliedCoupon: null }),

      total: () => {
        return get().items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );
      },

      itemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },
    }),
    {
      name: "shopnow-cart",
      storage: createJSONStorage(() => localStorage),
      skipHydration: false,
    }
  )
);
