import type { Bank, Brand, Offer, SourceSlug } from "../../src/lib/types";
import type { ScrapedOffer } from "./types";

/** Convert a scraped offer to the site's Offer shape (used for the demo snapshot). */
export function toOffer(
  source: SourceSlug,
  kind: "brand" | "bank",
  s: ScrapedOffer,
  brands: Brand[],
  banks: Bank[],
  now: string,
): Offer {
  return {
    id: `${source}-${s.externalId}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
    source,
    source_kind: kind,
    title_en: s.title,
    title_si: null,
    description_en: s.description,
    description_si: null,
    deal_type: s.dealType,
    original_price: s.originalPrice,
    offer_price: s.offerPrice,
    discount_percent: s.discountPercent,
    promo_code: s.promoCode,
    image_url: s.imageUrl,
    source_url: s.sourceUrl,
    terms: s.terms,
    valid_from: s.validFrom,
    expires_at: s.expiresAt,
    first_seen_at: now,
    last_seen_at: now,
    is_pinned: false,
    save_count: 0,
    share_count: 0,
    merchant_name: s.merchantName,
    item_category: s.category ?? null,
    brand: brands.find((b) => b.slug === s.brandSlug) ?? null,
    banks: s.banks.flatMap((x) => {
      const bank = banks.find((b) => b.slug === x.bankSlug);
      return bank ? [{ ...bank, card_type: x.cardType, discount_percent: x.discountPercent }] : [];
    }),
  };
}
