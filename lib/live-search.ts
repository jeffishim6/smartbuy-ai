/**
 * Unified live search: query every configured store in parallel, convert
 * results to listings, and group same-product listings across stores with
 * lib/matching.ts. This is the layer the UI will call once real API keys
 * exist; until then unconfigured stores are simply skipped, and one store
 * failing never takes the others down with it.
 */

import { ebayConfigured, searchEbay, type EbayItem } from "./ebay";
import { groupListings, type Listing, type MatchedProduct } from "./matching";
import type { StoreId } from "./types";
import { searchWalmart, walmartConfigured, type WalmartItem } from "./walmart";

export interface SourceStatus {
  storeId: StoreId;
  configured: boolean;
  ok: boolean;
  count: number;
  error?: string;
}

export interface LiveSearchResult {
  query: string;
  products: MatchedProduct[];
  sources: SourceStatus[];
}

export function ebayToListing(item: EbayItem): Listing | null {
  if (item.currency !== "USD" || !Number.isFinite(item.totalPrice)) return null;
  return {
    storeId: "ebay",
    title: item.title,
    totalPrice: item.totalPrice,
    condition: item.condition,
    url: item.itemWebUrl,
  };
}

export function walmartToListing(item: WalmartItem): Listing | null {
  const price = item.salePrice;
  if (price === undefined || !Number.isFinite(price) || price <= 0) return null;
  if (item.stock && /out of stock|not available/i.test(item.stock)) return null;
  return {
    storeId: "walmart",
    title: item.name,
    // Walmart affiliate prices don't include shipping; the optimizer adds
    // the store's shipping rule on top, same as demo offers.
    totalPrice: price,
    condition: "new",
    url: item.productUrl,
  };
}

interface Source {
  storeId: StoreId;
  configured: () => boolean;
  fetchListings: (query: string) => Promise<Listing[]>;
}

const defaultSources: Source[] = [
  {
    storeId: "ebay",
    configured: ebayConfigured,
    fetchListings: async (q) =>
      (await searchEbay(q, 20)).items
        .map(ebayToListing)
        .filter((l): l is Listing => l !== null),
  },
  {
    storeId: "walmart",
    configured: walmartConfigured,
    fetchListings: async (q) =>
      (await searchWalmart(q, 20)).items
        .map(walmartToListing)
        .filter((l): l is Listing => l !== null),
  },
];

export async function liveSearch(
  query: string,
  sources: Source[] = defaultSources,
): Promise<LiveSearchResult> {
  const settled = await Promise.all(
    sources.map(async (source): Promise<{ status: SourceStatus; listings: Listing[] }> => {
      if (!source.configured()) {
        return {
          status: { storeId: source.storeId, configured: false, ok: false, count: 0 },
          listings: [],
        };
      }
      try {
        const listings = await source.fetchListings(query);
        return {
          status: {
            storeId: source.storeId,
            configured: true,
            ok: true,
            count: listings.length,
          },
          listings,
        };
      } catch (err) {
        return {
          status: {
            storeId: source.storeId,
            configured: true,
            ok: false,
            count: 0,
            error: err instanceof Error ? err.message : "Unknown error",
          },
          listings: [],
        };
      }
    }),
  );
  return {
    query,
    products: groupListings(settled.flatMap((s) => s.listings)),
    sources: settled.map((s) => s.status),
  };
}
