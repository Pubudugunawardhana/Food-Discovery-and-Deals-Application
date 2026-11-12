import type { Adapter, ScrapedOffer } from "../lib/types";
import { brandSlugFor, isStoreSlug, detectDealType, isoEndOfDay, parsePercent } from "../lib/parse";
import { fetchText } from "../lib/http";

const API = "https://venus.hnb.lk/api/get_all_web_card_promos?limit=2000&page=1";
const IMAGE_BASE = "https://assets.hnb.lk/atdi/";

interface HnbPromo {
  id: number;
  title: string;
  thumb: string | null;
  merchant: string;
  cardType: string | null;
  to: string | null;
}

const FOOD =
  /(restaurant|dining|dine[- ]?in|caf[eé]|bistro|grill|buffet|pizza|burger|kfc|domino|bakery|bake house|kitchen|eats|foody|food delivery|takeaway|lunch|dinner|brunch|dessert|ice cream|biryani|kottu)/i;
const NOT_FOOD = /(super ?market|super ?centre|food city|keells|arpico|spar\b|glomark|laughs|sathosa|jewel|pharmacy|hospital|installment|instalment)/i;
/** Must be a real discount, not just a payment plan. */
const IS_DEAL = /(\d+\s*%|free|buy\s*\d|1\s*\+\s*1|complimentary|\boff\b)/i;

export function isHnbFood(p: Pick<HnbPromo, "title" | "merchant">) {
  const text = `${p.merchant} ${p.title}`;
  if (!IS_DEAL.test(p.title) || /install?ments?/i.test(p.title)) return false;
  // Card offers at the supermarkets we list (Keells, Cargills) go on their store pages.
  if (isStoreSlug(brandSlugFor(p.merchant))) return true;
  return FOOD.test(text) && !NOT_FOOD.test(text);
}

/** HNB card promotions come from a public JSON API; we keep the dining ones (+ Keells / Cargills). */
export function parseHnb(json: string | { data: HnbPromo[] }): ScrapedOffer[] {
  const res = typeof json === "string" ? JSON.parse(json) : json;
  // The API repeats some promotions; keep the first copy of each id.
  const seen = new Set<number>();
  const unique = (res.data as HnbPromo[]).filter((p) => !seen.has(p.id) && seen.add(p.id));
  return unique.filter(isHnbFood).map((p) => {
    const pct = parsePercent(p.title);
    const cardType = p.cardType === "debit" ? "debit" : p.cardType === "credit" ? "credit" : "credit_debit";
    return {
      externalId: String(p.id),
      title: p.title.trim(),
      description: cardType === "debit" ? "HNB Debit Cards" : cardType === "credit" ? "HNB Credit Cards" : "HNB Credit & Debit Cards",
      dealType: detectDealType(p.title, { bank: true }),
      offerPrice: null,
      originalPrice: null,
      discountPercent: pct,
      promoCode: null,
      imageUrl: p.thumb ? IMAGE_BASE + p.thumb.replace(/^\/+/, "") : null,
      sourceUrl: `https://www.hnb.lk/card-promotion/search/${p.id}`,
      terms: null,
      validFrom: null,
      expiresAt: isoEndOfDay(p.to),
      brandSlug: brandSlugFor(p.merchant),
      merchantName: p.merchant.trim(),
      banks: [{ bankSlug: "hnb", cardType, discountPercent: pct }],
    } satisfies ScrapedOffer;
  });
}

export const hnb: Adapter = {
  slug: "hnb",
  kind: "bank",
  url: "https://www.hnb.lk/personal/promotions/card-promotions",
  fixture: "hnb-promos.json",
  parseFixture: parseHnb,
  scrape: async () =>
    parseHnb(await fetchText(API, { headers: { Accept: "application/json", Origin: "https://www.hnb.lk", Referer: "https://www.hnb.lk/" } })),
};
