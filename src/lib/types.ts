export type Size = string;

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  /** Optional image path, e.g. /products/jacket.jpg (put files in /public/products) */
  image?: string;
  /** Tailwind-free colour used for the placeholder swatch when there is no image */
  tone: string;
  active: boolean;
}

export interface Settings {
  brandName: string;
  collectionName: string;
  tagline: string;
  preordersOpen: boolean;
  /** ISO date string, optional */
  closesAt?: string;
  sizes: Size[];
  currency: string;
  bank: {
    bankName: string;
    accountName: string;
    accountNumber: string;
  };
  whatsapp: string;
  instagram: string;
  deliveryNote: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  size: Size;
  qty: number;
  price: number;
}

export type PaymentStatus = "awaiting" | "paid" | "cancelled";

export interface Order {
  code: string;
  name: string;
  phone: string;
  email?: string;
  city: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  total: number;
  status: PaymentStatus;
  source: "web" | "manual";
  createdAt: string;
}

export interface StoreData {
  settings: Settings;
  products: Product[];
  orders: Order[];
}

export type PublicStore = Omit<StoreData, "orders">;

export interface PublicOrder {
  code: string;
  name: string;
  items: OrderItem[];
  total: number;
  status: PaymentStatus;
  createdAt: string;
}
