import type { CardType, DealType, Lang, PriceBucket } from "./types";

type Bi = { en: string; si: string };

export const DEAL_TYPE_LABELS: Record<DealType, Bi> = {
  bogo: { en: "Buy 1 Get 1", si: "එකක් ගත්තොත් එකක් නොමිලේ" },
  bucket: { en: "Bucket Deal", si: "බකට් දීමනාව" },
  combo: { en: "Combo", si: "කොම්බෝ" },
  percentage_off: { en: "% Off", si: "% වට්ටම" },
  flat_off: { en: "Rs. Off", si: "රු. වට්ටම" },
  free_item: { en: "Free Item", si: "නොමිලේ" },
  free_delivery: { en: "Free Delivery", si: "නොමිලේ බෙදාහැරීම" },
  card_offer: { en: "Card Offer", si: "කාඩ්පත් දීමනාව" },
};

export const CARD_TYPE_LABELS: Record<CardType, Bi> = {
  credit: { en: "Credit", si: "ණය" },
  debit: { en: "Debit", si: "හර" },
  credit_debit: { en: "Credit & Debit", si: "ණය සහ හර" },
  prepaid: { en: "Prepaid", si: "පෙරගෙවුම්" },
  wallet: { en: "Wallet", si: "වොලට්" },
};

export const PRICE_BUCKETS: { id: PriceBucket; label: Bi; min: number; max: number }[] = [
  { id: "all", label: { en: "Any price", si: "ඕනෑම මිලක්" }, min: 0, max: Infinity },
  { id: "under-1000", label: { en: "Under Rs. 1,000", si: "රු. 1,000 ට අඩු" }, min: 0, max: 999.99 },
  { id: "1000-3000", label: { en: "Rs. 1,000 – 3,000", si: "රු. 1,000 – 3,000" }, min: 1000, max: 3000 },
  { id: "3000-6000", label: { en: "Rs. 3,000 – 6,000", si: "රු. 3,000 – 6,000" }, min: 3000.01, max: 6000 },
  { id: "6000-plus", label: { en: "Rs. 6,000+", si: "රු. 6,000+" }, min: 6000.01, max: Infinity },
];

export const DAY_NAMES: Bi[] = [
  { en: "Sunday", si: "ඉරිදා" },
  { en: "Monday", si: "සඳුදා" },
  { en: "Tuesday", si: "අඟහරුවාදා" },
  { en: "Wednesday", si: "බදාදා" },
  { en: "Thursday", si: "බ්‍රහස්පතින්දා" },
  { en: "Friday", si: "සිකුරාදා" },
  { en: "Saturday", si: "සෙනසුරාදා" },
];

export const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export const UI = {
  heroTitle: { en: "Every food deal in Sri Lanka. One place.", si: "ශ්‍රී ලංකාවේ හැම ආහාර දීමනාවක්ම එකම තැනක." },
  heroSub: {
    en: "We watch KFC, Pizza Hut, Domino's and bank card offers for you — new deals appear here automatically.",
    si: "KFC, Pizza Hut, Domino's සහ බැංකු කාඩ්පත් දීමනා අපි ඔබ වෙනුවෙන් බලාගන්නවා — අලුත් දීමනා ස්වයංක්‍රීයව මෙතනට එනවා.",
  },
  searchPlaceholder: { en: "Search deals: bucket, 1+1, HNB, pizza…", si: "සොයන්න: බකට්, 1+1, HNB, පීසා…" },
  liveDeals: { en: "live deals", si: "සජීවී දීමනා" },
  updated: { en: "Updated", si: "යාවත්කාලීන කළේ" },
  restaurantDeals: { en: "Restaurant deals", si: "අවන්හල් දීමනා" },
  bankDeals: { en: "Bank card offers", si: "බැංකු කාඩ්පත් දීමනා" },
  browseBrands: { en: "Browse by brand", si: "වෙළඳ නාමය අනුව" },
  brand: { en: "Brand", si: "වෙළඳ නාමය" },
  dealType: { en: "Deal type", si: "දීමනා වර්ගය" },
  price: { en: "Price", si: "මිල" },
  bank: { en: "Bank / Card", si: "බැංකුව / කාඩ්පත" },
  clearAll: { en: "Clear all", si: "සියල්ල ඉවත් කරන්න" },
  filters: { en: "Filters", si: "පෙරහන්" },
  results: { en: "deals found", si: "දීමනා හමු විය" },
  noResults: { en: "No deals match your search.", si: "ඔබේ සෙවුමට ගැළපෙන දීමනා නැත." },
  noSaved: { en: "Tap the heart on any deal to save it here.", si: "ඕනෑම දීමනාවක හදවත ඔබා මෙහි සුරකින්න." },
  saved: { en: "Saved", si: "සුරැකි" },
  savedDeals: { en: "Saved deals", si: "සුරැකි දීමනා" },
  viewOn: { en: "Get it on", si: "ලබාගන්න" },
  validWith: { en: "Valid with", si: "වලංගු කාඩ්පත්" },
  share: { en: "Share", si: "බෙදාගන්න" },
  linkCopied: { en: "Link copied!", si: "සබැඳිය පිටපත් විය!" },
  copyCode: { en: "Copy code", si: "කේතය පිටපත් කරන්න" },
  terms: { en: "Terms & conditions", si: "නියම සහ කොන්දේසි" },
  moreFrom: { en: "More from", si: "තවත්" },
  sortNewest: { en: "Newest", si: "අලුත්ම" },
  sortDiscount: { en: "Biggest discount", si: "වැඩිම වට්ටම" },
  sortPrice: { en: "Lowest price", si: "අඩුම මිල" },
  allDeals: { en: "All deals", si: "සියලු දීමනා" },
  new: { en: "NEW", si: "අලුත්" },
} satisfies Record<string, Bi>;

/** Render a bilingual pair according to the active language preference. */
export function bi(pair: Bi | { en: string; si: string | null }, lang: Lang): string {
  if (lang === "si") return pair.si || pair.en;
  if (lang === "both" && pair.si && pair.si !== pair.en) return `${pair.en} · ${pair.si}`;
  return pair.en;
}

/** Single-language variant for short labels (buttons, chips): "both" shows English. */
export function one(pair: Bi, lang: Lang): string {
  return lang === "si" ? pair.si : pair.en;
}
