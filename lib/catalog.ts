import type { Product, Store } from "./types";

// Demo data only. Prices are fictional and must not be presented as live quotes.
// Real integrations should implement the adapter interface in lib/adapters.ts.
export const stores: Store[] = [
  { id: "bestbuy", name: "Best Buy", currency: "USD", shippingFee: 7.99, freeShippingThreshold: 35, color: "#0046be" },
  { id: "ebay", name: "eBay", currency: "USD", shippingFee: 9.99, freeShippingThreshold: null, color: "#0064d2" },
  { id: "walmart", name: "Walmart", currency: "USD", shippingFee: 6.99, freeShippingThreshold: 35, color: "#0071ce" },
  { id: "target", name: "Target", currency: "USD", shippingFee: 5.99, freeShippingThreshold: 35, color: "#cc0000" },
  { id: "amazon", name: "Amazon", currency: "USD", shippingFee: 6.99, freeShippingThreshold: 35, color: "#ff9900" },
  { id: "costco", name: "Costco", currency: "USD", shippingFee: 12.99, freeShippingThreshold: 75, color: "#e31837" },
  // Chinese retailers. Demo prices in CNY with domestic-China shipping;
  // cross-border shipping and import taxes are not included yet.
  { id: "jd", name: "京东 JD.com", currency: "CNY", shippingFee: 6, freeShippingThreshold: 99, color: "#e1251b" },
  { id: "tmall", name: "天猫 Tmall", currency: "CNY", shippingFee: 0, freeShippingThreshold: null, color: "#ff0036" },
  { id: "pinduoduo", name: "拼多多 Pinduoduo", currency: "CNY", shippingFee: 0, freeShippingThreshold: null, color: "#e02e24" },
];

const offer = (storeId: Product["offers"][number]["storeId"], price: number) => ({
  storeId, price, condition: "new" as const, inStock: true,
});

export const products: Product[] = [
  { id: "laptop", name: "14-inch Laptop · 16GB / 512GB", brand: "DemoBook", category: "电脑", emoji: "💻", description: "适合学习和编程的轻薄本（演示商品）",
    offers: [offer("bestbuy", 649), offer("ebay", 619), offer("walmart", 629), offer("amazon", 639), offer("costco", 659), offer("jd", 4599), offer("tmall", 4499), offer("pinduoduo", 4299)] },
  { id: "mouse", name: "Wireless Mouse", brand: "LogiDemo", category: "配件", emoji: "🖱️", description: "静音无线鼠标（演示商品）",
    offers: [offer("bestbuy", 29.99), offer("ebay", 24.99), offer("walmart", 27.99), offer("target", 26.99), offer("amazon", 25.99), offer("jd", 129), offer("tmall", 119), offer("pinduoduo", 99)] },
  { id: "keyboard", name: "Mechanical Keyboard", brand: "KeyDemo", category: "配件", emoji: "⌨️", description: "紧凑机械键盘（演示商品）",
    offers: [offer("bestbuy", 69.99), offer("ebay", 59.99), offer("walmart", 64.99), offer("target", 62.99), offer("amazon", 67.99), offer("jd", 399), offer("tmall", 379), offer("pinduoduo", 329)] },
  { id: "headphones", name: "Noise-Cancelling Headphones", brand: "SoundDemo", category: "音频", emoji: "🎧", description: "主动降噪头戴耳机（演示商品）",
    offers: [offer("bestbuy", 299.99), offer("ebay", 269.99), offer("walmart", 289.99), offer("target", 279.99), offer("amazon", 284.99), offer("costco", 274.99), offer("jd", 1899), offer("tmall", 1799), offer("pinduoduo", 1699)] },
  { id: "monitor", name: "27-inch 1440p Monitor", brand: "ViewDemo", category: "电脑", emoji: "🖥️", description: "27 英寸 2K 显示器（演示商品）",
    offers: [offer("bestbuy", 229.99), offer("ebay", 214.99), offer("walmart", 219.99), offer("amazon", 224.99), offer("costco", 209.99), offer("jd", 1299), offer("tmall", 1249), offer("pinduoduo", 1199)] },
  { id: "ssd", name: "1TB Portable SSD", brand: "StoreDemo", category: "存储", emoji: "💾", description: "1TB 移动固态硬盘（演示商品）",
    offers: [offer("bestbuy", 89.99), offer("ebay", 79.99), offer("walmart", 84.99), offer("target", 87.99), offer("amazon", 82.99), offer("costco", 77.99), offer("jd", 549), offer("tmall", 529), offer("pinduoduo", 499)] },
  { id: "backpack", name: "Laptop Backpack", brand: "CarryDemo", category: "生活", emoji: "🎒", description: "可装 15 英寸电脑的双肩包（演示商品）",
    offers: [offer("bestbuy", 54.99), offer("ebay", 44.99), offer("walmart", 49.99), offer("target", 47.99), offer("amazon", 52.99), offer("jd", 299), offer("tmall", 279), offer("pinduoduo", 249)] },
  { id: "calculator", name: "Graphing Calculator", brand: "CalcDemo", category: "学习", emoji: "🧮", description: "图形计算器（演示商品）",
    offers: [offer("bestbuy", 119.99), offer("ebay", 104.99), offer("walmart", 109.99), offer("target", 114.99), offer("amazon", 112.99), offer("jd", 799), offer("tmall", 769), offer("pinduoduo", 729)] },
];
