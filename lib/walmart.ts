import crypto from "node:crypto";

/**
 * Walmart Affiliate Marketing API client (server-side only).
 *
 * Auth: every request is signed with RSA-SHA256 over
 * "{consumerId}\n{timestampMs}\n{keyVersion}\n" using the private key whose
 * public half was uploaded to walmart.io. Signature TTL is 180 seconds.
 *
 * Configure via environment variables (never commit real values):
 *   WALMART_CONSUMER_ID   Stage or Prod Consumer ID from walmart.io
 *   WALMART_PRIVATE_KEY   PEM private key (use \n escapes in env files)
 *   WALMART_KEY_VERSION   defaults to "1"
 *   WALMART_API_BASE      defaults to the stage host; set to
 *                         https://developer.api.walmart.com/api-proxy/service/affil/product/v2
 *                         once the Prod Consumer ID is issued.
 */

const DEFAULT_BASE =
  "https://developer.api.stg.walmart.com/api-proxy/service/affil/product/v2";

export interface WalmartItem {
  itemId: number;
  name: string;
  salePrice?: number;
  msrp?: number;
  productUrl?: string;
  addToCartUrl?: string;
  thumbnailImage?: string;
  brandName?: string;
  stock?: string;
  customerRating?: string;
  numReviews?: number;
}

export interface WalmartSearchResult {
  query: string;
  totalResults: number;
  items: WalmartItem[];
}

export function walmartConfigured(): boolean {
  return Boolean(process.env.WALMART_CONSUMER_ID && process.env.WALMART_PRIVATE_KEY);
}

export function signWalmartRequest(
  consumerId: string,
  timestampMs: string,
  keyVersion: string,
  privateKeyPem: string,
): string {
  const stringToSign = `${consumerId}\n${timestampMs}\n${keyVersion}\n`;
  return crypto
    .sign("sha256", Buffer.from(stringToSign), privateKeyPem)
    .toString("base64");
}

function authHeaders(): Record<string, string> {
  const consumerId = process.env.WALMART_CONSUMER_ID;
  const privateKey = process.env.WALMART_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const keyVersion = process.env.WALMART_KEY_VERSION ?? "1";
  if (!consumerId || !privateKey) {
    throw new Error("Walmart API is not configured (missing env vars).");
  }
  const timestamp = Date.now().toString();
  return {
    "WM_CONSUMER.ID": consumerId,
    "WM_CONSUMER.INTIMESTAMP": timestamp,
    "WM_SEC.KEY_VERSION": keyVersion,
    "WM_SEC.AUTH_SIGNATURE": signWalmartRequest(
      consumerId,
      timestamp,
      keyVersion,
      privateKey,
    ),
    Accept: "application/json",
  };
}

async function walmartGet<T>(path: string): Promise<T> {
  const base = process.env.WALMART_API_BASE ?? DEFAULT_BASE;
  const res = await fetch(`${base}${path}`, { headers: authHeaders() });
  if (!res.ok) {
    throw new Error(`Walmart API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

export async function searchWalmart(
  query: string,
  numItems = 10,
): Promise<WalmartSearchResult> {
  const params = new URLSearchParams({
    query,
    numItems: String(Math.min(Math.max(numItems, 1), 25)),
    responseGroup: "full",
  });
  const data = await walmartGet<{
    query: string;
    totalResults: number;
    items?: WalmartItem[];
  }>(`/search?${params}`);
  return {
    query: data.query,
    totalResults: data.totalResults,
    items: data.items ?? [],
  };
}

export async function getWalmartItem(itemId: string): Promise<WalmartItem> {
  return walmartGet<WalmartItem>(`/items/${encodeURIComponent(itemId)}`);
}
