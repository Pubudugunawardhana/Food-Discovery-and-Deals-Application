import type { CardFilter, FeedFilters, MyCard, Offer } from "./types";
import { DEAL_TYPE_LABELS, PRICE_BUCKETS } from "./i18n";
import { diningCategory } from "./diningCategories";

const norm = (s: string) => s.toLowerCase().normalize("NFKC");

/** Natural-language aliases so "1+1", "buy one get one" or "combank" all work. */
const ALIASES: Record<string, string[]> = {
  bogo: ["bogo", "1+1", "buy 1 get 1", "buy one get one", "b1g1", "free"],
  bucket: ["bucket", "බකට්", "family", "feast", "chicken"],
  percentage_off: ["discount", "off", "වට්ටම්"],
  card_offer: ["card", "bank", "කාඩ්"],
  commercial: ["combank", "commercial", "කොමර්ෂල්"],
  hnb: ["hnb", "hatton"],
  boc: ["boc", "bank of ceylon", "ලංකා බැංකුව"],
  peoples: ["peoples", "people's", "මහජන"],
  seylan: ["seylan", "සෙලාන්"],
  ntb: ["ntb", "nations trust", "amex", "american express"],
  ndb: ["ndb"],
};

function haystack(o: Offer): string {
  return norm(
    [
      o.title_en,
      o.title_si,
      o.description_en,
      o.description_si,
      o.promo_code,
      o.merchant_name,
      o.brand?.name_en,
      o.brand?.name_si,
      o.brand?.slug,
      o.source,
      DEAL_TYPE_LABELS[o.deal_type].en,
      DEAL_TYPE_LABELS[o.deal_type].si,
      ...o.banks.flatMap((b) => [b.name_en, b.name_si, b.short_name, b.slug]),
      ...Object.entries(ALIASES)
        .filter(([key]) => key === o.deal_type || o.banks.some((b) => b.slug === key))
        .flatMap(([, words]) => words),
    ]
      .filter(Boolean)
      .join(" "),
  );
}

/** Does the offer work with this kind of card? (Offers without a bank never do.) */
export function cardMatches(o: Pick<Offer, "banks">, card: CardFilter, bank?: string | null): boolean {
  const banks = bank ? o.banks.filter((b) => b.slug === bank) : o.banks;
  if (card === "all") return bank ? banks.length > 0 : true;
  return banks.some((b) => b.card_type === card || b.card_type === "credit_debit");
}

/** Can the visitor use this offer with one of their own cards? */
export function usableWith(o: Pick<Offer, "banks">, cards: MyCard[]): boolean {
  if (!cards.length) return false;
  return o.banks.some((b) => cards.some((c) => c.bank === b.slug && (b.card_type === c.card || b.card_type === "credit_debit")));
}

/**
 * The category tile an offer belongs to: a supermarket aisle for store items, a kind of
 * place for restaurant deals and bank dining offers, "other" for anything uncategorised.
 * Bank card offers at a supermarket have none; they are under the card chips instead.
 */
export function categoryOf(o: Pick<Offer, "item_category" | "merchant_name" | "title_en" | "brand" | "banks">): string | null {
  if (o.item_category) return o.item_category;
  return diningCategory(o) ?? (o.banks.length ? null : "other");
}

export function offerMatches(o: Offer, f: FeedFilters, cards: MyCard[] = []): boolean {
  // "My cards" only filters once the visitor has cards (signed out it has none).
  if (f.mine && cards.length && !usableWith(o, cards)) return false;
  if (f.card !== "all" && !cardMatches(o, f.card)) return false;
  if (f.category && categoryOf(o) !== f.category) return false;
  if (f.brands.length && !(o.brand && f.brands.includes(o.brand.slug))) return false;
  if (f.dealTypes.length && !f.dealTypes.includes(o.deal_type)) return false;
  if (f.banks.length && !o.banks.some((b) => f.banks.includes(b.slug))) return false;
  if (f.price !== "all") {
    const bucket = PRICE_BUCKETS.find((p) => p.id === f.price)!;
    if (o.offer_price == null || o.offer_price < bucket.min || o.offer_price > bucket.max) return false;
  }
  const q = norm(f.query.trim());
  if (q) {
    const text = haystack(o);
    if (!q.split(/\s+/).every((term) => text.includes(term))) return false;
  }
  return true;
}

export function isFiltering(f: FeedFilters) {
  return Boolean(f.query.trim() || f.brands.length || f.dealTypes.length || f.banks.length || f.price !== "all" || f.card !== "all" || f.mine || !!f.category);
}

export type SortKey = "newest" | "discount" | "price";

export function sortOffers(offers: Offer[], key: SortKey): Offer[] {
  const list = [...offers];
  if (key === "discount") list.sort((a, b) => (b.discount_percent ?? (b.deal_type === "bogo" ? 50 : 0)) - (a.discount_percent ?? (a.deal_type === "bogo" ? 50 : 0)));
  else if (key === "price") list.sort((a, b) => (a.offer_price ?? Infinity) - (b.offer_price ?? Infinity));
  else list.sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) || b.first_seen_at.localeCompare(a.first_seen_at));
  return list;
}

/** A crowd-pleasing pick for the hero: pinned first, then restaurant deals with a price or big saving. */
export function featuredOffers(offers: Offer[], n = 5): Offer[] {
  const score = (o: Offer) =>
    (o.is_pinned ? 1000 : 0) +
    (o.source_kind === "brand" ? 100 : 0) +
    (o.brand ? 50 : 0) +
    (o.image_url ? 30 : 0) +
    (o.deal_type === "bogo" ? 40 : 0) +
    (o.discount_percent ?? 0);
  return [...offers].sort((a, b) => score(b) - score(a)).slice(0, n);
}

/** How "popular" a deal is: pinned, then saves and shares, then the size of the saving. */
export function popularityScore(o: Offer): number {
  return (
    (o.is_pinned ? 1000 : 0) +
    o.save_count * 5 +
    o.share_count * 3 +
    (o.discount_percent ?? (o.deal_type === "bogo" || o.deal_type === "free_item" ? 50 : 0)) +
    (o.image_url ? 10 : 0) +
    (o.banks.length > 1 ? 5 : 0)
  );
}

/** Top `n` deals by popularity (stable for ties). */
export function popularOffers(offers: Offer[], n: number): Offer[] {
  return [...offers].sort((a, b) => popularityScore(b) - popularityScore(a)).slice(0, n);
}

/**
 * The most popular bank card offers for the home page: pinned, most saved and shared,
 * biggest discount. Spread out so one bank or one restaurant can't fill the whole row.
 */
export function popularBankOffers(offers: Offer[], n = 12, perBank = 3): Offer[] {
  const score = popularityScore;
  const byBank = new Map<string, number>();
  const places = new Set<string>();
  const out: Offer[] = [];
  for (const o of [...offers].sort((a, b) => score(b) - score(a))) {
    const bank = o.banks[0]?.slug ?? "";
    // "The Blue Water Hotel & Spa - Seven Seas" and "Blue Water Hotel and Spa" are one place.
    const place = (o.merchant_name ?? o.title_en)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/^\s*the\s+/, "")
      .trim()
      .split(" ")
      .slice(0, 2)
      .join(" ");
    if ((byBank.get(bank) ?? 0) >= perBank || places.has(place)) continue;
    out.push(o);
    byBank.set(bank, (byBank.get(bank) ?? 0) + 1);
    places.add(place);
    if (out.length === n) return out;
  }
  // Not enough variety: top up with the next best.
  for (const o of [...offers].sort((a, b) => score(b) - score(a))) {
    if (out.length === n) break;
    if (!out.includes(o)) out.push(o);
  }
  return out;
}
