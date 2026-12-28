export type StoreId = "bestbuy" | "ebay" | "walmart" | "target" | "amazon" | "costco";

export interface Store {
  id: StoreId;
  name: string;
  shippingFee: number;
  freeShippingThreshold: number | null;
  color: string;
}

export interface Offer {
  storeId: StoreId;
  price: number;
  condition: "new" | "refurbished" | "used";
  inStock: boolean;
  url?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  emoji: string;
  description: string;
  offers: Offer[];
}

export interface CartItem {
  productId: string;
  quantity: number;
}
