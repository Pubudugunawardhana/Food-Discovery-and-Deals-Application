import type { Adapter, ScrapedOffer } from "../lib/types";
import { detectDealType, parsePercent, stripHtml } from "../lib/parse";
import { captureJson } from "../lib/http";

const URL_ = "https://pizzaonline.dominoslk.com/offers";

interface DomCoupon {
  couponCode: string | null;
  description: string | null;
  metaData?: { name?: string | null; description?: string | null; bannerURL?: string[] | null };
  termsAndCondition?: { details?: string | null } | null;
  expiryTimer?: { endTime?: number | string | null } | null;
}
interface DomResponse {
  coupons: { category: string; data: DomCoupon[] }[];
}

/** Domino's LK runs on the Jubilant platform: its offers page calls `aggregateOffers`. */
export function parseDominos(json: string | DomResponse): ScrapedOffer[] {
  const res: DomResponse = typeof json === "string" ? JSON.parse(json) : json;
  const seen = new Set<string>();
  const out: ScrapedOffer[] = [];
  for (const group of res.coupons ?? []) {
    for (const c of group.data ?? []) {
      if (!c.couponCode || seen.has(c.couponCode)) continue;
      seen.add(c.couponCode);
      const name = (c.metaData?.name || c.couponCode).trim();
      const desc = (c.description || c.metaData?.description || "").trim();
      const text = `${name} ${desc}`;
      const terms = stripHtml(c.termsAndCondition?.details);
      const pct = parsePercent(text);
      const flat = /(\d[\d,]*)\s*off/i.test(text);
      const minSpend = terms?.match(/minimum of\s*(?:rs\.?|lkr)\s*([\d,]+)/i)?.[1];
      const end = c.expiryTimer?.endTime;
      out.push({
        externalId: c.couponCode,
        title: desc.length > name.length ? desc : name,
        description: minSpend ? `Min. order Rs. ${minSpend}` : desc && desc !== name ? name : null,
        dealType: pct ? "percentage_off" : flat ? "flat_off" : detectDealType(text),
        offerPrice: null,
        originalPrice: null,
        discountPercent: pct,
        promoCode: c.couponCode,
        imageUrl: c.metaData?.bannerURL?.[0] ?? null,
        sourceUrl: URL_,
        terms,
        validFrom: null,
        expiresAt: end ? new Date(end).toISOString() : null,
        brandSlug: "dominos",
        merchantName: null,
        banks: [],
      });
    }
  }
  return out;
}

export const dominos: Adapter = {
  slug: "dominos",
  kind: "brand",
  url: URL_,
  fixture: "dominos-offers.json",
  parseFixture: parseDominos,
  // Works from Sri Lanka, but the site doesn't send its offers to GitHub's US runners.
  softFail: "Domino's doesn't send its offers to GitHub's (US) servers; it works from Sri Lanka.",
  scrape: async () => parseDominos(await captureJson<DomResponse>(URL_, /apis\.dominoslk\.com\/.*aggregateOffers/)),
};
