export type StoreId =
  | "bestbuy" | "ebay" | "walmart" | "target" | "amazon" | "costco"
  | "jd" | "tmall" | "pinduoduo";

export type Currency = "USD" | "CNY";

// Demo exchange rate only; the real version should fetch a live rate.
export const CNY_PER_USD = 7.2;

export const toUSD = (amount: number, currency: Currency) =>
  currency === "CNY" ? amount / CNY_PER_USD : amount;

export interface Store {
  id: StoreId;
  name: string;
  /** Prices, shipping fee and threshold are in this currency. */
  currency: Currency;
  shippingFee: number;
  freeShippingThreshold: number | null;
  color: string;
}

export interface Offer {
  storeId: StoreId;
  /** Price in the store's currency. */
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
