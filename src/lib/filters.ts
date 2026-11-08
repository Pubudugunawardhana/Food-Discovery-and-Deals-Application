import type { DailyCollection, FeedFilters, Offer } from "./types";
import { DEAL_TYPE_LABELS, PRICE_BUCKETS } from "./i18n";

const norm = (s: string) => s.toLowerCase().normalize("NFKC");

/** Natural-language aliases so "1+1", "buy one get one" or "combank" all work. */
const ALIASES: Record<string, string[]> = {
  bogo: ["bogo", "1+1", "buy 1 get 1", "buy one get one", "b1g1", "free"],
  bucket: ["bucket", "බකට්", "family", "feast"],
  commercial: ["combank", "commercial", "කොමර්ෂල්"],
  hnb: ["hnb", "hatton"],
  "ntb-amex": ["amex", "ntb", "american express"],
};

function haystack(o: Offer): string {
  return norm(
    [
      o.title_en,
      o.title_si,
      o.description_en,
      o.description_si,
      o.promo_code,
      o.brand.name_en,
      o.brand.name_si,
      o.brand.slug,
      DEAL_TYPE_LABELS[o.deal_type].en,
      DEAL_TYPE_LABELS[o.deal_type].si,
      o.deal_type,
      ...o.banks.flatMap((b) => [b.name_en, b.name_si, b.short_name, b.slug]),
      ...Object.entries(ALIASES)
        .filter(([key]) => key === o.deal_type || o.banks.some((b) => b.slug === key))
        .flatMap(([, words]) => words),
    ]
      .filter(Boolean)
      .join(" "),
  );
}

export function offerMatches(o: Offer, f: FeedFilters): boolean {
  if (f.brands.length && !f.brands.includes(o.brand.slug)) return false;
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
  return Boolean(f.query.trim() || f.brands.length || f.dealTypes.length || f.banks.length || f.price !== "all");
}

/** Keep only collections that have ≥1 matching offer; offers inside are narrowed too. */
export function filterCollections(collections: DailyCollection[], f: FeedFilters): DailyCollection[] {
  if (!isFiltering(f)) return collections;
  return collections
    .map((c) => ({ ...c, offers: c.offers.filter((o) => offerMatches(o, f)) }))
    .filter((c) => c.offers.length > 0);
}
