export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  icon: string | null;
  is_active: number;
  sort_order: number;
  created_at: string;
}

export interface Product {
  id: string;
  sku?: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_price: number | null;
  stock: number;
  is_active: number;
  is_featured: number;
  category_id: string;
  parent_product_id: string | null;
  color: string | null;
  size: string | null;
  created_at: string;
  updated_at: string;
  images?: ProductImage[];
  category?: Category;
  variants?: Product[];
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

export type OrderStatus = "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "CONFIRMED";
export type PaymentStatus = "UNPAID" | "PAID" | "REFUNDED";
export type PaymentMethod = "card" | "klarna" | "swish" | "paypal";

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal: number;
  shipping: number;
  total: number;
  customer_email: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  shipping_street: string | null;
  shipping_zip: string | null;
  shipping_city: string | null;
  shipping_country: string | null;
  payment_method: PaymentMethod | null;
  tracking_number: string | null;
  carrier: string | null;
  tracking_url: string | null;
  estimated_delivery: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  delivery_status?: string | null;
  stripe_session_id?: string | null;
  payment_intent_id?: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  name: string;
  image: string | null;
  price: number;
  quantity: number;
  total: number;
  product_slug?: string | null;
  color?: string | null;
  size?: string | null;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface OrderTrackingEvent {
  key: string;
  title: string;
  description: string;
  date: string | null;
  location?: string | null;
  done: boolean;
}

export type DeliveryStatus =
  | "ORDER_RECEIVED"
  | "PAYMENT_CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export interface Delivery {
  id: string;
  delivery_number: string;
  order_id: string;
  status: DeliveryStatus;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  estimated_delivery: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryItem {
  id: string;
  delivery_id: string;
  order_item_id: string;
  product_id: string;
  name: string;
  image: string | null;
  price: number;
  quantity: number;
  product_slug: string | null;
  color: string | null;
  size: string | null;
}

export interface DeliveryEvent {
  id: string;
  delivery_id: string;
  status: DeliveryStatus;
  title: string;
  description: string | null;
  location: string | null;
  created_at: string;
}

export interface DeliveryTimelineStep {
  key: DeliveryStatus;
  title: string;
  description: string | null;
  date: string | null;
  location: string | null;
  done: boolean;
  current: boolean;
}

export interface DeliveryWithDetails extends Delivery {
  order: Order;
  items: DeliveryItem[];
  events: DeliveryEvent[];
  timeline: DeliveryTimelineStep[];
}

export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  product?: Product;
}

export interface User {
  id: string;
  name: string | null;
  email: string;
  email_verified: number | null;
  image: string | null;
  password: string | null;
  role: "USER" | "ADMIN";
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  product?: Product;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  verified_purchase: number;
  helpful_count: number;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    name: string | null;
    email: string;
  };
  images?: ReviewImage[];
}

export interface ReviewImage {
  id: string;
  review_id: string;
  url: string;
  created_at: string;
}
