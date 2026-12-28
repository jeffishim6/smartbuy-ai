import { toUSD, type CartItem, type Currency, type Product, type Store, type StoreId } from "./types";

export interface StorePlan {
  storeId: StoreId;
  storeName: string;
  currency: Currency;
  items: { productId: string; productName: string; quantity: number; unitPrice: number; originalUnitPrice: number; lineTotal: number }[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
}

export interface OptimizationResult {
  plans: StorePlan[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  bestSingleStoreTotal: number | null;
  savingsVsSingleStore: number;
  combinationsChecked: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Shopping Basket Optimization.
 *
 * Exhaustively assigns every cart line to one store offer and returns the
 * assignment with the lowest true total (items + shipping + tax).
 * Shipping depends on each store's subtotal, so picking the cheapest unit
 * price item-by-item is not always optimal.
 *
 * Complexity: O(offersPerItem ^ cartLines). Fine for an MVP cart; later
 * versions can prune with branch-and-bound or dynamic programming.
 */
export function optimizeBasket(
  cart: CartItem[],
  products: Product[],
  stores: Store[],
  taxRate = 0.0875,
): OptimizationResult | null {
  const lines = cart
    .map((item) => ({ item, product: products.find((p) => p.id === item.productId) }))
    .filter((x): x is { item: CartItem; product: Product } => Boolean(x.product) && x.item.quantity > 0);
  if (lines.length === 0) return null;

  const storeById = new Map(stores.map((s) => [s.id, s]));
  let best: OptimizationResult | null = null;
  let combinationsChecked = 0;

  const evaluate = (assignment: number[]): OptimizationResult => {
    const byStore = new Map<StoreId, StorePlan>();
    lines.forEach(({ item, product }, i) => {
      const offer = product.offers[assignment[i]];
      const store = storeById.get(offer.storeId)!;
      if (!byStore.has(store.id)) {
        byStore.set(store.id, { storeId: store.id, storeName: store.name, currency: store.currency, items: [], subtotal: 0, shipping: 0, tax: 0, total: 0 });
      }
      const plan = byStore.get(store.id)!;
      const unitPriceUSD = toUSD(offer.price, store.currency);
      const lineTotal = round2(unitPriceUSD * item.quantity);
      plan.items.push({ productId: product.id, productName: product.name, quantity: item.quantity, unitPrice: round2(unitPriceUSD), originalUnitPrice: offer.price, lineTotal });
      plan.subtotal = round2(plan.subtotal + lineTotal);
    });

    let subtotal = 0, shipping = 0, tax = 0;
    for (const plan of byStore.values()) {
      const store = storeById.get(plan.storeId)!;
      const subtotalOriginal = plan.items.reduce((sum, i) => sum + i.originalUnitPrice * i.quantity, 0);
      const shippingOriginal = store.freeShippingThreshold !== null && subtotalOriginal >= store.freeShippingThreshold ? 0 : store.shippingFee;
      plan.shipping = round2(toUSD(shippingOriginal, store.currency));
      // Chinese retail prices are tax-inclusive; US sales tax applies to USD stores.
      plan.tax = store.currency === "USD" ? round2(plan.subtotal * taxRate) : 0;
      plan.total = round2(plan.subtotal + plan.shipping + plan.tax);
      subtotal += plan.subtotal; shipping += plan.shipping; tax += plan.tax;
    }
    return {
      plans: [...byStore.values()].sort((a, b) => b.total - a.total),
      subtotal: round2(subtotal), shipping: round2(shipping), tax: round2(tax),
      total: round2(subtotal + shipping + tax),
      bestSingleStoreTotal: null, savingsVsSingleStore: 0, combinationsChecked,
    };
  };

  const walk = (index: number, assignment: number[]) => {
    if (index === lines.length) {
      combinationsChecked += 1;
      const result = evaluate(assignment);
      if (!best || result.total < best.total) best = result;
      return;
    }
    lines[index].product.offers.forEach((offer, offerIndex) => {
      if (offer.inStock) walk(index + 1, [...assignment, offerIndex]);
    });
  };
  walk(0, []);
  if (!best) return null;

  // Baseline: cheapest way to buy everything from a single store.
  let bestSingle: number | null = null;
  for (const store of stores) {
    const assignment: number[] = [];
    let possible = true;
    for (const { product } of lines) {
      const idx = product.offers.findIndex((o) => o.storeId === store.id && o.inStock);
      if (idx === -1) { possible = false; break; }
      assignment.push(idx);
    }
    if (possible) {
      const total = evaluate(assignment).total;
      if (bestSingle === null || total < bestSingle) bestSingle = total;
    }
  }

  const result = best as OptimizationResult;
  result.bestSingleStoreTotal = bestSingle;
  result.savingsVsSingleStore = bestSingle === null ? 0 : round2(Math.max(0, bestSingle - result.total));
  result.combinationsChecked = combinationsChecked;
  return result;
}
