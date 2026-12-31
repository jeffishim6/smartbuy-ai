import { describe, expect, it } from "vitest";
import { ebayToListing, liveSearch, walmartToListing } from "../lib/live-search";
import type { Listing } from "../lib/matching";

const listing = (storeId: Listing["storeId"], title: string, totalPrice: number): Listing => ({
  storeId,
  title,
  totalPrice,
  condition: "new",
});

describe("listing conversion", () => {
  it("converts eBay items and drops non-USD ones", () => {
    const base = {
      itemId: "1",
      title: "Sony WH-1000XM5",
      price: 280,
      condition: "new" as const,
      shippingCost: 10,
      totalPrice: 290,
      buyingOptions: ["FIXED_PRICE"],
    };
    expect(ebayToListing({ ...base, currency: "USD" })?.totalPrice).toBe(290);
    expect(ebayToListing({ ...base, currency: "EUR" })).toBeNull();
  });

  it("converts Walmart items and drops priceless / out-of-stock ones", () => {
    expect(
      walmartToListing({ itemId: 1, name: "Sony WH1000XM5", salePrice: 299 })?.totalPrice,
    ).toBe(299);
    expect(walmartToListing({ itemId: 2, name: "No price" })).toBeNull();
    expect(
      walmartToListing({ itemId: 3, name: "Gone", salePrice: 10, stock: "Out of stock" }),
    ).toBeNull();
  });
});

describe("liveSearch", () => {
  it("groups the same product across stores, cheapest first", async () => {
    const result = await liveSearch("headphones", [
      {
        storeId: "ebay",
        configured: () => true,
        fetchListings: async () => [listing("ebay", "Sony WH-1000XM5 Wireless Headphones", 279)],
      },
      {
        storeId: "walmart",
        configured: () => true,
        fetchListings: async () => [
          listing("walmart", "Sony WH1000XM5 Noise Cancelling Headphones Black", 299),
        ],
      },
    ]);
    expect(result.products).toHaveLength(1);
    expect(result.products[0].offers.map((o) => o.storeId)).toEqual(["ebay", "walmart"]);
    expect(result.sources.every((s) => s.ok)).toBe(true);
  });

  it("skips unconfigured stores and survives one store failing", async () => {
    const result = await liveSearch("mouse", [
      { storeId: "ebay", configured: () => false, fetchListings: async () => [] },
      {
        storeId: "walmart",
        configured: () => true,
        fetchListings: async () => {
          throw new Error("Walmart API 500");
        },
      },
    ]);
    expect(result.products).toEqual([]);
    expect(result.sources[0]).toMatchObject({ configured: false, ok: false });
    expect(result.sources[1]).toMatchObject({ configured: true, ok: false });
    expect(result.sources[1].error).toContain("500");
  });
});
