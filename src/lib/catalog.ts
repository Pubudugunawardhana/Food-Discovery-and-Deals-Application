// The brands and banks we watch. Matches the seed rows in supabase/schema.sql
// and the sources in supabase/migrations/002_scraped_offers.sql.

import type { Bank, Brand, SourceSlug } from "./types";

export const BRANDS: Brand[] = [
  { id: "b-kfc", slug: "kfc", name_en: "KFC", name_si: "කේඑෆ්සී", category: "fast_food", logo_url: null, brand_color: "#E4002B" },
  { id: "b-ph", slug: "pizza-hut", name_en: "Pizza Hut", name_si: "පීසා හට්", category: "pizza", logo_url: null, brand_color: "#C8102E" },
  { id: "b-dom", slug: "dominos", name_en: "Domino's", name_si: "ඩොමිනෝස්", category: "pizza", logo_url: null, brand_color: "#006491" },
];

export const BANKS: Bank[] = [
  { id: "k-hnb", slug: "hnb", name_en: "Hatton National Bank", name_si: "හැටන් නැෂනල් බැංකුව", short_name: "HNB", brand_color: "#F28C00" },
  { id: "k-com", slug: "commercial", name_en: "Commercial Bank", name_si: "කොමර්ෂල් බැංකුව", short_name: "ComBank", brand_color: "#0057A8" },
];

/** Display info for each watched website. */
export const SOURCES: Record<SourceSlug, { name: string; site: string; kind: "brand" | "bank"; url: string }> = {
  kfc: { name: "KFC", site: "KFC.lk", kind: "brand", url: "https://www.kfc.lk/menu/promotions" },
  "pizza-hut": { name: "Pizza Hut", site: "PizzaHut.lk", kind: "brand", url: "https://www.pizzahut.lk/" },
  dominos: { name: "Domino's", site: "Dominos.lk", kind: "brand", url: "https://pizzaonline.dominoslk.com/offers" },
  hnb: { name: "HNB", site: "HNB.lk", kind: "bank", url: "https://www.hnb.lk/personal/promotions/card-promotions" },
  combank: { name: "ComBank", site: "ComBank.lk", kind: "bank", url: "https://www.combank.lk/rewards-promotions" },
};

/** bank slug (catalog) ↔ source slug (scraper) */
export const BANK_SOURCE: Record<string, SourceSlug> = { hnb: "hnb", commercial: "combank" };

/** "KFC.lk" — used in "Get it on KFC.lk" buttons. */
export function sourceSite(source: SourceSlug) {
  return SOURCES[source]?.site ?? "official site";
}
