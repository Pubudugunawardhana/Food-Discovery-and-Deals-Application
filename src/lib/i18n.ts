import type { DealType, Lang, PriceBucket, CardType } from "./types";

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

export const DEAL_TYPE_SHORT: Record<DealType, string> = {
  bogo: "BOGO",
  bucket: "BUCKET",
  combo: "COMBO",
  percentage_off: "% OFF",
  flat_off: "SAVE",
  free_item: "FREE",
  free_delivery: "FREE DEL.",
  card_offer: "CARD",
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

export const UI: Record<string, Bi> = {
  searchPlaceholder: { en: "Search KFC, BOGO, HNB…", si: "සොයන්න: KFC, BOGO, HNB…" },
  todaysDeals: { en: "Today's Deals", si: "අද දීමනා" },
  posts: { en: "posts", si: "පෝස්ට්" },
  followers: { en: "followers", si: "අනුගාමිකයින්" },
  likes: { en: "likes", si: "කැමැත්ත" },
  offers: { en: "offers", si: "දීමනා" },
  saved: { en: "Saved", si: "සුරැකි" },
  feed: { en: "Feed", si: "පෝස්ට්" },
  brand: { en: "Brand", si: "වෙළඳ නාමය" },
  dealType: { en: "Deal type", si: "දීමනා වර්ගය" },
  price: { en: "Price", si: "මිල" },
  bank: { en: "Bank / Card", si: "බැංකුව / කාඩ්පත" },
  clearAll: { en: "Clear all", si: "සියල්ල ඉවත් කරන්න" },
  noResults: { en: "No deals match your filters.", si: "ඔබේ පෙරහන්වලට ගැළපෙන දීමනා නැත." },
  noSaved: { en: "Tap the bookmark on any offer to save it here.", si: "ඕනෑම දීමනාවක් මෙහි සුරැකීමට bookmark ඔබන්න." },
  expires: { en: "Ends", si: "අවසන්" },
  expired: { en: "Expired", si: "කල් ඉකුත්" },
  validWith: { en: "Valid with", si: "වලංගු කාඩ්පත්" },
  comments: { en: "Comments", si: "අදහස්" },
  addComment: { en: "Add a comment…", si: "අදහසක් එක් කරන්න…" },
  share: { en: "Share", si: "බෙදාගන්න" },
  linkCopied: { en: "Link copied!", si: "සබැඳිය පිටපත් විය!" },
  save: { en: "Save", si: "සුරකින්න" },
  matching: { en: "matching", si: "ගැළපෙන" },
  terms: { en: "T&C apply", si: "කොන්දේසි අදාළයි" },
};

/** Render a bilingual pair according to the active language preference. */
export function bi(pair: Bi | { en: string; si: string | null }, lang: Lang): string {
  if (lang === "si") return pair.si || pair.en;
  if (lang === "both" && pair.si && pair.si !== pair.en) return `${pair.en} · ${pair.si}`;
  return pair.en;
}
