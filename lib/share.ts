import type { CartItem } from "./types";

export interface SharedList {
  cart: CartItem[];
  budget: number;
  taxRate: number;
}

/** Encode a shopping list into a compact URL-safe string for ?list= links. */
export function encodeSharedList(list: SharedList): string {
  const json = JSON.stringify({
    c: list.cart.map((i) => [i.productId, i.quantity]),
    b: list.budget,
    t: list.taxRate,
  });
  const base64 = btoa(unescape(encodeURIComponent(json)));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSharedList(encoded: string): SharedList | null {
  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(base64)));
    const data = JSON.parse(json) as { c?: unknown; b?: unknown; t?: unknown };
    if (!Array.isArray(data.c)) return null;
    const cart: CartItem[] = [];
    for (const entry of data.c) {
      if (
        Array.isArray(entry) &&
        typeof entry[0] === "string" &&
        typeof entry[1] === "number" &&
        entry[1] > 0
      ) {
        cart.push({ productId: entry[0], quantity: Math.min(Math.floor(entry[1]), 99) });
      }
    }
    if (cart.length === 0) return null;
    return {
      cart,
      budget: typeof data.b === "number" ? data.b : 900,
      taxRate: typeof data.t === "number" ? data.t : 8.75,
    };
  } catch {
    return null;
  }
}
