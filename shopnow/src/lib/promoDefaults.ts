export interface PromoMessage {
  id: string;
  text: string;
  badge: string | null;
  href: string | null;
  bg_color: string;
  text_color: string;
  sort_order: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface PromoMessageInput {
  text: string;
  badge?: string | null;
  href?: string | null;
  bg_color?: string;
  text_color?: string;
  sort_order?: number;
  is_active?: boolean | number;
}

export const DEFAULT_PROMO_MESSAGES: PromoMessage[] = [
  {
    id: "default-free-shipping",
    text: "Fri frakt vid köp över 390 kr · 30 dagars öppet köp",
    badge: "FRI FRAKT",
    href: "/shipping",
    bg_color: "#111111",
    text_color: "#ffffff",
    sort_order: 1,
    is_active: 1,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "default-flash-sale",
    text: "Upp till 50% rabatt på utvalda favoriter – Shoppa innan de tar slut!",
    badge: "KAMPANJ",
    href: "/products?sale=true",
    bg_color: "#fa6338",
    text_color: "#ffffff",
    sort_order: 2,
    is_active: 1,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "default-new-arrivals",
    text: "Nya trender varje vecka · Snabb leverans i hela Sverige",
    badge: "NYHETER",
    href: "/products?sort=new",
    bg_color: "#222222",
    text_color: "#ffffff",
    sort_order: 3,
    is_active: 1,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
];
