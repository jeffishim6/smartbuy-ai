import { describe, expect, it } from "vitest";
import {
  groupListings,
  isSameProduct,
  matchScore,
  normalizeTitle,
  type Listing,
} from "../lib/matching";

describe("normalizeTitle", () => {
  it("joins hyphenated model numbers and merges units", () => {
    expect(normalizeTitle("Sony WH-1000XM5 Headphones")).toContain("wh1000xm5");
    expect(normalizeTitle("Samsung 1 TB Portable SSD")).toContain("1tb");
    expect(normalizeTitle('27" 1440p Monitor')).toContain("27in");
  });

  it("drops marketing stopwords", () => {
    expect(normalizeTitle("New Sealed Free Shipping Mouse")).toEqual(["mouse"]);
  });
});

describe("isSameProduct", () => {
  it("matches the same product titled differently per store", () => {
    expect(
      isSameProduct(
        "Sony WH-1000XM5 Wireless Noise Cancelling Headphones - Black",
        "Sony WH1000XM5 Wireless Headphones",
      ),
    ).toBe(true);
    expect(
      isSameProduct(
        "Logitech MX Master 3S Wireless Mouse Graphite",
        "Logitech MX Master 3S Mouse",
      ),
    ).toBe(true);
  });

  it("rejects sibling models", () => {
    expect(
      isSameProduct("Sony WH-1000XM5 Headphones", "Sony WH-1000XM4 Headphones"),
    ).toBe(false);
    expect(
      isSameProduct("Apple iPhone 15 Pro 128GB", "Apple iPhone 15 Pro Max 128GB"),
    ).toBe(false);
  });

  it("rejects accessories posing as the product", () => {
    expect(
      isSameProduct(
        "Sony WH-1000XM5 Headphones",
        "Hard Case Cover for Sony WH-1000XM5 Headphones",
      ),
    ).toBe(false);
  });

  it("rejects conflicting capacities", () => {
    expect(
      isSameProduct("Samsung T7 Portable SSD 1TB", "Samsung T7 Portable SSD 2TB"),
    ).toBe(false);
    expect(matchScore("Samsung T7 Portable SSD 1TB", "Samsung T7 SSD 1 TB")).toBeGreaterThan(0.62);
  });

  it("rejects different products from the same brand", () => {
    expect(
      isSameProduct("Logitech Wireless Mouse", "Logitech Wireless Keyboard"),
    ).toBe(false);
  });
});

describe("groupListings", () => {
  const listings: Listing[] = [
    { storeId: "ebay", title: "Sony WH-1000XM5 Wireless Headphones", totalPrice: 279.99, condition: "new" },
    { storeId: "walmart", title: "Sony WH1000XM5 Noise Cancelling Headphones Black", totalPrice: 299.0, condition: "new" },
    { storeId: "ebay", title: "Sony WH-1000XM5 Headphones", totalPrice: 289.0, condition: "new" },
    { storeId: "ebay", title: "Sony WH-1000XM5 Headphones", totalPrice: 189.0, condition: "used" },
    { storeId: "walmart", title: "Logitech MX Master 3S Wireless Mouse", totalPrice: 89.99, condition: "new" },
  ];

  it("groups cross-store offers and keeps the cheapest per store", () => {
    const groups = groupListings(listings);
    const sonyNew = groups.find(
      (g) => g.title.includes("WH") && g.condition === "new",
    );
    expect(sonyNew?.offers.map((o) => o.storeId)).toEqual(["ebay", "walmart"]);
    expect(sonyNew?.cheapestTotal).toBe(279.99);
  });

  it("never mixes used listings into the new-price group", () => {
    const groups = groupListings(listings);
    const sonyUsed = groups.find((g) => g.condition === "used");
    expect(sonyUsed?.offers).toHaveLength(1);
    expect(sonyUsed?.cheapestTotal).toBe(189.0);
  });

  it("sorts groups by cheapest total", () => {
    const groups = groupListings(listings);
    expect(groups[0].title).toContain("Logitech");
  });
});
