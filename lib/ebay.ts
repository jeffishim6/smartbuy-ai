/**
 * eBay Browse API client (server-side only).
 *
 * Auth: OAuth 2.0 client-credentials grant. The application access token
 * (scope https://api.ebay.com/oauth/api_scope, ~2h lifetime) is cached in
 * module memory and only re-minted after it expires.
 *
 * Configure via environment variables (never commit real values):
 *   EBAY_CLIENT_ID      App ID from the keyset at developer.ebay.com/my/keys
 *   EBAY_CLIENT_SECRET  Cert ID from the same keyset
 *   EBAY_API_BASE       defaults to production https://api.ebay.com;
 *                       use https://api.sandbox.ebay.com with sandbox keys
 *   EBAY_MARKETPLACE_ID defaults to EBAY_US
 *
 * Note: production use of the Buy APIs is intended for approved eBay
 * partners and may require an Application Growth Check. Sandbox works with
 * any developer keyset, so test there first while production access is
 * pending. Developer-account approval alone does not grant production
 * Browse access.
 */

const DEFAULT_BASE = "https://api.ebay.com";
const SCOPE = "https://api.ebay.com/oauth/api_scope";

export interface EbayItem {
  itemId: string;
  title: string;
  /** Item price in `currency` (USD for EBAY_US). */
  price: number;
  currency: string;
  condition: "new" | "refurbished" | "used";
  conditionLabel?: string;
  /** Cheapest listed shipping cost, or null when eBay doesn't state one. */
  shippingCost: number | null;
  /** price + shippingCost when shipping is known, otherwise just price. */
  totalPrice: number;
  imageUrl?: string;
  itemWebUrl?: string;
  sellerUsername?: string;
  buyingOptions: string[];
}

export interface EbaySearchResult {
  query: string;
  total: number;
  items: EbayItem[];
}

interface EbayMoney {
  value?: string;
  currency?: string;
}

interface EbayItemSummary {
  itemId?: string;
  title?: string;
  price?: EbayMoney;
  condition?: string;
  image?: { imageUrl?: string };
  thumbnailImages?: { imageUrl?: string }[];
  itemWebUrl?: string;
  seller?: { username?: string };
  buyingOptions?: string[];
  shippingOptions?: { shippingCost?: EbayMoney }[];
}

export function ebayConfigured(): boolean {
  return Boolean(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET);
}

export function mapEbayCondition(
  label: string | undefined,
): EbayItem["condition"] {
  const text = (label ?? "").toLowerCase();
  if (text.includes("refurbished") || text.includes("open box")) {
    return "refurbished";
  }
  if (text === "new" || text.startsWith("new ")) return "new";
  return "used";
}

/** Normalize one Browse API item_summary into SmartBuy's offer shape. */
export function normalizeEbayItem(raw: EbayItemSummary): EbayItem | null {
  const price = Number(raw.price?.value);
  if (!raw.itemId || !raw.title || !Number.isFinite(price)) return null;
  const shippingCosts = (raw.shippingOptions ?? [])
    .map((option) => Number(option.shippingCost?.value))
    .filter((value) => Number.isFinite(value));
  const shippingCost = shippingCosts.length ? Math.min(...shippingCosts) : null;
  return {
    itemId: raw.itemId,
    title: raw.title,
    price,
    currency: raw.price?.currency ?? "USD",
    condition: mapEbayCondition(raw.condition),
    conditionLabel: raw.condition,
    shippingCost,
    totalPrice: price + (shippingCost ?? 0),
    imageUrl: raw.image?.imageUrl ?? raw.thumbnailImages?.[0]?.imageUrl,
    itemWebUrl: raw.itemWebUrl,
    sellerUsername: raw.seller?.username,
    buyingOptions: raw.buyingOptions ?? [],
  };
}

let cachedToken: { value: string; expiresAtMs: number } | null = null;

async function getAppToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAtMs > Date.now() + 60_000) {
    return cachedToken.value;
  }
  const clientId = process.env.EBAY_CLIENT_ID;
  const clientSecret = process.env.EBAY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("eBay API is not configured (missing env vars).");
  }
  const base = process.env.EBAY_API_BASE ?? DEFAULT_BASE;
  const res = await fetch(`${base}/identity/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope: SCOPE,
    }),
  });
  if (!res.ok) {
    throw new Error(`eBay auth ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  cachedToken = {
    value: data.access_token,
    expiresAtMs: Date.now() + (data.expires_in ?? 7200) * 1000,
  };
  return cachedToken.value;
}

export async function searchEbay(
  query: string,
  limit = 10,
): Promise<EbaySearchResult> {
  const base = process.env.EBAY_API_BASE ?? DEFAULT_BASE;
  const params = new URLSearchParams({
    q: query.slice(0, 100),
    limit: String(Math.min(Math.max(limit, 1), 50)),
    // Fixed-price listings only: auction prices aren't comparable totals.
    filter: "buyingOptions:{FIXED_PRICE}",
    sort: "price",
  });
  const res = await fetch(`${base}/buy/browse/v1/item_summary/search?${params}`, {
    headers: {
      Authorization: `Bearer ${await getAppToken()}`,
      "X-EBAY-C-MARKETPLACE-ID": process.env.EBAY_MARKETPLACE_ID ?? "EBAY_US",
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(`eBay API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    total?: number;
    itemSummaries?: EbayItemSummary[];
  };
  const items = (data.itemSummaries ?? [])
    .map(normalizeEbayItem)
    .filter((item): item is EbayItem => item !== null)
    .sort((a, b) => a.totalPrice - b.totalPrice);
  return { query, total: data.total ?? items.length, items };
}
