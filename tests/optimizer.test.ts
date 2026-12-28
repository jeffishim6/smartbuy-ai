import { describe, expect, it } from "vitest";
import { products, stores } from "../lib/catalog";
import { optimizeBasket } from "../lib/optimizer";

describe("optimizeBasket", () => {
  it("returns null for an empty cart", () => {
    expect(optimizeBasket([], products, stores)).toBeNull();
  });

  it("finds a total no higher than the best single store", () => {
    const result = optimizeBasket(
      [{ productId: "laptop", quantity: 1 }, { productId: "mouse", quantity: 1 }, { productId: "keyboard", quantity: 1 }],
      products, stores,
    );
    expect(result).not.toBeNull();
    expect(result!.bestSingleStoreTotal).not.toBeNull();
    expect(result!.total).toBeLessThanOrEqual(result!.bestSingleStoreTotal!);
    expect(result!.combinationsChecked).toBeGreaterThan(1);
  });

  it("accounts for quantities, shipping and tax", () => {
    const result = optimizeBasket([{ productId: "mouse", quantity: 2 }], products, stores, 0.1);
    expect(result!.subtotal).toBeGreaterThan(0);
    expect(result!.total).toBeCloseTo(result!.subtotal + result!.shipping + result!.tax, 2);
  });

  it("converts CNY offers from Chinese stores to USD", () => {
    const result = optimizeBasket([{ productId: "mouse", quantity: 1 }], products, stores, 0);
    expect(result).not.toBeNull();
    // Cheapest mouse is Pinduoduo ¥99 ≈ $13.75 with free shipping.
    expect(result!.plans[0].storeId).toBe("pinduoduo");
    expect(result!.total).toBeCloseTo(99 / 7.2, 2);
    expect(result!.tax).toBe(0);
  });
});
