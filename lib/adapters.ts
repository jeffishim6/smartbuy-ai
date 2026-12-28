import type { Product } from "./types";

/**
 * Every retailer integration implements this interface, so adding a store
 * never requires rewriting search, matching, or the optimizer.
 * Only use official APIs or other authorized data sources, and follow each
 * platform's developer terms. Never present demo data as live prices.
 */
export interface StoreAdapter {
  storeId: string;
  searchProducts(query: string): Promise<Product[]>;
}

// Planned order (subject to approval and free-tier terms):
// 1. Best Buy Developer API  2. eBay Browse API
// 3. Amazon Creators API     4. Walmart affiliate/developer programs
// Target and Costco: no public product API found yet; revisit later.
