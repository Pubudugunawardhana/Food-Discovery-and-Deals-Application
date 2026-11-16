// The brands and banks we watch. Matches the seed rows in supabase/schema.sql
// and the sources in supabase/migrations/002_scraped_offers.sql.

import type { Bank, Brand, SourceSlug } from "./types";

export const BRANDS: Brand[] = [
  { id: "b-kfc", slug: "kfc", name_en: "KFC", name_si: "කේඑෆ්සී", category: "fast_food", logo_url: null, brand_color: "#E4002B" },
  { id: "b-ph", slug: "pizza-hut", name_en: "Pizza Hut", name_si: "පීසා හට්", category: "pizza", logo_url: null, brand_color: "#C8102E" },
  { id: "b-dom", slug: "dominos", name_en: "Domino's", name_si: "ඩොමිනෝස්", category: "pizza", logo_url: null, brand_color: "#006491" },
  { id: "b-keells", slug: "keells", name_en: "Keells", name_si: "කීල්ස්", category: "supermarket", logo_url: null, brand_color: "#0B8B44" },
  { id: "b-cargills", slug: "cargills", name_en: "Cargills Food City", name_si: "කාගිල්ස් ෆුඩ් සිටි", category: "supermarket", logo_url: null, brand_color: "#E2231A" },
  { id: "b-sathosa", slug: "sathosa", name_en: "Lanka Sathosa", name_si: "ලංකා සතොස", category: "supermarket", logo_url: null, brand_color: "#EC2028" },
  { id: "b-glomark", slug: "glomark", name_en: "Glomark", name_si: "ග්ලෝමාර්ක්", category: "supermarket", logo_url: null, brand_color: "#1D376C" },
];

/** Restaurants and fast food (the main feed). */
export const RESTAURANTS = BRANDS.filter((b) => b.category !== "supermarket");
/** Supermarkets: shown in their own section, not in the main feed. */
export const SUPERMARKETS = BRANDS.filter((b) => b.category === "supermarket");
const SUPERMARKET_SLUGS = new Set(SUPERMARKETS.map((b) => b.slug));
export const isSupermarketOffer = (o: { brand: { slug: string } | null }) => !!o.brand && SUPERMARKET_SLUGS.has(o.brand.slug);

export const BANKS: Bank[] = [
  { id: "k-hnb", slug: "hnb", name_en: "Hatton National Bank", name_si: "හැටන් නැෂනල් බැංකුව", short_name: "HNB", brand_color: "#F28C00" },
  { id: "k-com", slug: "commercial", name_en: "Commercial Bank", name_si: "කොමර්ෂල් බැංකුව", short_name: "ComBank", brand_color: "#0057A8" },
  { id: "k-boc", slug: "boc", name_en: "Bank of Ceylon", name_si: "ලංකා බැංකුව", short_name: "BOC", brand_color: "#E0A100" },
  { id: "k-pb", slug: "peoples", name_en: "People's Bank", name_si: "මහජන බැංකුව", short_name: "People's", brand_color: "#E31B23" },
  { id: "k-sey", slug: "seylan", name_en: "Seylan Bank", name_si: "සෙලාන් බැංකුව", short_name: "Seylan", brand_color: "#E5007E" },
  { id: "k-ntb", slug: "ntb", name_en: "Nations Trust Bank", name_si: "නේෂන්ස් ට්‍රස්ට් බැංකුව", short_name: "NTB", brand_color: "#2E77BC" },
  { id: "k-ndb", slug: "ndb", name_en: "NDB Bank", name_si: "එන්ඩීබී බැංකුව", short_name: "NDB", brand_color: "#00807F" },
];

/** Display info for each watched website. */
export const SOURCES: Record<SourceSlug, { name: string; site: string; kind: "brand" | "bank"; url: string }> = {
  kfc: { name: "KFC", site: "KFC.lk", kind: "brand", url: "https://www.kfc.lk/menu/promotions" },
  "pizza-hut": { name: "Pizza Hut", site: "PizzaHut.lk", kind: "brand", url: "https://www.pizzahut.lk/" },
  dominos: { name: "Domino's", site: "Dominos.lk", kind: "brand", url: "https://pizzaonline.dominoslk.com/offers" },
  hnb: { name: "HNB", site: "HNB.lk", kind: "bank", url: "https://www.hnb.lk/personal/promotions/card-promotions" },
  combank: { name: "ComBank", site: "ComBank.lk", kind: "bank", url: "https://www.combank.lk/rewards-promotions" },
  boc: { name: "BOC", site: "BOC.lk", kind: "bank", url: "https://www.boc.lk/personal-banking/card-offers/dining" },
  peoples: { name: "People's Bank", site: "PeoplesBank.lk", kind: "bank", url: "https://www.peoplesbank.lk/promotion-category/restaurants/?cardType=credit_card" },
  seylan: { name: "Seylan", site: "Seylan.lk", kind: "bank", url: "https://www.seylan.lk/promotions/cards/dining" },
  ntb: { name: "NTB", site: "NationsTrust.com", kind: "bank", url: "https://www.nationstrust.com/promotions" },
  ndb: { name: "NDB", site: "NDBBank.com", kind: "bank", url: "https://www.ndbbank.com/cards/card-offers/restaurants-pubs" },
  keells: { name: "Keells", site: "KeellsSuper.com", kind: "brand", url: "https://www.keellssuper.com/keells-promotions" },
  cargills: { name: "Cargills Food City", site: "CargillsOnline.com", kind: "brand", url: "https://cargillsonline.com/" },
  sathosa: { name: "Lanka Sathosa", site: "LankaSathosa.org", kind: "brand", url: "http://www.lankasathosa.org/prices" },
  glomark: { name: "Glomark", site: "Glomark.lk", kind: "brand", url: "https://glomark.lk/deal-page" },
};

/** bank slug (catalog) ↔ source slug (scraper) */
export const BANK_SOURCE: Record<string, SourceSlug> = {
  hnb: "hnb",
  commercial: "combank",
  boc: "boc",
  peoples: "peoples",
  seylan: "seylan",
  ntb: "ntb",
  ndb: "ndb",
};

/** Up to 4 letters for the small bank badges. */
const BANK_CODES: Record<string, string> = { commercial: "ComB", peoples: "PB", seylan: "SEY" };
export function bankCode(b: { slug: string; short_name: string }) {
  return BANK_CODES[b.slug] ?? b.short_name.slice(0, 4);
}

/** "KFC.lk" — used in "Get it on KFC.lk" buttons. */
export function sourceSite(source: SourceSlug) {
  return SOURCES[source]?.site ?? "official site";
}
