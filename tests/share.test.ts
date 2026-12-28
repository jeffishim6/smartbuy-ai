import { describe, expect, it } from "vitest";
import { decodeSharedList, encodeSharedList } from "../lib/share";

describe("shared list links", () => {
  it("round-trips cart, budget and tax rate", () => {
    const list = {
      cart: [
        { productId: "laptop", quantity: 1 },
        { productId: "mouse", quantity: 2 },
      ],
      budget: 1200,
      taxRate: 8.75,
    };
    expect(decodeSharedList(encodeSharedList(list))).toEqual(list);
  });

  it("rejects garbage input", () => {
    expect(decodeSharedList("not-a-list!!!")).toBeNull();
    expect(decodeSharedList("")).toBeNull();
  });
});
