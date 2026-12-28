import { describe, expect, it } from "vitest";
import { mapEbayCondition, normalizeEbayItem } from "../lib/ebay";

describe("mapEbayCondition", () => {
  it("maps eBay condition labels to SmartBuy conditions", () => {
    expect(mapEbayCondition("New")).toBe("new");
    expect(mapEbayCondition("New with tags")).toBe("new");
    expect(mapEbayCondition("Open box")).toBe("refurbished");
    expect(mapEbayCondition("Certified Refurbished")).toBe("refurbished");
    expect(mapEbayCondition("Used")).toBe("used");
    expect(mapEbayCondition(undefined)).toBe("used");
  });
});

describe("normalizeEbayItem", () => {
  it("adds the cheapest shipping option into the total price", () => {
    const item = normalizeEbayItem({
      itemId: "v1|123|0",
      title: "Wireless Mouse",
      price: { value: "19.99", currency: "USD" },
      condition: "New",
      itemWebUrl: "https://www.ebay.com/itm/123",
      buyingOptions: ["FIXED_PRICE"],
      shippingOptions: [
        { shippingCost: { value: "4.99", currency: "USD" } },
        { shippingCost: { value: "0.00", currency: "USD" } },
      ],
    });
    expect(item?.price).toBe(19.99);
    expect(item?.shippingCost).toBe(0);
    expect(item?.totalPrice).toBe(19.99);
    expect(item?.condition).toBe("new");
  });

  it("keeps shipping unknown instead of pretending it is free", () => {
    const item = normalizeEbayItem({
      itemId: "v1|456|0",
      title: "Mechanical Keyboard",
      price: { value: "49.50", currency: "USD" },
      condition: "Used",
    });
    expect(item?.shippingCost).toBeNull();
    expect(item?.totalPrice).toBe(49.5);
  });

  it("rejects summaries without a usable price", () => {
    expect(
      normalizeEbayItem({ itemId: "v1|789|0", title: "Mystery box" }),
    ).toBeNull();
  });
});
