/**
 * Cross-store product matching.
 *
 * When real listings arrive from eBay, Walmart, etc., the same product shows
 * up with different titles per store ("Sony WH-1000XM5 Wireless Headphones"
 * vs "Sony WH1000XM5 Noise Cancelling Headphones - Black"). Before the
 * optimizer can compare offers, listings must be grouped into products.
 *
 * Approach (no ML needed at this scale):
 *  1. Normalize titles into token sets (units merged, marketing words dropped).
 *  2. Hard vetoes: accessory vs. product, conflicting storage capacity,
 *     conflicting model numbers, conflicting variant words (Pro vs. Pro Max).
 *  3. Otherwise score token overlap (Jaccard + containment), with a bonus
 *     when model numbers agree.
 *  4. Greedily cluster listings against each group's representative, keeping
 *     only the cheapest offer per store, and never mixing conditions
 *     (a used listing must not pose as the cheapest "new" price).
 */

import type { StoreId } from "./types";

export interface Listing {
  storeId: StoreId;
  title: string;
  /** True total in USD (item price + known shipping). */
  totalPrice: number;
  condition: "new" | "refurbished" | "used";
  url?: string;
}

export interface MatchedProduct {
  title: string;
  condition: Listing["condition"];
  /** Cheapest offer per store, sorted by total price. */
  offers: Listing[];
  cheapestTotal: number;
}

const STOPWORDS = new Set([
  "new", "sealed", "free", "shipping", "fast", "best", "sale", "deal",
  "authentic", "genuine", "official", "brand", "latest", "model", "for",
  "with", "and", "the", "a", "an", "of", "to", "in", "on", "by",
]);

/** Words that mean "this is an accessory for the product, not the product". */
const ACCESSORY_WORDS = new Set([
  "case", "cover", "strap", "sleeve", "pouch", "sticker", "skin", "manual",
  "replacement", "mount", "stand", "holder", "protector", "shell", "bag",
]);

/** Variant words that distinguish sibling products (iPhone 15 Pro vs. Pro Max). */
const VARIANT_WORDS = new Set([
  "pro", "max", "ultra", "plus", "mini", "lite", "se", "fe", "air",
]);

const CAPACITY_RE = /^\d+(?:\.\d+)?(?:tb|gb|mb)$/;
const YEAR_RE = /^(?:19|20)\d{2}$/;

export function normalizeTitle(title: string): string[] {
  const cleaned = title
    .toLowerCase()
    .replace(/(\d)\s*["”]/g, "$1in")
    // Join hyphenated model numbers: wh-1000xm5 -> wh1000xm5
    .replace(/([a-z0-9])[-_/]([a-z0-9])/g, "$1$2")
    .replace(/[^a-z0-9.\s]/g, " ")
    // Merge number + unit: 1 tb -> 1tb, 27 inch -> 27in
    .replace(/\b(\d+(?:\.\d+)?)\s*(tb|gb|mb|inch|in|oz|ml)\b/g, (_, n, u) =>
      `${n}${u === "inch" ? "in" : u}`,
    );
  return cleaned
    .split(/\s+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length > 0 && !STOPWORDS.has(t));
}

interface TitleFeatures {
  tokens: Set<string>;
  models: Set<string>;
  capacities: Set<string>;
  variants: Set<string>;
  isAccessory: boolean;
}

function features(title: string): TitleFeatures {
  const tokens = new Set(normalizeTitle(title));
  const models = new Set<string>();
  const capacities = new Set<string>();
  const variants = new Set<string>();
  let isAccessory = false;
  for (const token of tokens) {
    if (CAPACITY_RE.test(token)) capacities.add(token);
    else if (
      /\d/.test(token) &&
      /[a-z]/.test(token) &&
      token.length >= 3 &&
      !YEAR_RE.test(token)
    ) {
      models.add(token);
    }
    if (VARIANT_WORDS.has(token)) variants.add(token);
    if (ACCESSORY_WORDS.has(token)) isAccessory = true;
  }
  // "box only" / "for parts" listings are not the product either.
  const lower = title.toLowerCase();
  if (lower.includes("box only") || lower.includes("for parts")) {
    isAccessory = true;
  }
  return { tokens, models, capacities, variants, isAccessory };
}

const disjoint = (a: Set<string>, b: Set<string>) =>
  a.size > 0 && b.size > 0 && ![...a].some((x) => b.has(x));

const sameSet = (a: Set<string>, b: Set<string>) =>
  a.size === b.size && [...a].every((x) => b.has(x));

/** 0..1 confidence that two listing titles describe the same product. */
export function matchScore(titleA: string, titleB: string): number {
  const a = features(titleA);
  const b = features(titleB);

  // Hard vetoes: these pairs are different things no matter the overlap.
  if (a.isAccessory !== b.isAccessory) return 0;
  if (disjoint(a.capacities, b.capacities)) return 0;
  if (disjoint(a.models, b.models)) return 0;
  if (!sameSet(a.variants, b.variants)) return 0;
  if (a.tokens.size === 0 || b.tokens.size === 0) return 0;

  const intersection = [...a.tokens].filter((t) => b.tokens.has(t)).length;
  const jaccard = intersection / (a.tokens.size + b.tokens.size - intersection);
  const containment = intersection / Math.min(a.tokens.size, b.tokens.size);
  let score = 0.45 * jaccard + 0.55 * containment;
  if (a.models.size > 0 && !disjoint(a.models, b.models)) score += 0.15;
  if (a.capacities.size > 0 && !disjoint(a.capacities, b.capacities)) {
    score += 0.05;
  }
  return Math.min(1, score);
}

export const MATCH_THRESHOLD = 0.62;

export function isSameProduct(titleA: string, titleB: string): boolean {
  return matchScore(titleA, titleB) >= MATCH_THRESHOLD;
}

/**
 * Group listings from different stores into matched products.
 * Only the cheapest offer per store survives in each group, so the result
 * can feed the basket optimizer directly.
 */
export function groupListings(
  listings: Listing[],
  options: { allowMixedCondition?: boolean } = {},
): MatchedProduct[] {
  const sorted = [...listings].sort((x, y) => x.totalPrice - y.totalPrice);
  const groups: { representative: Listing; members: Listing[] }[] = [];

  for (const listing of sorted) {
    let bestGroup: (typeof groups)[number] | null = null;
    let bestScore = MATCH_THRESHOLD;
    for (const group of groups) {
      if (
        !options.allowMixedCondition &&
        group.representative.condition !== listing.condition
      ) {
        continue;
      }
      const score = matchScore(group.representative.title, listing.title);
      if (score >= bestScore) {
        bestScore = score;
        bestGroup = group;
      }
    }
    if (bestGroup) bestGroup.members.push(listing);
    else groups.push({ representative: listing, members: [listing] });
  }

  return groups
    .map((group) => {
      const cheapestPerStore = new Map<StoreId, Listing>();
      for (const member of group.members) {
        const existing = cheapestPerStore.get(member.storeId);
        if (!existing || member.totalPrice < existing.totalPrice) {
          cheapestPerStore.set(member.storeId, member);
        }
      }
      const offers = [...cheapestPerStore.values()].sort(
        (x, y) => x.totalPrice - y.totalPrice,
      );
      return {
        title: group.representative.title,
        condition: group.representative.condition,
        offers,
        cheapestTotal: offers[0].totalPrice,
      };
    })
    .sort((x, y) => x.cheapestTotal - y.cheapestTotal);
}
