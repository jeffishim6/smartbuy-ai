export type Lang = "zh" | "en";

export const translations = {
  zh: {
    headline: "找到最聪明的购物方式。",
    subheadline:
      "不只比较单件价格。SmartBuy AI 把整张购物清单、运费门槛和税费一起计算，找出真正最低的总成本购买组合。",
    demoBadge: "当前为演示数据，价格不是实时报价",
    products: "商品",
    searchPlaceholder: "搜索商品，例如 laptop、耳机、键盘",
    lowestPrice: "最低标价",
    addToList: "加入购物清单",
    selected: (qty: number) => `已选 ${qty} 件`,
    decrease: "减少数量",
    increase: "增加数量",
    noResults: "没有找到匹配的演示商品，换个关键词试试。",
    bestCombo: "最优购买组合",
    budget: "预算（美元）",
    taxRate: "税率 %",
    emptyCart: "先从左边加入至少一件商品，我来帮你计算最便宜的组合。",
    lowestTotal: "最低总成本（含运费和税）",
    items: "商品",
    shipping: "运费",
    tax: "税",
    singleStore: (amount: string) => `全部在一家店最少 ${amount}`,
    comboSaves: (amount: string) => `，组合购买省 ${amount}`,
    singleStoreBest: "，这次一家店买最划算",
    withinBudget: (amount: string) => `在预算内，还剩 ${amount}`,
    overBudget: (amount: string) => `超出预算 ${amount}`,
    freeShipping: "免费（达到免运费门槛）",
    algorithmNote: (count: number) =>
      `算法检查了 ${count} 种商店组合。真实版本会通过官方或授权 API 接入 Best Buy、eBay 等平台，并显示价格更新时间。`,
  },
  en: {
    headline: "Find the smartest way to shop.",
    subheadline:
      "More than single-item price comparison. SmartBuy AI optimizes your whole shopping list — including shipping thresholds and tax — to find the true lowest total cost.",
    demoBadge: "Demo data — prices are not live quotes",
    products: "Products",
    searchPlaceholder: "Search products, e.g. laptop, headphones, keyboard",
    lowestPrice: "Lowest listed",
    addToList: "Add to shopping list",
    selected: (qty: number) => `${qty} selected`,
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    noResults: "No matching demo products. Try another keyword.",
    bestCombo: "Best purchase combination",
    budget: "Budget (USD)",
    taxRate: "Tax rate %",
    emptyCart: "Add at least one product on the left and I'll calculate the cheapest combination.",
    lowestTotal: "Lowest total (incl. shipping & tax)",
    items: "Items",
    shipping: "Shipping",
    tax: "Tax",
    singleStore: (amount: string) => `Cheapest single store: ${amount}`,
    comboSaves: (amount: string) => ` — splitting saves ${amount}`,
    singleStoreBest: " — one store wins this time",
    withinBudget: (amount: string) => `Within budget, ${amount} left`,
    overBudget: (amount: string) => `${amount} over budget`,
    freeShipping: "Free (threshold reached)",
    algorithmNote: (count: number) =>
      `The optimizer checked ${count} store combinations. The real version will connect to Best Buy, eBay and more through official or authorized APIs, with price update times shown.`,
  },
} as const;

// Localized display text for demo products, keyed by product id.
export const productText: Record<
  string,
  Record<Lang, { name: string; category: string; description: string }>
> = {
  laptop: {
    zh: { name: "14 英寸笔记本电脑 · 16GB / 512GB", category: "电脑", description: "适合学习和编程的轻薄本（演示商品）" },
    en: { name: "14-inch Laptop · 16GB / 512GB", category: "Computers", description: "A light laptop for school and coding (demo product)" },
  },
  mouse: {
    zh: { name: "无线鼠标", category: "配件", description: "静音无线鼠标（演示商品）" },
    en: { name: "Wireless Mouse", category: "Accessories", description: "Quiet wireless mouse (demo product)" },
  },
  keyboard: {
    zh: { name: "机械键盘", category: "配件", description: "紧凑机械键盘（演示商品）" },
    en: { name: "Mechanical Keyboard", category: "Accessories", description: "Compact mechanical keyboard (demo product)" },
  },
  headphones: {
    zh: { name: "主动降噪头戴耳机", category: "音频", description: "主动降噪头戴耳机（演示商品）" },
    en: { name: "Noise-Cancelling Headphones", category: "Audio", description: "Over-ear noise-cancelling headphones (demo product)" },
  },
  monitor: {
    zh: { name: "27 英寸 2K 显示器", category: "电脑", description: "27 英寸 2K 显示器（演示商品）" },
    en: { name: "27-inch 1440p Monitor", category: "Computers", description: "27-inch QHD monitor (demo product)" },
  },
  ssd: {
    zh: { name: "1TB 移动固态硬盘", category: "存储", description: "1TB 移动固态硬盘（演示商品）" },
    en: { name: "1TB Portable SSD", category: "Storage", description: "1TB portable solid-state drive (demo product)" },
  },
  backpack: {
    zh: { name: "电脑双肩包", category: "生活", description: "可装 15 英寸电脑的双肩包（演示商品）" },
    en: { name: "Laptop Backpack", category: "Lifestyle", description: "Backpack that fits a 15-inch laptop (demo product)" },
  },
  calculator: {
    zh: { name: "图形计算器", category: "学习", description: "图形计算器（演示商品）" },
    en: { name: "Graphing Calculator", category: "School", description: "Graphing calculator (demo product)" },
  },
};
