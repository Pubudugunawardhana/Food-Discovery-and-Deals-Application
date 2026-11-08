import type { Adapter, ScrapedOffer } from "../lib/types";
import { detectDealType, parsePercent } from "../lib/parse";
import { captureJson } from "../lib/http";

const URL_ = "https://www.pizzahut.lk/";

interface PhPromo {
  Code: string;
  CategoryName: string | null;
  WebName: string | null;
  FullImageUrl: string | null;
  Price: number;
  PromotionPrice: number;
}

/**
 * pizzahut.lk is an Angular app whose API needs a token the page fetches itself,
 * so we load the real page and read its own `/api/home/promo` response.
 */
export function parsePizzaHut(json: string | { Data: PhPromo[] }): ScrapedOffer[] {
  const data = (typeof json === "string" ? JSON.parse(json) : json).Data as PhPromo[];
  return (data ?? [])
    .filter((p) => p.Code && (p.CategoryName || p.WebName))
    .map((p) => {
      const title = (p.CategoryName || p.WebName)!.trim();
      const price = p.PromotionPrice > 0 ? p.PromotionPrice : p.Price > 0 ? p.Price : null;
      return {
        externalId: p.Code,
        title,
        description: p.WebName && p.WebName !== title ? p.WebName.trim() : null,
        dealType: detectDealType(title),
        offerPrice: price,
        originalPrice: p.PromotionPrice > 0 && p.Price > p.PromotionPrice ? p.Price : null,
        discountPercent: parsePercent(title),
        promoCode: null,
        imageUrl: p.FullImageUrl ? p.FullImageUrl.replace(/([^:])\/{2,}/g, "$1/") : null,
        sourceUrl: URL_,
        terms: null,
        validFrom: null,
        expiresAt: null,
        brandSlug: "pizza-hut",
        merchantName: null,
        banks: [],
      } satisfies ScrapedOffer;
    });
}

export const pizzaHut: Adapter = {
  slug: "pizza-hut",
  kind: "brand",
  url: URL_,
  fixture: "pizzahut-promo.json",
  parseFixture: parsePizzaHut,
  scrape: async () => parsePizzaHut(await captureJson<{ Data: PhPromo[] }>(URL_, /phapis\.pizzahut\.lk\/api\/home\/promo/)),
};
