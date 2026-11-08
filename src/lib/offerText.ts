import type { Offer } from "./types";
import { formatLKR } from "./format";

/** The big "what you get" label: 50% OFF, 1 + 1, Rs. 5,390, FREE… */
export function headline(o: Pick<Offer, "deal_type" | "discount_percent" | "title_en" | "offer_price">): string {
  if (o.deal_type === "bogo") return "1 + 1";
  if (o.discount_percent) return `${o.discount_percent}% OFF`;
  const flat = o.title_en.match(/(?:rs\.?|lkr)?\s*([\d,]{3,})\s*off/i);
  if (flat) return `Rs. ${flat[1]} OFF`;
  if (o.offer_price) return formatLKR(o.offer_price);
  if (o.deal_type === "free_item" || o.deal_type === "free_delivery") return "FREE";
  return "DEAL";
}
